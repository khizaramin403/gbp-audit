import logging
import re
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

import openai
from fastapi import Depends, FastAPI, HTTPException, Request, Response

from ai_advice import AdviceFormatError, get_advice
from audit_models import ProfileInput
from config import Settings, get_settings, get_site_settings
from pdf_report import build_pdf
from report_models import AuditReport
from scoring import score_profile
from usage_limits import STORE_ERRORS, MemoryUsageStore, PostgresUsageStore, UsageStore, today, visitor_key

from fastapi.middleware.cors import CORSMiddleware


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
    db = site.database_url
    app.state.usage = PostgresUsageStore(db.get_secret_value()) if db else MemoryUsageStore()
    await app.state.usage.setup()
    yield
    await app.state.llm.close()


app = FastAPI(title="GBP Audit API", lifespan=lifespan)

# Which websites may call this API: set ALLOWED_ORIGINS to change it
app.add_middleware(
    CORSMiddleware,
    allow_origins=site.origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
    expose_headers=["Content-Disposition"],   # lets the frontend read the PDF file name
)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


def get_llm(request: Request) -> openai.AsyncOpenAI:
    return request.app.state.llm


LLMDep = Annotated[openai.AsyncOpenAI, Depends(get_llm)]
SettingsDep = Annotated[Settings, Depends(get_settings)]

LIMIT_MESSAGES = {
    "guest_limit": "You have used today's free audits. Come back tomorrow.",
    "site_limit": "All free audits for today are used up. Come back tomorrow.",
}


def client_ip(request: Request) -> str:
    # Vercel overwrites this header, so visitors cannot fake it. Anywhere else they could, so ignore it.
    if site.vercel:
        forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
        if forwarded:
            return forwarded
    return request.client.host if request.client else "unknown"


async def count_audit(request: Request) -> AsyncIterator[None]:
    """Counts one audit against the daily limits and gives it back if the audit fails."""
    usage: UsageStore = request.app.state.usage
    visitor = visitor_key(client_ip(request), site.ip_hash_secret.get_secret_value())
    day = today()
    try:
        blocked = await usage.reserve(visitor, day, site.guest_daily_limit, site.site_daily_limit)
    except STORE_ERRORS:
        logger.exception("Could not check the usage limits")
        raise HTTPException(503, "The service is unavailable. Please try again.")
    if blocked:
        raise HTTPException(429, {"code": blocked, "message": LIMIT_MESSAGES[blocked]})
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
async def audit(profile: ProfileInput, llm: LLMDep, s: SettingsDep) -> AuditReport:
    return await build_report(profile, llm, s)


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
