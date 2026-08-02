import json
import aiosqlite
try:
    from ..db import DB_PATH
    from ..services.claude_client import complete
    from ..services.links import gr_source_url
except ImportError:  # pragma: no cover - local execution fallback
    from db import DB_PATH
    from services.claude_client import complete
    from services.links import gr_source_url


async def suggest_precedents(subject: str, purpose: str, department: str) -> dict:
    """
    Look at the corpus of existing GRs and suggest which ones are relevant
    precedents/citations for a new draft, based on subject and purpose.
    """
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute(
            "SELECT gr_number, department, subject, full_json FROM corpus"
        )
        rows = await cursor.fetchall()

    if not rows:
        return {"suggestions": [], "corpus_size": 0}

    corpus_text = []
    for row in rows:
        gr = json.loads(row["full_json"])
        corpus_text.append(
            f"GR: {row['gr_number']} | Dept: {row['department']} | Subject: {row['subject']}\n"
            f"Summary: {gr.get('resolution_text', '')[:300]}"
        )
    corpus_str = "\n\n---\n\n".join(corpus_text)

    system = (
        "You are a Maharashtra government policy expert. Your job is to identify "
        "which existing GRs are relevant precedents that a new draft GR should cite."
    )
    user = f"""A government officer is about to draft a new GR with the following details:

Department: {department}
Subject: {subject}
Purpose: {purpose}

Below is a list of existing GRs in the corpus. Identify up to 5 that are genuinely
relevant precedents this new GR should reference (same policy area, related jurisdiction,
prior related decisions). Do not force matches if nothing is relevant.

EXISTING GRs:
{corpus_str}

Respond in this exact JSON format (array, even if empty):
[
  {{
    "gr_number": "GR_NUMBER",
    "department": "DEPARTMENT",
    "subject": "SUBJECT",
    "relevance_reason": "One clear sentence on why this is a relevant precedent."
  }}
]

Return only the JSON array, no other text."""

    raw = complete(system, user, max_tokens=1024)

    try:
        start = raw.find("[")
        end = raw.rfind("]") + 1
        suggestions = json.loads(raw[start:end])
    except Exception:
        suggestions = []

    for s in suggestions:
        s["source_url"] = gr_source_url(s.get("gr_number", ""))

    return {"suggestions": suggestions, "corpus_size": len(rows)}