from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
try:
    from ..services.precedent_suggester import suggest_precedents
except ImportError:  # pragma: no cover - local execution fallback
    from services.precedent_suggester import suggest_precedents

router = APIRouter(prefix="/api", tags=["precedents"])


class PrecedentRequest(BaseModel):
    subject: str
    purpose: str = ""
    department: str


class PrecedentSuggestion(BaseModel):
    gr_number: str
    department: str
    subject: str
    relevance_reason: str
    source_url: str | None = None


class PrecedentResponse(BaseModel):
    suggestions: list[PrecedentSuggestion]
    corpus_size: int = 0
    note: str | None = None


@router.post("/precedents", response_model=PrecedentResponse)
async def get_precedents(req: PrecedentRequest):
    if not req.subject.strip():
        raise HTTPException(400, "Subject is required to suggest precedents.")
    try:
        result = await suggest_precedents(req.subject, req.purpose, req.department)
        return result
    except Exception as e:
        print("=== PRECEDENT SUGGESTION ERROR ===")
        print(f"{type(e).__name__}: {e}")
        return PrecedentResponse(
            suggestions=[],
            corpus_size=0,
            note="Precedent suggestions are temporarily unavailable (AI service error). This does not mean no precedents exist.",
        )