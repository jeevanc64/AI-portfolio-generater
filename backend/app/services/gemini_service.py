import asyncio
import json
import os
import re
from typing import Optional
from dotenv import load_dotenv
from google import genai
from google.genai import errors, types
from app.schemas import PortfolioData

# backend/.env wins over variables that other tools set on this computer.
load_dotenv(override=True)

SYSTEM_PROMPT = """
You are an expert career coach and portfolio copywriter.
Convert the user's resume or rough personal summary into a polished, structured portfolio JSON.

Rules:
1. Keep all facts truthful to the provided input. Do not invent fake companies, degrees, or URLs.
2. Improve rough phrasing into concise, impactful portfolio copy (first-person for 'bio', action-oriented for 'experience' and 'projects').
3. Assign unique short string IDs (e.g., "exp-1", "proj-1", "edu-1") to each list item.
4. Always keep section_order as ["about", "experience", "projects", "skills", "education", "contact"].
5. If a field (like GitHub or location) is missing from the input, leave it as an empty string "".
6. Any populated URLs (live_url, repo_url, image_url, socials.*) must be full http:// or https:// URLs; otherwise leave them as an empty string "".
"""

_client: Optional[genai.Client] = None
_client_api_key: Optional[str] = None


def get_gemini_client() -> genai.Client:
    """Return a lazy singleton Gemini client configured from GEMINI_API_KEY."""
    global _client, _client_api_key
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is not configured.")
    if _client is None or _client_api_key != api_key:
        # Set the address explicitly so GOOGLE_GEMINI_BASE_URL cannot redirect requests.
        base_url = os.getenv("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com")
        _client = genai.Client(
            api_key=api_key,
            vertexai=False,
            http_options=types.HttpOptions(base_url=base_url),
        )
        _client_api_key = api_key
    return _client


def _clean_url(value) -> str:
    """Add a missing https:// and blank anything that still is not a web URL."""
    url = value.strip() if isinstance(value, str) else ""
    if re.match(r"^[\w-]+(\.[\w-]+)+(/|$)", url):
        url = "https://" + url
    return url if re.match(r"^https?://[^\s<>\"']+$", url, re.IGNORECASE) else ""


def _clean_ai_data(data: dict) -> dict:
    """Stop one badly formatted link or email from rejecting the whole portfolio."""
    socials = data.get("socials") or {}
    data["socials"] = {key: _clean_url(val) for key, val in socials.items()}
    for project in data.get("projects") or []:
        for key in ("live_url", "repo_url", "image_url"):
            project[key] = _clean_url(project.get(key))
    found = re.search(r"[^@\s<>:\"'|,;]+@[^@\s<>:\"'|,;]+", data.get("email") or "")
    data["email"] = found.group(0) if found else ""
    return data


async def generate_portfolio_from_text(raw_text: str) -> PortfolioData:
    """Turn resume or summary text into structured portfolio data."""
    client = get_gemini_client()

    primary = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    backup = os.getenv("GEMINI_FALLBACK_MODEL", "gemini-3.8-flash")
    # When Google is overloaded (503): wait and retry, then try the backup model.
    attempts = [(primary, 0), (primary, 2), (backup, 1), (backup, 4)]
    for number, (model, delay) in enumerate(attempts, start=1):
        await asyncio.sleep(delay)
        try:
            response = await client.aio.models.generate_content(
                model=model,
                contents=f"Here is the user's resume or summary:\n\n{raw_text}",
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    response_mime_type="application/json",
                    response_schema=PortfolioData,
                    temperature=0.4,
                ),
            )
            break
        except errors.ServerError as exc:
            if exc.code != 503 or number == len(attempts):
                raise

    response_text = getattr(response, "text", None) if response is not None else None
    if not response_text or not response_text.strip():
        raise ValueError("Gemini returned an empty response.")

    return PortfolioData.model_validate(_clean_ai_data(json.loads(response_text)))