import asyncio
from db import init_db, seed_corpus

async def main():
    await init_db()
    await seed_corpus()
    print("Database initialized and seeded successfully.")

if __name__ == "__main__":
    asyncio.run(main())
