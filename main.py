import logging
import re
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated
from uuid import UUID

import openai
from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response

from ai_advice import AdviceFormatError, get_advice
from audit_models import ProfileInput
from auth import AuthUnavailable, ClerkAuth, InvalidToken
from config import Settings, get_settings, get_site_settings
from db import STORE_ERRORS, Database
from pdf_report import build_pdf
from report_models import AuditReport
from saved_audits import AuditPage, AuditStore, MemoryAuditStore, PostgresAuditStore, SavedAudit
from scoring import score_profile
from usage_limits import MemoryUsageStore, PostgresUsageStore, UsageStore, guest_key, today

from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse


logger = logging.getLogger(__name__)
site = get_site_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    s = get_settings()
    app.state.llm = openai.AsyncOpenAI(
        api_key=s.api_key.get_secret_value(),
        base_url=s.base_url,
        timeout=s.timeout,
        max_retries=s.max_retries,
    )
    db = Database(site.database_url.get_secret_value()) if site.database_url else None
    app.state.usage = PostgresUsageStore(db) if db else MemoryUsageStore()
    app.state.audits = PostgresAuditStore(db) if db else MemoryAuditStore()
    await app.state.usage.setup()
    await app.state.audits.setup()
    key = site.clerk_publishable_key
    app.state.auth = ClerkAuth(key, site.origins) if key else None
    yield
    await app.state.llm.close()


app = FastAPI(title="GBP Audit API", lifespan=lifespan)

# Which websites may call this API: set ALLOWED_ORIGINS to change it
app.add_middleware(
    CORSMiddleware,
    allow_origins=site.origins,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Content-Type", "Authorization"],
    expose_headers=["Content-Disposition", "X-Audit-Id"],   # lets the frontend read these
)


async def store_error(request: Request, error: Exception) -> JSONResponse:
    logger.error("Database error on %s", request.url.path, exc_info=error)
    return JSONResponse({"detail": UNAVAILABLE}, 503)


for error_type in STORE_ERRORS:
    app.add_exception_handler(error_type, store_error)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


def get_llm(request: Request) -> openai.AsyncOpenAI:
    return request.app.state.llm


LLMDep = Annotated[openai.AsyncOpenAI, Depends(get_llm)]
SettingsDep = Annotated[Settings, Depends(get_settings)]


def get_audits(request: Request) -> AuditStore:
    return request.app.state.audits


AuditsDep = Annotated[AuditStore, Depends(get_audits)]

UNAVAILABLE = "The service is unavailable. Please try again."
LIMIT_MESSAGES = {
    "guest_limit": "You have used today's free audits. Come back tomorrow.",
    "user_limit": "You have used all of today's audits. Come back tomorrow.",
    "site_limit": "All free audits for today are used up. Come back tomorrow.",
}


def client_ip(request: Request) -> str:
    # Vercel overwrites this header, so visitors cannot fake it. Anywhere else they could, so ignore it.
    if site.vercel:
        forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
        if forwarded:
            return forwarded
    return request.client.host if request.client else "unknown"


async def optional_user(request: Request) -> str | None:
    """The signed-in user's ID, or None for a guest. A bad token is an error, not a guest."""
    auth: ClerkAuth | None = request.app.state.auth
    scheme, _, token = request.headers.get("authorization", "").partition(" ")
    if auth is None or not scheme:
        return None
    if scheme.lower() != "bearer":
        raise HTTPException(401, "Sign in again")
    try:
        return await auth.user_id(token)
    except InvalidToken:
        raise HTTPException(401, "Sign in again")
    except AuthUnavailable:
        logger.exception("Could not load the sign-in keys")
        raise HTTPException(503, UNAVAILABLE)


OptionalUser = Annotated[str | None, Depends(optional_user)]


async def require_user(user: OptionalUser) -> str:
    if user is None:
        raise HTTPException(401, "Sign in first")
    return user


User = Annotated[str, Depends(require_user)]


