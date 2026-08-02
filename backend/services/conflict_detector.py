import json
import re
import aiosqlite
try:
    from ..db import DB_PATH
    from ..services.claude_client import complete
    from ..services import vector_index
    from ..services.links import gr_source_url
except ImportError:  # pragma: no cover - local execution fallback
    from db import DB_PATH
    from services.claude_client import complete
    from services import vector_index
    from services.links import gr_source_url

# FR-6 / Acceptance Criterion 2: a conflict is only surfaced to the user once
# its similarity score clears this floor. Keeps low-confidence LLM guesses
# from cluttering the panel with noise.
CONFLICT_SIMILARITY_THRESHOLD = 30


def _jaccard(a: str, b: str) -> int:
    """Fast token-overlap similarity, returns 0-100."""
    tokens_a = set(re.findall(r"\w+", a.lower()))
    tokens_b = set(re.findall(r"\w+", b.lower()))
    if not tokens_a or not tokens_b:
        return 0
    return round(len(tokens_a & tokens_b) / len(tokens_a | tokens_b) * 100)


async def detect_conflicts(draft: dict, department: str) -> dict:
    """
    1. Use TF-IDF vector index to find top similar GRs (scales to large corpus).
    2. Send only those candidates to the LLM for deep conflict analysis.
    """
    draft_text_combined = (
        f"{draft.get('header', {}).get('subject', '')} "
        f"{draft.get('preamble', '')} "
        f"{draft.get('resolution_text', '')}"
    )

    # --- Vector pre-filter (other departments only) ---
    candidates = [
        c for c in vector_index.query(draft_text_combined, top_k=15)
        if c["department"].lower() != department.lower()
    ][:10]

    # Fallback: if index not built yet, hit the DB directly (startup race)
    if not candidates:
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            cursor = await db.execute(
                "SELECT gr_number, department, subject, full_json FROM corpus WHERE department != ? LIMIT 20",
                (department,),
            )
            rows = await cursor.fetchall()
        candidates = []
        corpus_texts_fallback: dict[str, str] = {}
        for row in rows:
            gr = json.loads(row["full_json"])
            resolution = gr.get("resolution_text", "")
            candidates.append({
                "gr_number": row["gr_number"],
                "department": row["department"],
                "subject": row["subject"],
                "resolution_text": resolution,
            })
            corpus_texts_fallback[row["gr_number"]] = f"{row['subject']} {resolution}"
    else:
        corpus_texts_fallback = {c["gr_number"]: f"{c['subject']} {c['resolution_text']}" for c in candidates}

    corpus_size_total = len(candidates)

    if not candidates:
        return {"conflicts": [], "corpus_size": 0, "summary": "No corpus GRs found for comparison."}

    corpus_summary = []
    corpus_texts: dict[str, str] = {}
    for c in candidates:
        corpus_summary.append(
            f"GR: {c['gr_number']} | Dept: {c['department']} | Subject: {c['subject']}\n"
            f"Resolution: {c['resolution_text'][:400]}"
        )
        corpus_texts[c["gr_number"]] = f"{c['subject']} {c['resolution_text']}"

    corpus_text = "\n\n---\n\n".join(corpus_summary)

    draft_display = (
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
{draft_display}

EXISTING CORPUS GRs (pre-filtered by semantic similarity):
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
    "rule_triggered": "Name of the MOP rule or policy principle that was violated."
  }}
]

similarity_score is an integer 0-100 (100 = identical scope, 0 = no overlap).
Return only the JSON array, no other text."""

    raw = complete(system, user, max_tokens=2048)

    try:
        start = raw.find("[")
        end = raw.rfind("]") + 1
        conflicts = json.loads(raw[start:end])
    except Exception:
        conflicts = []

    for c in conflicts:
        llm_score = c.get("similarity_score")
        if llm_score is None or not isinstance(llm_score, (int, float)):
            gr_num = c.get("conflicting_gr", "")
            corpus_text_for_gr = corpus_texts.get(gr_num, corpus_texts_fallback.get(gr_num, ""))
            llm_score = _jaccard(draft_text_combined, corpus_text_for_gr)
        c["similarity_score"] = max(0, min(100, int(llm_score)))
        # FR-6: source GR link alongside the similarity score
        c["source_url"] = gr_source_url(c.get("conflicting_gr", ""))

    # Acceptance Criterion 2: only surface conflicts above the similarity threshold
    conflicts = [c for c in conflicts if c["similarity_score"] > CONFLICT_SIMILARITY_THRESHOLD]

    # Get total corpus size for display
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute("SELECT COUNT(*) FROM corpus WHERE department != ?", (department,))
        total_row = await cursor.fetchone()
    total = total_row[0] if total_row else corpus_size_total

    return {
        "conflicts": conflicts,
        "corpus_size": total,
        "summary": (
            f"Checked top {len(candidates)} semantically similar GRs (out of {total} total). "
            f"Found {len(conflicts)} potential conflict(s)."
        ),
    }