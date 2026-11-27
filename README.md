# CivicSignal

> **Gemini proposes. The citizen confirms. CivicSignal records.**  
> *Independent civic transparency prototype — not affiliated with BBMP/GBA.*

CivicSignal turns street photos and multilingual citizen notes (Kannada, Hindi, Tamil, English) into verified, EXIF-stripped, deduplicated civic records for Bengaluru.

---

## Architecture

1. **Privacy & Image Hygiene (`backend/app/gemini_service.py`):** Streaming 8 MB upload guard, Pillow MIME-verification, aspect-ratio resize for `> 2048 px` smartphone photos (`LANCZOS`), and re-encoding to strip all EXIF/GPS metadata before storage or inference.
2. **Two-Stage Gemini 4 Pipeline:**
   - **Stage 1 (`gemini-decision-1` via `v1beta` Decisions API):** Calibrated civic-issue gating (`is_civic_issue`, `category`, `severity`).
   - **Stage 2 (`gemini-4-hydrogen` via `GEMINI_MODEL` with `GEMINI_FALLBACK_MODELS`):** Structured multimodal triage (`GeminiOutput` across photo + text + optional `<= 5 MB` voice note), deterministic `DEPARTMENTS` routing, `apply_guards()` (`can_submit` only for `OK`/`CONFIRM` with confidence `>= 0.55`), and Before-vs-After resolution verification.
3. **Trust & Deduplication (`backend/app/storage.py`, `backend/app/main.py`):** 30-minute single-use atomic analysis sessions (with rollback on persistence failure), 100 m Haversine + 7-day same-category duplicate detection, Cloud Storage (`GCS_BUCKET_NAME`) for production images, and strict separation between **Live Verified Submissions** (`is_sample: false`, `ward: "Unassigned"`) and **Sample Bengaluru Demo Data** (`is_sample: true`, 18 seeded cases).
4. **Single-Container Production:** Multi-stage `Dockerfile` builds the React/Vite/Tailwind SPA (`frontend/`) and serves it directly from FastAPI (`backend/app/main.py`) on port `8080`.

---

## Local Development

### 1. Backend (FastAPI + Python 3.12)

```powershell
cd backend
$env:PYTHONUTF8 = "1"
C:\New folder\Projects\CivicSignal\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Run tests:

```powershell
cd backend
$env:PYTHONUTF8 = "1"
C:\New folder\Projects\CivicSignal\.venv\Scripts\python.exe -m pytest -q
```

### 2. Frontend (React + TypeScript + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Vite dev server runs on `http://localhost:5173` and targets `http://localhost:8000` (or `VITE_API_BASE_URL`).

---

## Deploy to Google Cloud Run (1 Command)

See [DEPLOY.md](DEPLOY.md) for prerequisites and local Docker verification.

```bash
gcloud run deploy civicsignal \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars "GEMINI_API_KEY=<YOUR_KEY>,GEMINI_MODEL=gemini-4-hydrogen,GEMINI_FALLBACK_MODELS=gemini-3.5-flash-lite,gemini-4-neon,gemini-4-argon,STORAGE_BACKEND=firestore,GCP_PROJECT_ID=<YOUR_PROJECT_ID>,GCS_BUCKET_NAME=<YOUR_BUCKET>,DEMO_TOKEN=<16_PLUS_CHAR_TOKEN>"
```
