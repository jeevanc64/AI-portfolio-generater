from collections import defaultdict, deque
import logging
import os
import asyncio
import threading
import time
from typing import Deque, Dict, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from app.schemas import ExportRequest, PortfolioData
from app.services.exporter import create_portfolio_zip
from app.services.gemini_service import generate_portfolio_from_text
from app.services.parser import extract_text_from_file

load_dotenv()

logger = logging.getLogger(__name__)

MIN_SUMMARY_LENGTH = 20
MAX_SUMMARY_LENGTH = 20000
DEFAULT_RATE_LIMIT_PER_MINUTE = 10


def _get_cors_origins() -> list[str]:
    raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173")
    origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
    return origins or ["http://localhost:5173"]


def _get_rate_limit_per_minute() -> int:
    raw = os.getenv("RATE_LIMIT_PER_MINUTE", str(DEFAULT_RATE_LIMIT_PER_MINUTE))
    try:
        limit = int(raw)
        return limit if limit >= 0 else DEFAULT_RATE_LIMIT_PER_MINUTE
    except ValueError:
        return DEFAULT_RATE_LIMIT_PER_MINUTE


class InMemoryRateLimiter:
    """Simple sliding-window per-IP rate limiter."""

    def __init__(self, window_seconds: float = 60.0) -> None:
        self.window_seconds = window_seconds
        self._buckets: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, client_ip: str, limit: int) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            timestamps = self._buckets[client_ip]
            while timestamps and timestamps[0] <= cutoff:
                timestamps.popleft()
            if len(timestamps) >= limit:
                raise HTTPException(
                    status_code=429,
                    detail="Rate limit exceeded. Please try again in a minute.",
                    headers={"Retry-After": "60"},
                )
            timestamps.append(now)

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


rate_limiter = InMemoryRateLimiter(window_seconds=60.0)

app = FastAPI(title="AI Portfolio Generator API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_cors_origins(),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)


@app.get("/")
def root():
    return {"message": "Backend is running. Open the app at http://localhost:5173", "docs": "/docs"}


@app.get("/api/health")
def health_check():
    gemini_configured = bool(os.getenv("GEMINI_API_KEY", "").strip())
    return {
        "status": "ok",
        "ready": gemini_configured,
        "gemini_configured": gemini_configured,
    }


@app.post("/api/generate", response_model=PortfolioData)
async def generate_portfolio(
    request: Request,
    resume: Optional[UploadFile] = File(None),
    summary: Optional[str] = Form(None),
):
    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.check(client_ip, _get_rate_limit_per_minute())

    if resume and resume.filename:
        raw_text = await extract_text_from_file(resume)
    elif summary and summary.strip():
        raw_text = summary.strip()
        if len(raw_text) < MIN_SUMMARY_LENGTH:
            raise HTTPException(
                status_code=400,
                detail=f"Summary must be at least {MIN_SUMMARY_LENGTH} characters long.",
            )
        if len(raw_text) > MAX_SUMMARY_LENGTH:
            raise HTTPException(
                status_code=413,
                detail=f"Summary must not exceed {MAX_SUMMARY_LENGTH} characters.",
            )
    else:
        raise HTTPException(
            status_code=400,
            detail="Please upload a resume file or provide a summary.",
        )

    try:
        portfolio_data = await generate_portfolio_from_text(raw_text)
        return portfolio_data
    except RuntimeError:
        logger.exception("AI generation configuration error")
        raise HTTPException(
            status_code=500,
            detail="AI generation service is not configured.",
        )
    except Exception as exc:
        logger.exception("AI generation failed")
        # Only fixed messages are returned, so upstream details never reach the browser.
        hints = {
            400: "Gemini rejected the request. Check that GEMINI_API_KEY in backend/.env is valid.",
            401: "Gemini rejected the API key. Check GEMINI_API_KEY in backend/.env.",
            403: "This API key is not allowed to use Gemini. Create a new key in Google AI Studio.",
            404: "The Gemini model was not found. Check GEMINI_MODEL in backend/.env.",
            429: "Gemini quota exceeded. Wait a little, or check your quota in Google AI Studio.",
            503: "Gemini is busy right now. Please try again in a minute.",
        }
        code = getattr(exc, "code", None)
        raise HTTPException(
            status_code=502,
            detail=hints.get(code, "Failed to generate portfolio from AI service. Please try again."),
        )


@app.post("/api/export")
def export_portfolio(payload: ExportRequest):
    zip_buffer = create_portfolio_zip(payload)
    safe_name = "".join(c if c.isalnum() else "-" for c in payload.portfolio.name.lower()).strip("-") or "portfolio"

    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}-portfolio.zip"'},
    )