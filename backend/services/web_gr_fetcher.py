"""
Fetches relevant GRs from mahaegr.in to use as context during draft generation.
Toggle USE_WEB_GR_CONTEXT in config.py to enable/disable.
"""

import httpx
import re
from bs4 import BeautifulSoup

SEARCH_URL = "https://www.mahaegr.in/search?q={query}"
MAX_RESULTS = 3
FETCH_TIMEOUT = 10


def _extract_text(html: str) -> str:
    soup = BeautifulSoup(html, "html.parser")
    # Remove scripts, styles, nav
    for tag in soup(["script", "style", "nav", "header", "footer"]):
        tag.decompose()
    text = soup.get_text(separator="\n")
    # Collapse whitespace
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    return "\n".join(lines)[:3000]


def _search_mahaegr(query: str) -> list[dict]:
    """Search mahaegr.in and return list of {title, url} results."""
    try:
        url = SEARCH_URL.format(query=query.replace(" ", "+"))
        resp = httpx.get(url, timeout=FETCH_TIMEOUT, follow_redirects=True,
                         headers={"User-Agent": "Mozilla/5.0"})
        if resp.status_code != 200:
            return []
        soup = BeautifulSoup(resp.text, "html.parser")
        results = []
        for a in soup.select("a[href*='mahaegr.in']"):
            href = a.get("href", "")
            title = a.get_text(strip=True)
            if "blog-post" in href and title and len(title) > 5:
                results.append({"title": title, "url": href})
        # Deduplicate by URL
        seen = set()
        unique = []
        for r in results:
            if r["url"] not in seen:
                seen.add(r["url"])
                unique.append(r)
        return unique[:MAX_RESULTS]
    except Exception:
        return []


def _fetch_gr_text(url: str) -> str:
    """Fetch a single GR page and return its text content."""
    try:
        resp = httpx.get(url, timeout=FETCH_TIMEOUT, follow_redirects=True,
                         headers={"User-Agent": "Mozilla/5.0"})
        if resp.status_code != 200:
            return ""
        return _extract_text(resp.text)
    except Exception:
        return ""


def fetch_relevant_grs(subject: str, department: str) -> str:
    """
    Search mahaegr.in for GRs related to the subject/department,
    fetch top results, and return formatted context string for the prompt.
    Returns empty string if nothing found or on error.
    """
    query = f"{department} {subject}"
    results = _search_mahaegr(query)

    if not results:
        # Try subject alone
        results = _search_mahaegr(subject)

    if not results:
        return ""

    context_parts = []
    for r in results:
        text = _fetch_gr_text(r["url"])
        if text:
            context_parts.append(
                f"--- Existing GR from mahaegr.in ---\n"
                f"Title: {r['title']}\nURL: {r['url']}\n\n{text[:1500]}"
            )

    if not context_parts:
        return ""

    return (
        "\n\nRELEVANT EXISTING MAHARASHTRA GRs FROM mahaegr.in (use as reference context):\n\n"
        + "\n\n".join(context_parts)
    )
