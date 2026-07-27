import aiosqlite
import json
import os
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
        await db.commit()


async def seed_corpus():
    seed_path = DATA_DIR / "seed_grs.json"
    with open(seed_path, encoding="utf-8") as f:
        data = json.load(f)

    async with aiosqlite.connect(DB_PATH) as db:
        for gr in data["corpus"]:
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
        await db.commit()
    print(f"Seeded {len(data['corpus'])} GRs into corpus.")
