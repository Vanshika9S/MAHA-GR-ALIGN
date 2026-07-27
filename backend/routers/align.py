import json
import asyncio
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.reference_tracker import track_references
from services.conflict_detector import detect_conflicts
from services.glossary_checker import check_glossary
from db import get_db

router = APIRouter(prefix="/api", tags=["align"])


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