async def count_audit(request: Request, user: OptionalUser) -> AsyncIterator[None]:
    """Counts one audit against the daily limits and gives it back if the audit fails."""
    usage: UsageStore = request.app.state.usage
    if user:
        visitor, limit, limit_code = f"user:{user}", site.user_daily_limit, "user_limit"
    else:
        visitor = guest_key(client_ip(request), site.ip_hash_secret.get_secret_value())
        limit, limit_code = site.guest_daily_limit, "guest_limit"
    day = today()
    try:
        blocked = await usage.reserve(visitor, day, limit, site.site_daily_limit)
    except STORE_ERRORS:
        logger.exception("Could not check the usage limits")
        raise HTTPException(503, UNAVAILABLE)
    if blocked:
        code = limit_code if blocked == "visitor_limit" else blocked
        raise HTTPException(429, {"code": code, "message": LIMIT_MESSAGES[code]})
    try:
        yield
    except Exception:
        try:
            await usage.refund(visitor, day)
        except STORE_ERRORS:
            logger.exception("Could not give the audit back")
        raise


CountAudit = Depends(count_audit)


async def build_report(profile: ProfileInput, llm: openai.AsyncOpenAI, s: Settings) -> AuditReport:
    score = score_profile(profile)                          # Python decides the score
    try:
        advice = await get_advice(llm, s, profile, score)   # AI only writes the advice
    except AdviceFormatError:
        raise HTTPException(502, "The AI returned an unexpected format. Please try again.")
    except openai.APITimeoutError:
        raise HTTPException(504, "The AI service took too long")
    except openai.RateLimitError:
        raise HTTPException(429, "The AI service is busy. Wait a minute and try again.")
    except openai.AuthenticationError:
        raise HTTPException(500, "Server configuration error")
    except openai.APIConnectionError:
        raise HTTPException(503, "Cannot reach the AI service")
    except openai.APIStatusError:
        raise HTTPException(502, "The AI service returned an error")

    return AuditReport(
        business_name=profile.business_name,
        category=profile.category,
        city=profile.city,
        score=score.score,
        label=score.label,
        findings=score.findings,
        advice=advice,
    )


@app.post("/audit", response_model=AuditReport, dependencies=[CountAudit])
async def audit(
    profile: ProfileInput, llm: LLMDep, s: SettingsDep, user: OptionalUser, audits: AuditsDep, response: Response
) -> AuditReport:
    report = await build_report(profile, llm, s)
    if user:
        try:
            response.headers["X-Audit-Id"] = str(await audits.save(user, report))
        except STORE_ERRORS:                                # the user still gets the report, just not saved
            logger.exception("Could not save the audit")
    return report


@app.get("/audits")
async def list_audits(
    user: User,
    audits: AuditsDep,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    offset: Annotated[int, Query(ge=0, le=100_000)] = 0,
) -> AuditPage:
    return await audits.page(user, limit, offset)


@app.get("/audits/{audit_id}")
async def get_audit(audit_id: UUID, user: User, audits: AuditsDep) -> SavedAudit:
    saved = await audits.get(user, audit_id)
    if saved is None:
        raise HTTPException(404, "Audit not found")
    return saved


@app.delete("/audits/{audit_id}", status_code=204)
async def delete_audit(audit_id: UUID, user: User, audits: AuditsDep) -> None:
    if not await audits.delete(user, audit_id):
        raise HTTPException(404, "Audit not found")


@app.delete("/audits", status_code=204)
async def delete_all_audits(user: User, audits: AuditsDep) -> None:
    await audits.delete_all(user)


def pdf_response(report: AuditReport) -> Response:
    slug = re.sub(r"[^a-z0-9]+", "-", report.business_name.lower()).strip("-") or "business"
    return Response(
        content=build_pdf(report),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="gbp-audit-{slug}.pdf"'},
    )


@app.post("/audit/pdf", response_class=Response, dependencies=[CountAudit], responses={200: {"content": {"application/pdf": {}}}})
async def audit_pdf(profile: ProfileInput, llm: LLMDep, s: SettingsDep) -> Response:
    return pdf_response(await build_report(profile, llm, s))


@app.post("/report/pdf", response_class=Response, responses={200: {"content": {"application/pdf": {}}}})
async def report_pdf(report: AuditReport) -> Response:
    return pdf_response(report)
