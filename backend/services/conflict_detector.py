import json
import aiosqlite
from db import DB_PATH
from services.claude_client import complete


async def detect_conflicts(draft: dict, department: str) -> dict:
    """
    Compare the new draft against all corpus GRs from OTHER departments
    using Claude to identify semantic conflicts, overlaps, or contradictions.
    """
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute(
            "SELECT gr_number, department, subject, full_json FROM corpus WHERE department != ?",
            (department,),
        )
        rows = await cursor.fetchall()

    if not rows:
        return {"conflicts": [], "summary": "No corpus GRs found for comparison."}

    corpus_summary = []
    for row in rows:
        gr = json.loads(row["full_json"])
        corpus_summary.append(
            f"GR: {row['gr_number']} | Dept: {row['department']} | Subject: {row['subject']}\n"
            f"Resolution: {gr.get('resolution_text', '')[:400]}"
        )

    corpus_text = "\n\n---\n\n".join(corpus_summary)

    draft_text = (
        f"Department: {draft.get('header', {}).get('department', department)}\n"
        f"Subject: {draft.get('header', {}).get('subject', '')}\n"
        f"Preamble: {draft.get('preamble', '')}\n"
        f"Resolution: {draft.get('resolution_text', '')}"
    )

    system = (
        "You are a legal expert specializing in Maharashtra government policy. "
        "Your task is to identify conflicts or contradictions between a new draft GR and existing GRs."
    )

    user = f"""Analyze the NEW DRAFT GR below and identify any CONFLICTS, CONTRADICTIONS, or significant OVERLAPS
with the EXISTING GRs in the corpus. Only flag real conflicts — where two GRs give conflicting instructions,
duplicate financial delegations, or overlap in jurisdiction/scope.

NEW DRAFT GR:
{draft_text}

EXISTING CORPUS GRs:
{corpus_text}

Respond in this exact JSON format (array, even if empty):
[
  {{
    "conflicting_gr": "GR_NUMBER",
    "department": "DEPARTMENT",
    "conflict_type": "contradiction|overlap|duplicate_delegation|jurisdictional",
    "severity": "high|medium|low",
    "similarity_score": 85,
    "explanation": "One clear sentence explaining the conflict.",
    "recommendation": "One sentence on how to resolve it.",
    "rule_triggered": "Name of the MOP rule or policy principle that was violated (e.g. 'Single-authority delegation rule', 'Non-duplication of financial powers')."
  }}
]

similarity_score is an integer 0-100 representing how semantically similar/overlapping the two GRs are (100 = identical scope, 0 = no overlap).
Return only the JSON array, no other text."""

    raw = complete(system, user, max_tokens=2048)

    try:
        start = raw.find("[")
        end = raw.rfind("]") + 1
        conflicts = json.loads(raw[start:end])
    except Exception:
        conflicts = []

    return {
        "conflicts": conflicts,
        "corpus_size": len(rows),
        "summary": f"Checked against {len(rows)} GRs. Found {len(conflicts)} potential conflict(s).",
    }
