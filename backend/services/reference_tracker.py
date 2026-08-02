import re
import aiosqlite
try:
    from ..db import DB_PATH
except ImportError:  # pragma: no cover - local execution fallback
    from db import DB_PATH

# Standard modern format: DEPT/YYYY/CR-NNN/OFFICE-N  (e.g. FIN/2024/CR-15/FIN-1)
GR_PATTERN = re.compile(r"\b([A-Z]{2,6}/\d{4}/CR-\d+/[A-Z0-9-]+)\b")

# Legacy / historical format seen in the real orgpedia/mahGRs corpus (e.g. "AMC-2017/", "REV-2015/45")
GR_PATTERN_LEGACY = re.compile(r"\b([A-Z]{2,6}-\d{4}/[A-Za-z0-9.\-]*)")

ACT_PATTERN = re.compile(r"\b(Maharashtra [A-Z][A-Za-z\s]+ Act \d{4}|[A-Z][A-Za-z\s]+ Act,?\s*\d{4})\b")

# FR-1: circular references (English + common Marathi marker परिपत्रक)
CIRCULAR_PATTERN = re.compile(
    r"\b((?:Circular|परिपत्रक)\s*(?:No\.?|क्र\.?)?\s*[:\-]?\s*[A-Za-z0-9/\-.]+(?:\s*(?:dated|dt\.?)\s*[\d/.\-]+)?)",
    re.IGNORECASE,
)

# FR-1: court order / judgment references — Writ Petitions, Civil/Criminal Appeals, SLPs,
# and generic "High Court / Supreme Court ... dated DD/MM/YYYY" citations.
COURT_PATTERN = re.compile(
    r"\b((?:Writ Petition|Civil Appeal|Criminal Appeal|Special Leave Petition|SLP|W\.?P\.?|PIL)"
    r"\s*(?:No\.?)?\s*\d+[/\-]?\d*\s*(?:of\s*\d{4})?"
    r"|(?:Bombay High Court|Supreme Court|High Court)[^.;\n]{0,80}?(?:dated|dt\.?)\s*[\d/.\-]+)",
    re.IGNORECASE,
)


def _dedupe_clean(matches: list[str]) -> list[str]:
    seen = set()
    out = []
    for m in matches:
        cleaned = re.sub(r"\s+", " ", m).strip().rstrip(".,;")
        if cleaned and cleaned.lower() not in seen:
            seen.add(cleaned.lower())
            out.append(cleaned)
    return out


async def track_references(draft_text: str) -> dict:
    """
    Extract cited GRs, circulars, court orders (FR-1), and Acts from draft text.
    Validate GR numbers against the corpus (FR-2) and highlight unverifiable
    citations (FR-3).
    """
    gr_refs = set(GR_PATTERN.findall(draft_text))
    # Only add legacy-format matches that aren't already substrings of a modern match
    for m in GR_PATTERN_LEGACY.findall(draft_text):
        if not any(m in g or g in m for g in gr_refs):
            gr_refs.add(m)
    gr_refs = list(gr_refs)

    act_refs = _dedupe_clean(ACT_PATTERN.findall(draft_text))
    circular_refs = _dedupe_clean(CIRCULAR_PATTERN.findall(draft_text))
    court_refs = _dedupe_clean(COURT_PATTERN.findall(draft_text))

    validated_grs = []
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        for gr_num in gr_refs:
            cursor = await db.execute(
                "SELECT id, subject, department FROM corpus WHERE gr_number = ?", (gr_num,)
            )
            row = await cursor.fetchone()
            if not row:
                # Fall back to a prefix match for legacy-format GR numbers, since
                # historical corpus entries are sometimes truncated (e.g. "AMC-2017/").
                cursor = await db.execute(
                    "SELECT id, subject, department FROM corpus WHERE gr_number LIKE ? LIMIT 1",
                    (gr_num.rstrip("/") + "%",),
                )
                row = await cursor.fetchone()
            if row:
                validated_grs.append({
                    "gr_number": gr_num,
                    "found": True,
                    "subject": row["subject"],
                    "department": row["department"],
                })
            else:
                validated_grs.append({
                    "gr_number": gr_num,
                    "found": False,
                    "subject": None,
                    "department": None,
                    "warning": "GR not found in corpus — verify manually.",
                })

    return {
        "gr_references": validated_grs,
        "act_references": [{"act": a, "note": "Manual verification recommended"} for a in act_refs],
        "circular_references": [
            {"circular": c, "note": "Not present in mahGRs corpus — manual verification recommended"}
            for c in circular_refs
        ],
        "court_references": [
            {"court_order": c, "note": "Not present in mahGRs corpus — manual verification recommended"}
            for c in court_refs
        ],
        "total_gr_citations": len(gr_refs),
        "unverified_grs": sum(1 for g in validated_grs if not g["found"]),
    }