import json
import os

import httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from prompt import build_system_prompt, build_user_prompt

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"

app = FastAPI()


class EvaluateRequest(BaseModel):
    composition: str
    expected_level: str


@app.get("/health")
def health():
    return {"status": "ok", "model": os.getenv("OPENROUTER_MODEL", "<unset>")}


@app.post("/evaluate")
async def evaluate(req: EvaluateRequest):
    api_key = os.getenv("OPENROUTER_API_KEY")
    model = os.getenv("OPENROUTER_MODEL")

    if not api_key:
        raise HTTPException(500, "OPENROUTER_API_KEY is not set. Fill in .env and restart.")
    if not model:
        raise HTTPException(500, "OPENROUTER_MODEL is not set. Fill in .env and restart.")

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": os.getenv("OPENROUTER_SITE_URL", "http://localhost:8090"),
        "X-Title": os.getenv("OPENROUTER_APP_NAME", "Composition Feedback"),
    }
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": build_system_prompt(req.expected_level)},
            {"role": "user", "content": build_user_prompt(req.composition, req.expected_level)},
        ],
        "temperature": 0.4,
        "response_format": {"type": "json_object"},
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        resp = await client.post(OPENROUTER_URL, headers=headers, json=payload)

    if resp.status_code != 200:
        raise HTTPException(resp.status_code, f"OpenRouter error: {resp.text}")

    content = resp.json()["choices"][0]["message"]["content"]

    # Some models wrap the JSON in ```json ... ``` fences — strip them if present.
    text = content.strip()
    if text.startswith("```"):
        text = text.strip("`")
        if text.lower().startswith("json"):
            text = text[4:]
        text = text.strip()

    try:
        feedback = json.loads(text)
    except json.JSONDecodeError:
        raise HTTPException(502, f"Model did not return valid JSON. Raw content: {content[:500]}")

    return {"feedback": feedback}
