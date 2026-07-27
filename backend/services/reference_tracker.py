import re
import json
import aiosqlite
from db import DB_PATH

GR_PATTERN = re.compile(r"\b([A-Z]{2,6}/\d{4}/CR-\d+/[A-Z0-9-]+)\b")
ACT_PATTERN = re.compile(r"\b(Maharashtra [A-Z][A-Za-z\s]+ Act \d{4}|[A-Z][A-Za-z\s]+ Act,?\s*\d{4})\b")


async def track_references(draft_text: str) -> dict:
    """
    Extract GR numbers and Act names from draft text.
    Validate GR numbers against the corpus.
    Returns structured reference report.
    """
    gr_refs = list(set(GR_PATTERN.findall(draft_text)))
    act_refs = list(set(ACT_PATTERN.findall(draft_text)))

    validated_grs = []
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        for gr_num in gr_refs:
            cursor = await db.execute(
                "SELECT id, subject, department FROM corpus WHERE gr_number = ?", (gr_num,)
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
        "total_gr_citations": len(gr_refs),
        "unverified_grs": sum(1 for g in validated_grs if not g["found"]),
    }
