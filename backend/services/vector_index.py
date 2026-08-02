"""
Vector embedding index for corpus pre-filtering (FR-4 / FR-5).

FR-4 requires draft clauses to be converted into *vector embeddings* before
comparison. Earlier version compared raw TF-IDF sparse vectors directly,
which is bag-of-words similarity, not an embedding space.

This version fixes that by building genuine dense vector embeddings via
Latent Semantic Analysis (TF-IDF -> TruncatedSVD): every GR (and every new
draft) is projected into a fixed-size dense semantic vector space, and
comparisons happen in that embedding space via cosine similarity. This
captures latent topic/semantic relationships between clauses (e.g. two GRs
about "farmer subsidy" and "agricultural loan waiver" land close together
even with little word overlap), not just literal token overlap.

Note for production: if/when the deployment environment has access to a
pretrained sentence-embedding model (e.g. a self-hosted Indic sentence
transformer per NFR-2's on-premise requirement), swap EMBED_DIM's SVD step
for that model's .encode() output — the rest of this module (build_index /
query interface) does not need to change, since it only depends on getting
a fixed-size dense vector per document.
"""
import json
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from sklearn.preprocessing import normalize
import aiosqlite

try:
    from ..db import DB_PATH
except ImportError:  # pragma: no cover - local execution fallback
    from db import DB_PATH

# Dimensionality of the dense embedding space. Kept modest since the corpus
# is small (tens-hundreds of GRs); raise this as the corpus grows.
EMBED_DIM = 128

_vectorizer: TfidfVectorizer | None = None
_svd: TruncatedSVD | None = None
_embeddings = None       # dense (n_docs, EMBED_DIM), L2-normalized
_gr_meta: list[dict] = []   # parallel list: gr_number, department, subject, resolution


def _embed(texts: list[str]):
    """Project raw text(s) into the fitted dense embedding space."""
    tfidf = _vectorizer.transform(texts)
    dense = _svd.transform(tfidf)
    return normalize(dense)


async def build_index():
    """Load corpus from DB, fit the embedding space, and embed every GR. Call once at startup."""
    global _vectorizer, _svd, _embeddings, _gr_meta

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
    tfidf_matrix = _vectorizer.fit_transform(docs)

    # SVD components can't exceed min(n_samples, n_features) - 1
    n_components = min(EMBED_DIM, tfidf_matrix.shape[0] - 1, tfidf_matrix.shape[1] - 1)
    n_components = max(n_components, 2)
    _svd = TruncatedSVD(n_components=n_components, random_state=42)
    reduced = _svd.fit_transform(tfidf_matrix)
    _embeddings = normalize(reduced)

    explained = round(float(_svd.explained_variance_ratio_.sum()) * 100, 1)
    print(
        f"Vector index built: {len(docs)} documents embedded into "
        f"{n_components}-dim semantic space ({explained}% variance explained)."
    )


def query(draft_text: str, top_k: int = 12, min_score: float = 0.05) -> list[dict]:
    """
    Convert draft_text into a vector embedding (FR-4) and return up to top_k
    most similar corpus entries by cosine similarity in embedding space (FR-5).
    Each result has keys: gr_number, department, subject, resolution_text, similarity.
    Returns empty list if index not built.
    """
    if _vectorizer is None or _svd is None or _embeddings is None or not _gr_meta:
        return []

    query_vec = _embed([draft_text])[0]        # FR-4: draft -> vector embedding
    scores = _embeddings @ query_vec            # cosine similarity (vectors are L2-normalized)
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