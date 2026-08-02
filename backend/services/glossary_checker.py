import json
import re
from pathlib import Path

GLOSSARY_PATH = Path(__file__).parent.parent / "data" / "glossary.json"

with open(GLOSSARY_PATH, encoding="utf-8") as f:
    _data = json.load(f)

GLOSSARY = _data["terms"]
PHRASE_CORRECTIONS = _data.get("phrase_corrections", [])


def check_glossary(draft_text: str) -> dict:
    """
    Scan draft text for:
    1. Approved terms already used correctly (findings) — confirms consistency.
    2. Non-standard variants of a term that should be corrected (mismatches) — FR-8/FR-9.
    3. General non-standard drafting phrases with a preferred replacement — FR-8/FR-9.
    """
    findings = []
    mismatches = []

    for term in GLOSSARY:
        english = term["english"]
        marathi = term["marathi"]
        abbreviation = term.get("abbreviation")

        pattern = re.compile(r"\b" + re.escape(english) + r"\b", re.IGNORECASE)
        if pattern.search(draft_text):
            findings.append({
                "english_term": english,
                "marathi_equivalent": marathi,
                "abbreviation": abbreviation,
                "domain": term.get("domain"),
                "suggestion": (
                    f"Use '{english}' consistently; Marathi equivalent: '{marathi}'"
                    + (f" (abbrev: {abbreviation})" if abbreviation else "")
                ),
            })

        # FR-8: flag non-standard variants of this term if present instead of the approved form
        for variant in term.get("variants", []):
            vpattern = re.compile(r"\b" + re.escape(variant) + r"\b", re.IGNORECASE)
            if vpattern.search(draft_text) and not pattern.search(draft_text):
                mismatches.append({
                    "found": variant,
                    "expected": english,
                    "marathi_equivalent": marathi,
                    "domain": term.get("domain"),
                    "reason": f"'{variant}' is a non-standard variant of the approved term '{english}'.",
                })

    # General drafting-phrase corrections not tied to a single vocabulary term
    for correction in PHRASE_CORRECTIONS:
        non_standard = correction["non_standard"]
        cpattern = re.compile(re.escape(non_standard), re.IGNORECASE)
        if cpattern.search(draft_text):
            mismatches.append({
                "found": non_standard,
                "expected": correction["correct"],
                "marathi_equivalent": None,
                "domain": "drafting_convention",
                "reason": correction.get("note", f"Use '{correction['correct']}' instead."),
            })

    return {
        "terms_found": len(findings),
        "findings": findings,
        "mismatches_found": len(mismatches),
        "mismatches": mismatches,
        "note": "Ensure each term is used consistently throughout the document and matches its standard Marathi equivalent in bilingual versions.",
    }