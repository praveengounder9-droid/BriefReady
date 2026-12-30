# BriefReady

**AI-Powered Project Requirement Clarification & Brief Generation**

BriefReady transforms informal, incomplete, or ambiguous project requests (from chats, emails, or meeting notes) into structured, evidence-backed project briefs without inventing missing details.

---

## 1. Project Overview

Freelancers, independent developers, and small teams frequently receive short or vague requests that leave out deliverables, features, pages, content ownership, deadlines, and acceptance criteria. BriefReady analyses one pasted project request at a time, separates confirmed facts from subjective wording and missing decisions, generates prioritised client clarification questions, and produces an editable deliverables checklist and 10-section project brief.

## 2. Problem Statement

Informal project requests (such as *"Build a modern website quickly"*) leave key decisions unanswered. Guessing missing requirements creates misaligned expectations, repeated back-and-forth, scope creep, rework, and unclear completion criteria between clients and builders.

## 3. Proposed Solution

BriefReady combines LLM reasoning (Google Gemini) with deterministic backend verification:
- Decomposes requests into standalone **atomic claims** linked to verbatim quotations.
- Applies the **FIO Method** (**Facts**, **Inferences**, **Opinions**) so interpretations and subjective adjectives are never treated as confirmed scope.
- Audits 13 dimensions via a **Knowns vs. Unknowns Matrix** and prioritises risks using **Assumption Mapping**.
- Generates a prioritised **Client Questionnaire** and **Deliverables Checklist**, then regenerates the **Project Brief** once client answers genuinely resolve uncertainties—leaving unanswered details explicitly marked `"To be confirmed"`.

## 4. Main Features

- **Original Request Reference & Atomic Claim Extraction** with verbatim quote verification.
- **Confirmed / Unclear / Missing Classification** with clear visual indicators.
- **13-Dimension Knowns vs. Unknowns Matrix** and **Assumption Mapping** (Impact × Uncertainty).
- **Prioritised Client Questionnaire** with editable questions and answer fields.
- **Editable Deliverables Checklist** split into *Confirmed Deliverables* and *Pending Deliverables / To Be Confirmed* (check, edit, add, remove).
- **10-Section Editable Project Brief** with inline **Edit / Save Changes**, **Copy**, and **Copy All** actions.
- **Clarification-Driven Re-evaluation** that rejects unrelated/non-committal answers instead of falsely confirming requirements.

## 5. Technologies Used

- **Frontend**: React 18, Vite, JavaScript, Tailwind CSS, Lucide Icons (`frontend/`)
- **Backend**: Python 3.11+, FastAPI, Uvicorn, Pydantic v2, pydantic-settings, python-dotenv (`backend/`)
- **AI Engine**: Google Gemini API via the official `google-genai` Python SDK (`gemini-3.5-flash-lite` configured via `GEMINI_MODEL`)
- **Testing**: `pytest`, `httpx`

## 6. Project Folder Structure

```text
.
├── .env.example              # Environment variable template (placeholders only)
├── .gitignore                # Excludes .env, secrets, caches, node_modules, build artifacts
├── Dockerfile                # Optional single-container build (React + FastAPI)
├── README.md                 # Project documentation and setup guide
├── backend/
│   ├── requirements.txt      # Python backend dependencies
│   ├── app/
│   │   ├── __init__.py
│   │   ├── config.py         # Environment settings loader
│   │   ├── gemini_service.py # Google GenAI SDK integration & error handling
│   │   ├── main.py           # FastAPI endpoints & CORS configuration
│   │   ├── prompts.py        # System & user prompts for analysis and brief updates
│   │   ├── schemas.py        # Pydantic request/response schemas
│   │   └── validator.py      # Verbatim quote & evidence verification rules
│   └── tests/
│       └── test_api.py       # Backend unit and endpoint validation tests
└── frontend/
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js        # Dev proxy (/api -> http://127.0.0.1:8000)
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── api/client.js
        ├── utils/clipboard.js
        └── components/
            ├── CopyButton.jsx
            ├── DeliverablesSection.jsx
            ├── InfoModal.jsx
            ├── MatrixAndAssumptions.jsx
            ├── Navbar.jsx
            ├── OverviewAndOriginal.jsx
            ├── ProjectBriefSection.jsx
            ├── QuestionnaireSection.jsx
            ├── RequestInput.jsx
            └── RequirementSections.jsx
```

## 7. Installation Instructions

### Prerequisites
- Python 3.11+
- Node.js 20+ and npm
- A Google Gemini API key

