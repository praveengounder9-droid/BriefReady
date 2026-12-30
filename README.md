# BriefReady — AI-Powered Project Requirement Analysis & Brief Generation

BriefReady transforms informal, incomplete, or ambiguous project requests (from chats, emails, or meeting notes) into structured, evidence-backed project briefs without inventing missing details.

## Core Capabilities

- **Atomic Claim Extraction**: Splits pasted requests into standalone requirements, each linked to an exact supporting quotation from the original input.
- **FIO Method Classification**: Separates explicit **Facts** from unconfirmed **Inferences** and subjective **Opinions** (`modern`, `simple`, `quickly`, `ASAP`).
- **Evidence-Verified Statuses**: Labels requirements as `CONFIRMED`, `UNCLEAR`, or `MISSING` with deterministic backend verification so ungrounded inferences are never presented as confirmed facts.
- **Knowns vs. Unknowns Matrix**: Audits 13 project dimensions (objective, deliverables, pages/screens, features, target users, design, content/assets, tech/platform, integrations, deadlines, responsibilities, budget, acceptance criteria).
- **Assumption Mapping**: Scores underlying assumptions by Impact and Uncertainty (`High` / `Medium` / `Low`) to prioritise client clarification.
- **Prioritised Client Questionnaire**: Generates project-specific questions with editable answer fields.
- **Clarification-Driven Brief Regeneration**: Re-analyses client answers and promotes items to `CONFIRMED` only when an answer genuinely resolves the uncertainty; leaves unresolved items as `"To be confirmed"`.
- **Editable Deliverables Checklist & 10-Section Project Brief**: Full inline editing, adding/removing deliverables, and one-click Copy / Copy All with graceful clipboard permission handling.

---

## Architecture & Tech Stack

- **Frontend**: React 18, Vite, JavaScript, Tailwind CSS (`frontend/`)
- **Backend**: Python, FastAPI, Pydantic v2 (`backend/`)
- **AI Engine**: Google Gemini API via the official `google-genai` Python SDK (`gemini-3.5-flash-lite` configured via `GEMINI_MODEL`)

### Gemini API Integration & Security

- All Gemini calls execute exclusively on the FastAPI backend (`backend/app/gemini_service.py`).
- `GEMINI_API_KEY` and `GEMINI_MODEL` are loaded from environment variables (never hardcoded or exposed to frontend JavaScript).
- Structured JSON responses are validated against Pydantic schemas (`backend/app/schemas.py`) and verified against the original input (`backend/app/validator.py`).
- Missing API keys, rate limits, network issues, and invalid AI responses return structured error responses instead of fake placeholder data.

---

## Local Setup & Running

### 1. Configure Environment Variables

Copy `.env.example` to `backend/.env` (or export environment variables):

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
MAX_INPUT_LENGTH=15000
```

> Never commit `.env` files or API keys to GitHub. `.env` is excluded via `.gitignore`.

### 2. Run the Backend (FastAPI)

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Verify health: `GET http://localhost:8000/api/health`

### 3. Run the Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://127.0.0.1:8000`.

---

## API Endpoints

- `GET /api/health` — Returns backend health, model name, and whether `GEMINI_API_KEY` is configured (never returns secret values).
- `POST /api/analyse` — Accepts `{ "project_request": "..." }` and returns atomic claims, FIO classifications, Confirmed/Unclear/Missing lists, Knowns vs. Unknowns matrix, Assumption Mapping, Client Questionnaire, Deliverables Checklist, and initial Project Brief.
- `POST /api/generate-brief` — Accepts `{ "original_request", "previous_analysis", "client_answers" }`, evaluates whether answers resolve uncertainties, and returns the updated analysis and regenerated 10-section Project Brief.

---

## Running Tests

```bash
cd backend
pytest tests/test_api.py -v
```

---

## Deployment Guide

### Option A: Single-Service Deployment (Docker / Render / Railway)

The included `Dockerfile` builds the React frontend (`frontend/dist`) and serves both the static SPA and `/api/*` endpoints from FastAPI on port `8000` (or `$PORT`).

1. Push the repository to GitHub (confirm `.env` is NOT tracked).
2. Create a Web Service on **Render** or **Railway** using the `Dockerfile`.
3. Set environment variables on the host:
   - `GEMINI_API_KEY` = your Gemini API key
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite`
   - `CORS_ORIGINS` = your deployed frontend URL (if served separately)
4. Open the public URL directly—no local setup required for judges.

### Option B: Split Frontend (Vercel) + Backend (Render)

1. Deploy `backend/` to Render (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`) with `GEMINI_API_KEY`, `GEMINI_MODEL`, and `CORS_ORIGINS=https://your-vercel-app.vercel.app`.
2. Deploy `frontend/` to Vercel (`npm run build`, output directory `dist`) with `VITE_API_BASE_URL=https://your-render-backend.onrender.com`.
