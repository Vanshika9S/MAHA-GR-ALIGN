from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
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


class PrecedentResponse(BaseModel):
    suggestions: list[PrecedentSuggestion]
    corpus_size: int = 0


@router.post("/precedents", response_model=PrecedentResponse)
async def get_precedents(req: PrecedentRequest):
    if not req.subject.strip():
        raise HTTPException(400, "Subject is required to suggest precedents.")
    result = await suggest_precedents(req.subject, req.purpose, req.department)
    return result
