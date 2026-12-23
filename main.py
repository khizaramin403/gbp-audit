from contextlib import asynccontextmanager
from typing import Annotated

import openai
from fastapi import Depends, FastAPI, HTTPException, Request

from ai_advice import AdviceFormatError, get_advice
from audit_models import ProfileInput
from config import Settings, get_settings
from report_models import AuditReport
from scoring import score_profile


@asynccontextmanager
async def lifespan(app: FastAPI):
    s = get_settings()
    app.state.llm = openai.AsyncOpenAI(
        api_key=s.api_key.get_secret_value(),
        base_url=s.base_url,
        timeout=s.timeout,
        max_retries=s.max_retries,
    )
    yield
    await app.state.llm.close()


app = FastAPI(title="GBP Audit API", lifespan=lifespan)


def get_llm(request: Request) -> openai.AsyncOpenAI:
    return request.app.state.llm


LLMDep = Annotated[openai.AsyncOpenAI, Depends(get_llm)]
SettingsDep = Annotated[Settings, Depends(get_settings)]


@app.post("/audit", response_model=AuditReport)
async def audit(profile: ProfileInput, llm: LLMDep, s: SettingsDep) -> AuditReport:
    score = score_profile(profile)                       # Python decides the score
    try:
        advice = await get_advice(llm, s, profile, score)   # AI only writes the advice
    except AdviceFormatError:
        raise HTTPException(502, "The AI returned an unexpected format. Please try again.")
    except openai.APITimeoutError:
        raise HTTPException(504, "The AI service took too long")
    except openai.RateLimitError:
        raise HTTPException(429, "The AI service is busy. Wait a minute and try again.")
    except openai.AuthenticationError:
        raise HTTPException(500, "Server configuration error")   # wrong API key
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