from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
try:
    from ..services.claude_client import complete
except ImportError:  # pragma: no cover - local execution fallback
    from services.claude_client import complete

router = APIRouter(prefix="/api", tags=["translate"])


class TranslateRequest(BaseModel):
    text: str
    department: str = ""


class TranslateResponse(BaseModel):
    marathi_text: str


SYSTEM_PROMPT = """You are an expert translator specializing in official Maharashtra Government documents.
You translate English Government Resolutions (GRs) into formal, grammatically correct Marathi,
using the standard legal/administrative Marathi vocabulary used in real GRs (e.g. शासन निर्णय, संदर्भ, प्रस्तावना).
Preserve the structure (headings, numbered clauses, line breaks) exactly as given.
Respond with ONLY the translated Marathi text — no English, no notes, no markdown."""


def build_prompt(text: str, department: str) -> str:
    dept_line = f"Department: {department}\n\n" if department else ""
    return f"""{dept_line}Translate the following Government Resolution text into formal, official Marathi.
Keep the same structure, headings, and numbered clauses. Use standard administrative Marathi terminology.

ENGLISH TEXT:
{text}

Return only the Marathi translation."""


MAX_TRANSLATE_CHARS = 3000  # ~600 words — enough for a full GR, keeps latency under ~8s


@router.post("/translate", response_model=TranslateResponse)
async def translate_draft(req: TranslateRequest):
    if not req.text.strip():
        raise HTTPException(400, "Text to translate is empty.")
    text = req.text.strip()
    truncated = len(text) > MAX_TRANSLATE_CHARS
    if truncated:
        text = text[:MAX_TRANSLATE_CHARS] + "\n\n[...remainder omitted for preview]"
    try:
        marathi_text = complete(
            SYSTEM_PROMPT, build_prompt(text, req.department), max_tokens=2048
        )
        result = marathi_text.strip()
        if truncated:
            result += "\n\n[अनुवाद पूर्ण मजकुराचा आंशिक नमुना आहे]"
        return TranslateResponse(marathi_text=result)
    except Exception as e:
        print("=== TRANSLATION ERROR ===")
        print(f"{type(e).__name__}: {e}")
        raise HTTPException(503, "Translation is temporarily unavailable. Please try again in a moment.")