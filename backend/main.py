from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from db import init_db, seed_corpus
from routers import draft, align, translate, validate, precedents, export, upload
from services import vector_index


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    await seed_corpus()
    await vector_index.build_index()
    yield


app = FastAPI(title="MAHA-GR-Align API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000","https://maha-gr-align.vercel.app/"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(draft.router)
app.include_router(align.router)
app.include_router(validate.router)
app.include_router(translate.router)
app.include_router(precedents.router)
app.include_router(export.router)
app.include_router(upload.router)

@app.get("/health")
async def health():
    return {"status": "ok"}