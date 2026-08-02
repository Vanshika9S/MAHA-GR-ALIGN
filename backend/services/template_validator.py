import json
import re
from pathlib import Path

SCHEMA_PATH = Path(__file__).parent.parent / "data" / "mop_schema.json"

with open(SCHEMA_PATH, encoding="utf-8") as f:
    MOP_SCHEMA = json.load(f)


def validate_draft(draft: dict) -> dict:
    """
    Validate a generated GR draft dict against the MOP schema.
    Returns {"valid": bool, "issues": [...], "score": int (0-100)}
    """
    issues = []
    passed = 0
    total = 0

    for section in MOP_SCHEMA["sections"]:
        sid = section["id"]
        label = section["label"]
        required = section.get("required", False)
        total += 1

        if sid not in draft or not draft[sid]:
            if required:
                issues.append({
                    "severity": "error",
                    "section": sid,
                    "label": label,
                    "message": f"Required section '{label}' is missing or empty.",
                })
            else:
                issues.append({
                    "severity": "info",
                    "section": sid,
                    "label": label,
                    "message": f"Optional section '{label}' is not present.",
                })
            continue

        passed += 1
        value = draft[sid]

        # Word count check
        min_words = section.get("min_words")
        if min_words and isinstance(value, str):
            word_count = len(value.split())
            if word_count < min_words:
                issues.append({
                    "severity": "warning",
                    "section": sid,
                    "label": label,
                    "message": f"'{label}' has {word_count} words; minimum recommended is {min_words}.",
                })

        # Field presence check for structured sections
        required_fields = section.get("fields", [])
        if required_fields and isinstance(value, dict):
            for field in required_fields:
                if not value.get(field):
                    issues.append({
                        "severity": "warning",
                        "section": sid,
                        "label": label,
                        "message": f"Field '{field}' is missing in '{label}'.",
                    })

        # Budget head format check (FR-11): must match DDDD-DD-DDD-DD
        budget_pattern = section.get("budget_head_pattern")
        if budget_pattern and isinstance(value, dict):
            budget_head = value.get("budget_head", "")
            example = section.get("budget_head_example", "2054-00-101-02")
            if budget_head and not re.match(budget_pattern, budget_head.strip()):
                issues.append({
                    "severity": "error",
                    "section": sid,
                    "label": label,
                    "message": (
                        f"Budget head '{budget_head}' does not match required format "
                        f"DDDD-DD-DDD-DD (e.g. {example})."
                    ),
                })

    structure_score = round((passed / total) * 100) if total > 0 else 0
    errors = [i for i in issues if i["severity"] == "error"]
    warnings = [i for i in issues if i["severity"] == "warning"]

    # FR-10 fix: score must reflect issue severity, not just section presence —
    # otherwise a draft can score 100 while still failing validation (e.g. a
    # malformed budget head inside an otherwise-present section), which is a
    # direct contradiction between score and the valid flag below.
    error_penalty = min(len(errors) * 20, 70)
    warning_penalty = min(len(warnings) * 5, 20)
    score = max(0, structure_score - error_penalty - warning_penalty)

    return {
        "valid": len(errors) == 0,
        "score": score,
        "issues": issues,
    }