import json
import asyncio
from fastapi import APIRouter, Query
from pydantic import BaseModel
from services.reference_tracker import track_references
from services.conflict_detector import detect_conflicts
from services.glossary_checker import check_glossary, GLOSSARY
from db import get_db

router = APIRouter(prefix="/api", tags=["align"])

DOMAIN_MAP = {
    "Finance": ["finance", "general"],
    "Revenue": ["revenue", "general"],
    "Agriculture": ["agriculture", "general"],
    "Public Works": ["public_works", "general"],
    "Health": ["health", "general"],
}

@router.get("/glossary")
async def get_department_glossary(department: str = Query(...)):
    domains = DOMAIN_MAP.get(department, ["general"])
    dept_domain = domains[0]  # specific domain is always first
    terms = [t for t in GLOSSARY if t.get("domain") in domains]
    # department-specific first, general after
    terms.sort(key=lambda t: 0 if t.get("domain") == dept_domain else 1)
    return {"department": department, "terms": terms, "total": len(terms)}


class AlignRequest(BaseModel):
    draft_id: int | None = None
    draft: dict
    department: str


class AlignResponse(BaseModel):
    references: dict
    conflicts: dict
    glossary: dict


def draft_to_text(draft: dict) -> str:
    parts = []
    if draft.get("preamble"):
        parts.append(draft["preamble"])
    if draft.get("resolution_text"):
        parts.append(draft["resolution_text"])
    refs = draft.get("references", [])
    if refs:
        parts.append(" ".join(refs))
    return " ".join(parts)


@router.post("/align", response_model=AlignResponse)
async def align_draft(req: AlignRequest):
    draft_text = draft_to_text(req.draft)

    references, conflicts = await asyncio.gather(
        track_references(draft_text),
        detect_conflicts(req.draft, req.department),
    )
    glossary = check_glossary(draft_text)

    return AlignResponse(references=references, conflicts=conflicts, glossary=glossary)