### Install Dependencies

```bash
# Backend dependencies
cd backend
pip install -r requirements.txt

# Frontend dependencies
cd ../frontend
npm install
```

## 8. How to Configure the Gemini API Key Securely

1. Copy `.env.example` to `backend/.env` (never commit `.env` to GitHub):
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
   MAX_INPUT_LENGTH=15000
   ```
2. Replace `your_gemini_api_key_here` with your own Gemini API key.
3. All Gemini API calls run exclusively through the FastAPI backend; the key is never exposed to frontend JavaScript.

## 9. How to Run the Application

Open two terminals from the project root:

**Terminal 1 — Start FastAPI Backend:**
```bash
cd backend
uvicorn app.main:app --reload --port 8000
```
Verify backend health at `http://localhost:8000/api/health`.

**Terminal 2 — Start React + Vite Frontend:**
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

## 10. Example Workflow for Testing

1. Open `http://localhost:5173` and paste a vague request such as:
   > `Build a modern website quickly.`
2. Click **Analyse Project Request**.
3. Inspect the results:
   - **Confirmed Decisions**: `"A website must be built"` (quoted from the request).
   - **Unclear Information**: `"modern"` and `"quickly"` flagged as `OPINION`.
   - **Missing Decisions**: Pages, features, target users, content ownership, deadline, acceptance criteria.
   - **Knowns vs. Unknowns Matrix**, **Assumption Mapping**, **Deliverables Checklist**, and initial **Project Brief** (with unresolved items marked `"To be confirmed"`).
4. In the **Prioritised Client Questionnaire**, enter an answer such as `"The launch deadline is 15 April 2027."` and click **Generate Updated Brief**.
5. Verify that the answered item promotes to **Confirmed** and updates Section 8 (*Timeline and Milestones*) of the brief, while unanswered sections remain `"To be confirmed"`.
6. Use **Edit**, **Save Changes**, **Copy**, and **Copy All** to refine and export results.

You can also run automated backend tests:
```bash
cd backend
pytest tests/test_api.py -v
```

## 11. Important Limitations

- Accepts pasted text only (no direct email, WhatsApp, or project-management integrations).
- AI classifications depend on the clarity of the input and require human review before client sign-off.
- Submitted project requests are sent to the Google Gemini API; avoid pasting passwords, financial card details, or confidential personal data.
- Does not generate legal contracts, cost estimates, or automated project schedules.
- Requires a valid `GEMINI_API_KEY` and active internet access for AI analysis.

## 12. Deploying on Render (Single Docker Web Service)

BriefReady includes a multi-stage [Dockerfile](Dockerfile) that builds the React frontend (`frontend/dist`) and serves both the static SPA and `/api/*` endpoints from FastAPI on `$PORT`.

### Option A: Render Dashboard (Manual Web Service)

1. Push the repository to GitHub (verify `backend/.env` is **not** in the repository).
2. In Render, click **New +** → **Web Service** and connect your GitHub repository (`praveengounder9-droid/BriefReady`).
3. Configure the service with these exact settings:
   - **Name**: `briefready`
   - **Language / Runtime**: `Docker`
   - **Branch**: `main`
   - **Root Directory**: *(leave blank)*
   - **Dockerfile Path**: `./Dockerfile`
   - **Health Check Path**: `/api/health`
4. Add **Environment Variables** in Render:
   - `GEMINI_API_KEY` = *(your Google Gemini API key)*
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite`
   - `MAX_INPUT_LENGTH` = `15000`
   - `CORS_ORIGINS` = `https://<your-render-service>.onrender.com`
5. Click **Create Web Service** and wait for the Docker build and health check to pass.

### Option B: Render Blueprint (`render.yaml`)

1. In Render, click **New +** → **Blueprint** and select your repository.
2. Render reads `render.yaml` automatically and prompts you for `GEMINI_API_KEY`.
3. Confirm and deploy.

### Post-Deployment Verification

1. Open `https://<your-render-service>.onrender.com/api/health` and confirm `"status": "ok"` and `"gemini_configured": true`.
2. Open `https://<your-render-service>.onrender.com` in an incognito browser window and test the full workflow: paste a request → **Analyse Project Request** → answer a question → **Generate Updated Brief** → **Edit / Save Changes** → **Copy / Copy All**.

*(Note: On Render's Free plan, services sleep after 15 minutes of inactivity and may take ~30–50 seconds to wake on the first request.)*
