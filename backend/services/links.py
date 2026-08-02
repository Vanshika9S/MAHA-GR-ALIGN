"""
FR-6: Build a source link for a cited GR so the user can trace it back to the
official archive. The mahGRs corpus doesn't store per-GR permalinks, so this
builds a search-style deep link into the official Maharashtra GR portal named
in the SRS (Section 1.3 dataset links) using the GR number as the query.
"""
from urllib.parse import quote

GR_PORTAL_SEARCH_BASE = "https://gr.maharashtra.gov.in/1145/Government-Resolutions"


def gr_source_url(gr_number: str) -> str:
    return f"{GR_PORTAL_SEARCH_BASE}?search={quote(gr_number)}"