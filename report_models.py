from typing import Literal

from pydantic import BaseModel, Field

from scoring import Finding 



class GapAdvice(BaseModel):
    area: str
    why_it_matters: str
    fix_steps: list[str] = Field(min_length=1, max_length=5)


class AIAdvice(BaseModel):
    summary: str = Field(min_length=1)
    gap_advice: list[GapAdvice]
    top_priorities: list[str] = Field(default_factory=list, max_length=3)


class AuditReport(BaseModel):
    business_name: str
    category: str
    city: str
    score: int
    label: Literal["weak", "average", "strong"]
    findings: list[Finding]      # all areas, used later for the PDF
    advice: AIAdvice