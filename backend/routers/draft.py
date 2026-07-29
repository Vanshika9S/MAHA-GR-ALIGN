import json
import traceback
from datetime import date
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from services.claude_client import complete
from services.template_validator import validate_draft
from services.web_gr_fetcher import fetch_relevant_grs
from config import USE_WEB_GR_CONTEXT
from db import get_db

router = APIRouter(prefix="/api", tags=["draft"])

DEPARTMENTS = ["Finance", "Revenue", "Agriculture", "Public Works", "Health"]


class DraftRequest(BaseModel):
    department: str
    subject: str
    purpose: str
    key_points: list[str]
    references: list[str] = []


class DraftResponse(BaseModel):
    draft: dict
    validation: dict
    draft_id: int


SYSTEM_PROMPT = """You are an expert Maharashtra Government Resolution (GR) drafter.
You produce GRs that strictly follow the Maharashtra Manual of Office Procedure (MOP) format.
You always respond with a valid JSON object matching the schema provided. No markdown, no prose — only JSON."""


def build_prompt(req: DraftRequest, web_context: str = "") -> str:
    today = date.today().strftime("%d/%m/%Y")
    key_points_text = "\n".join(f"- {p}" for p in req.key_points)
    refs_text = "\n".join(f"- {r}" for r in req.references) if req.references else "None provided"

    return f"""Draft a complete Maharashtra Government Resolution (GR) in strict MOP format.

INPUT:
Department: {req.department}
Subject: {req.subject}
Purpose: {req.purpose}
Key Points to include:
{key_points_text}
References provided by user:
{refs_text}
Today's Date: {today}
{web_context}
OUTPUT — return ONLY this JSON structure, no other text:
{{
  "header": {{
    "gr_number": "generate a realistic GR number like {req.department[:3].upper()}/2024/CR-XXX/{req.department[:3].upper()}-1",
    "department": "{req.department} Department",
    "date": "{today}",
    "subject": "{req.subject}"
  }},
  "preamble": "A detailed 80-120 word background paragraph explaining the context and need for this resolution.",
  "references": [
    "MANDATORY — include at least 3 real references: relevant Maharashtra Acts, previous GR numbers, Central Government schemes, or Maharashtra Rules that legally authorize this resolution. Never leave this empty."
  ],
  "resolution_text": "The operative text of the resolution in numbered clauses (1), (2), (3) etc. Must be detailed, at least 150 words, and directly address all key points provided.",
  "financial_implications": {{
    "budget_head": "Relevant budget head code and description",
    "estimated_annual_cost": "Amount in rupees or 'Not applicable'",
    "source": "Consolidated Fund of State / Central Assistance / etc."
  }},
  "distribution_list": [
    "List each recipient office or designation as a separate string — minimum 4 entries"
  ],
  "signature_block": {{
    "signatory_name": "Full name of signing officer",
    "designation": "Designation (e.g., Principal Secretary)",
    "department": "{req.department} Department"
  }}
}}"""


@router.post("/draft")
async def create_draft(req: DraftRequest):
    try:
        if req.department not in DEPARTMENTS:
            raise HTTPException(400, f"Department must be one of: {', '.join(DEPARTMENTS)}")

        # Validate subject is a real GR topic before spending tokens on a full draft
        validation_prompt = f"""You are a Maharashtra government officer. Decide if the following is a valid, meaningful subject for a Government Resolution (GR).

Subject: "{req.subject}"
Department: {req.department}
Purpose given: "{req.purpose}"

A valid GR subject must describe a real government policy action, scheme, rule revision, appointment, delegation, or administrative matter. Random words, test inputs, greetings, or nonsensical text are NOT valid.

Reply with ONLY one of these two formats:
VALID
or
INVALID: <one sentence explaining why>"""

        check = complete("You are a strict validator. Reply only as instructed.", validation_prompt, max_tokens=60)
        if check.strip().upper().startswith("INVALID"):
            reason = check.strip().split(":", 1)[-1].strip() if ":" in check else "Subject is not a valid GR topic."
            raise HTTPException(400, f"Invalid subject: {reason}")

        web_context = ""
        if USE_WEB_GR_CONTEXT:
            try:
                web_context = fetch_relevant_grs(req.subject, req.department)
            except Exception:
                pass  # non-fatal — fall back to original behaviour

        raw = complete(SYSTEM_PROMPT, build_prompt(req, web_context))

        try:
            start = raw.find("{")
            end = raw.rfind("}") + 1
            draft = json.loads(raw[start:end])
        except Exception as e:
            raise HTTPException(500, f"Failed to parse LLM response as JSON: {e}\nRaw: {raw[:500]}")

        validation = validate_draft(draft)

        db = await get_db()
        try:
            cursor = await db.execute(
                "INSERT INTO drafts (department, subject, draft_json, validation_json) VALUES (?, ?, ?, ?)",
                (req.department, req.subject, json.dumps(draft), json.dumps(validation)),
            )
            await db.commit()
            draft_id = cursor.lastrowid
        finally:
            await db.close()

        return {"draft": draft, "validation": validation, "draft_id": draft_id}

    except HTTPException:
        raise
    except Exception as e:
        print(traceback.format_exc())  # visible to YOU in the terminal, not the user
        return JSONResponse(status_code=500, content={
            "detail": "Draft generation is temporarily unavailable. Please try again in a moment."
        })
