from fastapi import APIRouter
from pydantic import BaseModel
try:
    from ..services.text_draft_validator import validate_free_text_draft
except ImportError:  # pragma: no cover - local execution fallback
    from services.text_draft_validator import validate_free_text_draft

router = APIRouter(prefix="/api", tags=["validate"])


class ValidateTextRequest(BaseModel):
    draft_text: str


@router.post("/validate-text")
async def validate_text(req: ValidateTextRequest):
    return validate_free_text_draft(req.draft_text)