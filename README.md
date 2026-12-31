# THE ARCADE — AI Portfolio Builder

An AI-powered portfolio generator and career-readiness workspace built with **FastAPI + Google Gemini (`google-genai`)** on the backend, **React + Vite + Tailwind CSS** on the frontend, and **Supabase (Auth + PostgreSQL with RLS)** for optional cloud sync. Guests can use the full app via `localStorage` and sign in anytime to migrate and persist their builds, drafts, and workspace settings.

This document is structured for both developers and coding agents working in this repository.

---

## 1. Repository Layout

```text
ai-portfolio-builder/
├── .gitignore
├── README.md
├── backend/
│   ├── .env                         # Local secrets (gitignored; never commit)
│   ├── .env.example                 # Required/optional backend env vars
│   ├── requirements.txt             # Pinned Python dependencies
│   ├── app/
│   │   ├── main.py                  # FastAPI app, CORS, rate limiter, endpoints
│   │   ├── schemas.py               # Pydantic models & security validators
│   │   ├── services/
│   │   │   ├── parser.py            # Chunked PDF/DOCX/TXT text extraction (5 MB cap)
│   │   │   ├── gemini_service.py    # Async Gemini 2.5 Flash structured extraction
│   │   │   └── exporter.py          # Hardened Jinja2 + asset ZIP builder
│   │   └── templates/
│   │       ├── base.html            # Shared Jinja2 export template (autoescaped)
│   │       ├── minimalist.css       # Minimalist theme stylesheet
│   │       ├── developer.css        # Developer theme stylesheet
│   │       └── creative.css         # Creative / Editorial theme stylesheet
│   └── tests/
│       ├── test_api.py              # Health, generate, rate-limit, export, CORS tests
│       ├── test_exporter.py         # XSS, CSS injection, URL/image, CSS parity tests
│       └── test_parser.py           # File type, size cap, and extraction tests
└── frontend/
    ├── .env.example                 # VITE_API_URL template
    ├── index.html                   # App HTML shell & Google Fonts
    ├── package.json                 # React 18, Vite, Tailwind, lucide-react
    ├── postcss.config.js
    ├── tailwind.config.js           # THE ARCADE dark-first design tokens
    ├── vite.config.js               # Vite + @vitejs/plugin-react config
    └── src/
        ├── main.jsx                 # React entrypoint
        ├── index.css                # Tailwind directives & reduced-motion rules
        ├── App.jsx                  # Top-level routing state & localStorage persistence
        ├── api/
        │   └── client.js            # Fetch wrappers for /api/generate & /api/export
        ├── utils/
        │   ├── url.js               # Client URL, image, email, hex, font sanitizers
        │   └── readiness.js         # Readiness scoring, HTML snippet & MD report builders
        └── components/
            ├── ArcadeShell.jsx      # 240px sidebar shell + mobile top bar
            ├── OverviewPage.jsx     # Dashboard metrics, recent builds, recent analysis
            ├── CreatePortfolioPage.jsx  # Resume/summary import + 6-step profile editor
            ├── AnalysisResultsPage.jsx  # SVG readiness gauge & 2x2 diagnostic grid
            ├── PreviewWorkspacePage.jsx # Split-screen customizer + live preview + exports
            ├── HistoryPage.jsx      # Searchable build history & delete modal
            ├── SettingsPage.jsx     # Workspace identity, defaults, danger zone
            ├── CommaSeparatedInput.jsx  # Focus-aware comma-separated tag input
            └── templates/
                ├── MinimalistTemplate.jsx
                ├── DeveloperTemplate.jsx
                └── CreativeTemplate.jsx
```

---

## 2. Architecture & Data Flow

1. **Input & Extraction (`CreatePortfolioPage.jsx` -> `POST /api/generate`):**
   - Users upload a `.pdf`, `.docx`, or `.txt` resume (max `5 MB`) or submit a plain-text summary (`20`–`20,000` chars).
   - `parser.py` streams uploads in 1 MB chunks, enforces the 5 MB cap, and extracts text via `pypdf` / `python-docx` / UTF-8 decode.
   - `gemini_service.py` calls `gemini-2.5-flash` asynchronously via `client.aio.models.generate_content` with `response_schema=PortfolioData` and returns validated JSON.
2. **Readiness Diagnostics (`readiness.js` & `AnalysisResultsPage.jsx`):**
   - Runs client-side deterministic scoring (`0–100`) across four dimensions: **Technical Depth**, **Project Impact**, **Experience Clarity**, and **Link Coverage**, flagging missing fields, unquantified bullets, and missing project links.
