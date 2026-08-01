# NFR-2 NOTE: SRS requires drafts to stay on-premise / State Data Centre.
# This implementation uses Groq's cloud API for hackathon speed.
# Production path: replace get_client() / complete() with a self-hosted Indic LLM
# (e.g. Airavata, Sarvam-1, or any OpenAI-compatible on-prem endpoint).
# Only this file needs to change — all callers use the complete() interface.
import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

_client = None

def get_client():
    global _client
    if _client is None:
        _client = Groq(api_key=os.environ["GROQ_API_KEY"])
    return _client

def complete(system: str, user: str, max_tokens: int = 4096) -> str:
    client = get_client()
    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        max_tokens=max_tokens,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    )
    return response.choices[0].message.content