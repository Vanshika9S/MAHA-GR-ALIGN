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
    "resolution_text": ["शासन निर्णय", "pleased to resolve", "pleased to sanction", "hereby resolved", "government resolution", "resolution text"],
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

        # FR-12 fix: for the financial section, don't just check the "budget
        # head" keyword exists — extract the actual value after "Budget
        # Head:" and validate its format. Anchored on a colon/dash right
        # after the label so we don't false-match prose that merely mentions
        # "budget head" without a colon (e.g. an error message elsewhere).
        budget_pattern = section.get("budget_head_pattern")
        if sid == "financial_implications" and budget_pattern:
            label_pattern = re.compile(r"budget\s*head\s*[:\-]\s*([^\n,;]+)", re.IGNORECASE)
            found_valid = False
            found_any = False
            for m in label_pattern.finditer(draft_text):
                candidate = m.group(1).strip().rstrip(".")
                found_any = True
                if re.match(budget_pattern, candidate):
                    found_valid = True
                    break
            if found_any and not found_valid:
                example = section.get("budget_head_example", "2054-00-101-02")
                issues.append({
                    "severity": "error",
                    "section": sid,
                    "label": label,
                    "message": f"Budget head value does not match required format DDDD-DD-DDD-DD (e.g. {example}).",
                })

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
    structure_score = round((passed_required / total_required) * 100) if total_required else 0

    errors = [i for i in issues if i["severity"] == "error"]
    warnings = [i for i in issues if i["severity"] == "warning"]
    error_penalty = min(len(errors) * 20, 70)
    warning_penalty = min(len(warnings) * 5, 20)
    score = max(0, structure_score - error_penalty - warning_penalty)

    if word_count < 40:
        score = min(score, 20)  # a near-empty draft can't score as "compliant" even if a couple keywords matched

    return {"valid": len(errors) == 0, "score": score, "issues": issues}