"""
TF-IDF vector index for corpus pre-filtering.
Finds top-K most similar GRs before sending to the LLM,
so the prompt stays small regardless of corpus size.
"""
import json
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import aiosqlite
from db import DB_PATH

_vectorizer: TfidfVectorizer | None = None
_matrix = None          # sparse (n_docs, n_features)
_gr_meta: list[dict] = []   # parallel list: gr_number, department, subject, resolution


async def build_index():
    """Load corpus from DB and fit TF-IDF index. Call once at startup."""
    global _vectorizer, _matrix, _gr_meta

    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute("SELECT gr_number, department, subject, full_json FROM corpus")
        rows = await cursor.fetchall()

    if not rows:
        print("Vector index: corpus empty, skipping build.")
        return

    _gr_meta = []
    docs = []
    for row in rows:
        gr = json.loads(row["full_json"])
        text = f"{row['subject']} {gr.get('preamble', '')} {gr.get('resolution_text', '')}"
        docs.append(text)
        _gr_meta.append({
            "gr_number": row["gr_number"],
            "department": row["department"],
            "subject": row["subject"],
            "resolution_text": gr.get("resolution_text", ""),
            "full_json": gr,
        })

    _vectorizer = TfidfVectorizer(max_features=8000, ngram_range=(1, 2), sublinear_tf=True)
    _matrix = _vectorizer.fit_transform(docs)
    print(f"Vector index built: {len(docs)} documents, {_matrix.shape[1]} features.")


def query(draft_text: str, top_k: int = 12, min_score: float = 0.05) -> list[dict]:
    """
    Return up to top_k most similar corpus entries for a query text.
    Each result has keys: gr_number, department, subject, resolution_text, similarity.
    Returns empty list if index not built.
    """
    if _vectorizer is None or _matrix is None or not _gr_meta:
        return []

    vec = _vectorizer.transform([draft_text])
    scores = cosine_similarity(vec, _matrix).flatten()
    top_indices = np.argsort(scores)[::-1][:top_k]

    results = []
    for idx in top_indices:
        score = float(scores[idx])
        if score < min_score:
            break
        entry = dict(_gr_meta[idx])
        entry["similarity"] = round(score * 100, 1)
        results.append(entry)
    return results
