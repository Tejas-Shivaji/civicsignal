# CivicSignal

> **Gemini proposes. The citizen confirms. CivicSignal records.**  
> *Independent civic transparency prototype — not affiliated with BBMP/GBA.*

CivicSignal turns street photos and multilingual citizen notes (Kannada, Hindi, Tamil, English) into verified, EXIF-stripped, deduplicated civic records for Bengaluru.

---

## Architecture

1. **Privacy & Image Hygiene (`backend/app/gemini_service.py`):** Streaming 8 MB upload guard, Pillow MIME-verification, aspect-ratio resize for `> 2048 px` smartphone photos (`LANCZOS`), and re-encoding to strip all EXIF/GPS metadata before storage or inference.
2. **Two-Stage Gemini Pipeline:**
   - **Stage 1 (`GEMINI_DECISION_MODEL`, optional / skipped unless configured):** Calibrated civic-issue gating when enabled, falling back cleanly if unavailable or skipped.
   - **Stage 2 (`GEMINI_MODEL` with `GEMINI_FALLBACK_MODELS`):** Structured multimodal triage (`GeminiOutput` across photo + text + optional `<= 5 MB` voice note), deterministic Python `DEPARTMENTS` suggestion mapping, `apply_guards()` (`can_submit` only for `OK`/`CONFIRM` with confidence `>= 0.55`), and Before-vs-After resolution verification.
3. **Trust, Mapping & Quota Guards (`backend/app/storage.py`, `backend/app/main.py`):** 30-minute single-use atomic analysis sessions (with rollback on persistence failure), 100 m Haversine + 7-day same-category duplicate detection, Leaflet + OpenStreetMap interactive maps, per-IP (`RATE_LIMIT_PER_HOUR`, default `60`) + UTC daily Gemini quota (`DAILY_GEMINI_CAP`, default `300`) caps, Cloud Storage (`GCS_BUCKET_NAME`) for production images, and strict separation between **Citizen Submissions** (`is_sample: false`, `ward: "Unassigned"`) and **Sample Bengaluru Demo Data** (`is_sample: true`, 18 seeded cases).
4. **Single-Container Production:** Multi-stage `Dockerfile` builds the React/Vite/Tailwind SPA (`frontend/`) and serves it directly from FastAPI (`backend/app/main.py`) on port `8080`.

---

## Local Development

### 1. Backend (FastAPI + Python 3.12)

```powershell
cd backend
$env:PYTHONUTF8 = "1"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Run tests:

```powershell
cd backend
$env:PYTHONUTF8 = "1"
.\.venv\Scripts\python.exe -m pytest -v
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

Create a gitignored `env.yaml` (see [DEPLOY.md](DEPLOY.md) for required keys and Production Firestore + GCS setup):

```bash
gcloud run deploy civicsignal \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 8080 \
  --min-instances 1 \
  --max-instances 1 \
  --env-vars-file env.yaml
```
