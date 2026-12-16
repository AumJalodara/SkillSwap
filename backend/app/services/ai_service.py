import re
import httpx
import json
from app.core.config import settings

async def generate_json(instruction: str, data: dict) -> dict:
    if not settings.GROQ_API_KEY:
        return {}
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "openai/gpt-oss-20b",
                    "messages": [
                        {
                            "role": "system",
                            "content": instruction
                        },
                        {
                            "role": "user",
                            "content": json.dumps(data)
                        }
                    ],
                    "temperature": 0.1,
                    "response_format": {"type": "json_object"}
                }
            )
            response.raise_for_status()
            data = response.json()
            content = data["choices"][0]["message"]["content"]
            result = json.loads(content)
            return result if isinstance(result, dict) else {}
    except (httpx.HTTPError, KeyError, ValueError, IndexError, TypeError):
        return {}


async def extract_skills_from_text(text: str) -> dict:
    result = await generate_json(
        "Extract skills as JSON with teaching and learning arrays of short skill names.",
        {"text": text},
    )
    keys = ("teaching", "learning")
    valid = all(isinstance(result.get(k), list) for k in keys)
    if not valid:
        result = {"teaching": [], "learning": []}
        for clause in re.split(r"[.!?]\s+|;|\n|\b(?:and|but)\s+(?=I |want to |learn |teach )", text, flags=re.I):
            match = re.search(r"\b(teach|know|experience in|good at|learn|study|practice)\s+(.+)", clause, re.I)
            if match:
                key = "learning" if match[1].lower() in ("learn", "study", "practice") else "teaching"
                result[key].extend(re.split(r",|\band\b", match[2].rstrip("."), flags=re.I))
    cleaned = {}
    for key in keys:
        names = (s.strip() for s in result[key] if isinstance(s, str) and 0 < len(s.strip()) <= 100)
        cleaned[key] = list(dict.fromkeys(names))[:12]
    return {**cleaned, "source": "ai" if valid else "local"}


async def session_plan(skill: str, minutes: int) -> dict:
    result = await generate_json(
        "Plan a beginner peer lesson. Return JSON with steps, an array of three short "
        "strings: a specific demonstration, a hands-on exercise and a review question. No links.",
        {"skill": skill, "minutes": minutes},
    )
    steps = result.get("steps")
    if isinstance(steps, list) and len(steps) == 3 and all(
        isinstance(s, str) and 0 < len(s.strip()) <= 400 for s in steps
    ):
        return {"source": "ai", "steps": steps}
    return {"source": "template", "steps": [
        f"Choose one small task in {skill}. Have the teacher demonstrate it aloud.",
        "Let the learner repeat the task independently, then change one part and try again.",
        "What was the hardest step? Explain it back and agree on one practice task.",
    ]}
