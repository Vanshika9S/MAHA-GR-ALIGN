import json
import re
from pathlib import Path

GLOSSARY_PATH = Path(__file__).parent.parent / "data" / "glossary.json"

with open(GLOSSARY_PATH, encoding="utf-8") as f:
    _data = json.load(f)

GLOSSARY = _data["terms"]


def check_glossary(draft_text: str) -> dict:
    """
    Scan draft text for English legal terms that have a standard Marathi equivalent
    or abbreviation. Flag terms found in text and suggest standard form.
    """
    findings = []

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

    return {
        "terms_found": len(findings),
        "findings": findings,
        "note": "Ensure each term is used consistently throughout the document and matches its standard Marathi equivalent in bilingual versions.",
    }
