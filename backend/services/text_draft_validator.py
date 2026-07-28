import re
from pathlib import Path
import json

SCHEMA_PATH = Path(__file__).parent.parent / "data" / "mop_schema.json"

with open(SCHEMA_PATH, encoding="utf-8") as f:
    MOP_SCHEMA = json.load(f)

# Keyword markers used to detect each section inside raw, free-text drafts
# (English + Marathi, since real GRs mix both).
SECTION_KEYWORDS = {
    "header": ["government of maharashtra", "gr no", "शासन निर्णय क्र", "subject:"],
    "preamble": ["preamble", "प्रस्तावना", "whereas", "considering", "background"],
    "references": ["references", "संदर्भ", "vide", "read:"],
    "resolution_text": ["शासन निर्णय", "government is pleased to", "it is hereby resolved", "resolution"],
    "financial_implications": ["budget head", "financial implications", "sanctioned", "rs.", "अर्थसंकल्प"],
    "distribution_list": ["distribution list", "प्रत माहितीसाठी", "copy to", "copy forwarded"],
    "signature_block": ["under secretary", "principal secretary", "उप सचिव", "designation"],
}


def validate_free_text_draft(draft_text: str) -> dict:
    """
    Same {"valid", "score", "issues"} shape as validate_draft(), but works
    directly on raw pasted/typed text instead of requiring a structured
    dict. This is what lets a manually-written draft get the same MOP
    structure check an AI-generated one gets.
    """
    text = (draft_text or "").lower()
    issues = []
    passed = 0
    total = 0
    positions = {}

    for section in MOP_SCHEMA["sections"]:
        sid = section["id"]
        label = section["label"]
        required = section.get("required", False)
        total += 1

        keywords = SECTION_KEYWORDS.get(sid, [])
        first_idx = -1
        for kw in keywords:
            idx = text.find(kw)
            if idx != -1 and (first_idx == -1 or idx < first_idx):
                first_idx = idx

        if first_idx == -1:
            issues.append({
                "severity": "error" if required else "info",
                "section": sid,
                "label": label,
                "message": f"{'Required' if required else 'Optional'} section '{label}' was not detected in the draft.",
            })
            continue

        passed += 1
        positions[sid] = first_idx

    # Order check: required sections should appear in schema order
    ordered_present = [s["id"] for s in MOP_SCHEMA["sections"] if s["id"] in positions and s.get("required")]
    for i in range(1, len(ordered_present)):
        prev_id, cur_id = ordered_present[i - 1], ordered_present[i]
        if positions[cur_id] < positions[prev_id]:
            issues.append({
                "severity": "warning",
                "section": cur_id,
                "label": cur_id,
                "message": f"'{cur_id}' appears before '{prev_id}' — MOP expects the reverse order.",
            })

    # Coarse length sanity check (catches "just a subject line" drafts)
    word_count = len(draft_text.split()) if draft_text else 0
    if word_count < 40:
        issues.append({
            "severity": "error",
            "section": "overall",
            "label": "Draft length",
            "message": f"Draft is only {word_count} words — far shorter than a real GR. Likely missing most required content.",
        })

    total_required = sum(1 for s in MOP_SCHEMA["sections"] if s.get("required"))
    passed_required = sum(1 for s in MOP_SCHEMA["sections"] if s.get("required") and s["id"] in positions)
    score = round((passed_required / total_required) * 100) if total_required else 0
    if word_count < 40:
        score = min(score, 20)  # a near-empty draft can't score as "compliant" even if a couple keywords matched

    errors = [i for i in issues if i["severity"] == "error"]
    return {"valid": len(errors) == 0, "score": score, "issues": issues}    