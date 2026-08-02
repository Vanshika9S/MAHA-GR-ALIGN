import aiosqlite
import hashlib
import json
from pathlib import Path

DB_PATH = Path(__file__).parent / "maha_gr.db"
DATA_DIR = Path(__file__).parent / "data"


async def get_db():
    return await aiosqlite.connect(DB_PATH)


async def init_db():
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS drafts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT DEFAULT (datetime('now')),
                department TEXT NOT NULL,
                subject TEXT NOT NULL,
                draft_json TEXT NOT NULL,
                validation_json TEXT
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS corpus (
                id TEXT PRIMARY KEY,
                gr_number TEXT NOT NULL,
                department TEXT NOT NULL,
                date TEXT,
                subject TEXT NOT NULL,
                full_json TEXT NOT NULL,
                keywords TEXT
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS meta (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
        """)
        # FR-15: audit trail of individual AI suggestions (reference/conflict/
        # glossary flags produced by /api/align), separate from the drafts
        # table which only stores final draft snapshots.
        await db.execute("""
            CREATE TABLE IF NOT EXISTS ai_suggestions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT DEFAULT (datetime('now')),
                draft_id INTEGER,
                department TEXT NOT NULL,
                unverified_references INTEGER DEFAULT 0,
                conflicts_flagged INTEGER DEFAULT 0,
                glossary_mismatches INTEGER DEFAULT 0,
                details_json TEXT NOT NULL
            )
        """)
        await db.commit()


def _load_gr_files() -> list:
    p = DATA_DIR / "real_corpus.json"
    if p.exists():
        with open(p, encoding="utf-8") as f:
            return json.load(f).get("corpus", [])
    return []


def _corpus_hash() -> str:
    p = DATA_DIR / "real_corpus.json"
    if not p.exists():
        return ""
    return hashlib.md5(p.read_bytes()).hexdigest()


async def seed_corpus():
    current_hash = _corpus_hash()

    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute("SELECT value FROM meta WHERE key = 'corpus_hash'")
        row = await cursor.fetchone()
        stored_hash = row[0] if row else None

        if stored_hash == current_hash:
            cursor = await db.execute("SELECT COUNT(*) FROM corpus")
            count = (await cursor.fetchone())[0]
            print(f"Corpus up to date — {count} GRs already loaded.")
            return

        # Hash mismatch: wipe corpus and reseed
        print("Corpus file changed — reseeding…")
        await db.execute("DELETE FROM corpus")

        all_grs = _load_gr_files()
        for gr in all_grs:
            await db.execute(
                "INSERT OR REPLACE INTO corpus (id, gr_number, department, date, subject, full_json, keywords) "
                "VALUES (?, ?, ?, ?, ?, ?, ?)",
                (
                    gr["id"],
                    gr["gr_number"],
                    gr["department"],
                    gr.get("date"),
                    gr["subject"],
                    json.dumps(gr),
                    json.dumps(gr.get("keywords", [])),
                ),
            )

        await db.execute(
            "INSERT OR REPLACE INTO meta (key, value) VALUES ('corpus_hash', ?)",
            (current_hash,),
        )
        await db.commit()

    real = sum(1 for g in all_grs if g.get("source") == "orgpedia/mahGRs")
    print(f"Seeded {len(all_grs)} GRs into corpus ({real} real from orgpedia/mahGRs).")