3. **Live Preview & Editing (`PreviewWorkspacePage.jsx` & `templates/*.jsx`):**
   - Supports three templates mapped to backend styles:
     - `minimalist` (*Minimalist Dark*)
     - `creative` (*Editorial Grid*)
     - `developer` (*Developer Mono*)
   - Customizes `primary_color`, `font_family`, `dark_mode`, and `section_order`, with desktop/mobile/full-screen preview toggles.
   - Also supports client-side **Copy HTML** (`buildStandaloneHtml`) and **Download Analysis Report** (`.md` via `buildAnalysisMarkdown`).
4. **Static Site Export (`POST /api/export` -> `exporter.py`):**
   - Validates `ExportRequest` (`PortfolioData` + `ThemeConfig`) via Pydantic.
   - Decodes any raster `data:image/(png|jpeg|jpg|webp|gif);base64,...` project images into `assets/project-<n>.<ext>` inside the ZIP and rewrites `image_url` to `./assets/...`.
   - Renders `backend/app/templates/base.html` as `index.html` and bundles the selected `<template>.css` as `styles.css`.

---

## 3. Environment Variables

### Backend (`backend/.env`)
Copy `backend/.env.example`:
- `GEMINI_API_KEY`: Required Google Gemini API key.
- `CORS_ORIGINS`: Comma-separated allowed origins (default: `http://localhost:5173`).
- `RATE_LIMIT_PER_MINUTE`: Sliding-window max `POST /api/generate` requests per client IP per minute (default: `10`).

### Frontend (`frontend/.env`)
Copy `frontend/.env.example`:
- `VITE_API_URL`: Backend base URL without trailing slash (default: `http://localhost:8000`).
- `VITE_SUPABASE_URL`: Supabase project URL (`https://<ref>.supabase.co`).
- `VITE_SUPABASE_PUBLISHABLE_KEY`: Supabase publishable key (`sb_publishable_...`). If omitted, the frontend automatically runs in Guest (`localStorage`) mode.

### Supabase Database Migration
Schema and RLS policies live in [supabase/migrations/20261228000001_init_arcade_schema.sql](file:///C:/Users/jeevan/OneDrive/Desktop/ai-portfolio-builder/supabase/migrations/20261228000001_init_arcade_schema.sql), provisioning `workspace_settings`, `portfolios`, and `portfolio_drafts` with `auth.uid() = user_id` RLS policies for the `authenticated` role.

---

## 4. Local Development & Testing Commands

### Backend Setup & Run
```powershell
cd backend
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Backend Tests
All 23 unit/API tests mock Gemini and cover parsing, schema validation, export XSS/CSS/base64 hardening, rate limiting, and CORS headers:
```powershell
cd backend
.\venv\Scripts\python.exe -m unittest discover -s tests -t . -v
```

### Frontend Setup, Build & Preview
> Note on Windows PowerShell: if `npm.ps1` execution policy blocks `npm`, invoke `npm.cmd` and `npx.cmd`.
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
Production build verification:
```powershell
cd frontend
npm.cmd run build
```

---

## 5. Backend API Reference

### `GET /api/health`
Returns service readiness without exposing secrets:
```json
{
  "status": "ok",
  "ready": true,
  "gemini_configured": true
}
```

### `POST /api/generate`
- **Content-Type:** `multipart/form-data`
- **Fields:** either `resume` (`.pdf`, `.docx`, `.txt`, max 5 MB) or `summary` (`20`–`20,000` chars).
- **Rate Limit:** Per-IP sliding window (`RATE_LIMIT_PER_MINUTE`); returns `429` with `Retry-After: 60`.
- **Responses:**
  - `200 OK`: `PortfolioData` JSON.
  - `400`: Empty/unsupported file, insufficient extracted text (`< 20` chars), or summary `< 20` chars.
  - `413`: Upload `> 5 MB` or summary `> 20,000` chars.
  - `500` / `502`: Missing `GEMINI_API_KEY` or sanitized upstream Gemini failure (raw errors logged server-side only).

### `POST /api/export`
- **Content-Type:** `application/json` (`ExportRequest`: `{ portfolio: PortfolioData, theme: ThemeConfig }`)
- **Responses:**
  - `200 OK`: `application/zip` stream with `Content-Disposition: attachment; filename="<name>-portfolio.zip"` (exposed via CORS `expose_headers=["Content-Disposition"]`).
  - `400`: Invalid or oversized (`> 5 MB`) base64 project image payload.
  - `422`: Pydantic schema validation failure (invalid hex color, unsafe URL scheme, invalid email, etc.).

---

