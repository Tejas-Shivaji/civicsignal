# Deploying CivicSignal to Google Cloud Run

CivicSignal packages the React/Vite frontend and FastAPI backend into a single container (`Dockerfile`) listening on `PORT=8080`.

## Prerequisites

1. **Google Cloud CLI (`gcloud`)** authenticated against your target project:
   ```bash
   gcloud auth login
   gcloud config set project <YOUR_PROJECT_ID>
   ```
2. **Enable required APIs:**
   ```bash
   gcloud services enable run.googleapis.com cloudbuild.googleapis.com firestore.googleapis.com
   ```
3. **Firestore Database:** Ensure a Native-mode Firestore database exists in your project/region if using `STORAGE_BACKEND=firestore` (or use `STORAGE_BACKEND=local` for ephemeral local demos).
4. **Environment Variables:**
   - `GEMINI_API_KEY`: Gemini API key
   - `GEMINI_MODEL`: `gemini-4-hydrogen`
   - `GEMINI_FALLBACK_MODELS`: `gemini-3.5-flash-lite,gemini-4-neon,gemini-4-argon`
   - `STORAGE_BACKEND`: `firestore` (or `local`)
   - `GCP_PROJECT_ID`: Your GCP project ID (also set `GOOGLE_CLOUD_PROJECT` if using default ADC project resolution)
   - `GCS_BUCKET_NAME`: Cloud Storage bucket name
   - `DEMO_TOKEN`: Officer Triage token (minimum 16 characters)
   - `ALLOWED_ORIGINS` *(optional)*: Comma-separated origins if serving an external frontend

## Local Container Smoke Test

```bash
docker build -t civicsignal .
docker run --rm -p 8080:8080 \
  -e GEMINI_API_KEY="<YOUR_KEY>" \
  -e GEMINI_MODEL="gemini-4-hydrogen" \
  -e GEMINI_FALLBACK_MODELS="gemini-3.5-flash-lite,gemini-4-neon,gemini-4-argon" \
  -e STORAGE_BACKEND="local" \
  -e DEMO_TOKEN="local-demo-token-123456" \
  civicsignal
```

Verify `http://localhost:8080/health` returns `{"status":"ok",...}` and `http://localhost:8080/` loads the CivicSignal SPA.

## One-Command Cloud Run Deploy

```bash
gcloud run deploy civicsignal \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars "GEMINI_API_KEY=<YOUR_KEY>,GEMINI_MODEL=gemini-4-hydrogen,GEMINI_FALLBACK_MODELS=gemini-3.5-flash-lite,gemini-4-neon,gemini-4-argon,STORAGE_BACKEND=firestore,GCP_PROJECT_ID=<YOUR_PROJECT_ID>,GCS_BUCKET_NAME=<YOUR_BUCKET>,DEMO_TOKEN=<16_PLUS_CHAR_TOKEN>"
```

After deployment completes, verify the service URL:

```bash
curl https://<SERVICE_URL>/health
```

## Storage Consistency Notes

- **Local (`STORAGE_BACKEND=local`):** Uses a process-wide threading lock (`LocalStorage`) around `store.json` and `uploads/`. If `store.json` persistence fails, newly written image files are unlinked and analysis sessions are rolled back.
- **Cloud (`STORAGE_BACKEND=firestore`):** Analysis session consumption uses `@firestore.transactional` to prevent concurrent double-submission. Because Firestore and Google Cloud Storage do not share a cross-service distributed transaction, `FirestoreStorage.create_ticket` uploads to GCS first and runs best-effort GCS blob deletion if the Firestore write fails; session consumption is rolled back via `release_session` on failure. Keep the GCS bucket private by default.
