# CivicSignal — 3-Minute Demo Guide & Backup Plan

> **Core Principle:** *"Gemini proposes. The citizen confirms. CivicSignal records."*  
> Independent civic transparency prototype — not affiliated with BBMP/GBA.

---

## Pre-Demo Checklist (2 Minutes Before Presenting)

1. Start Backend (`backend/`):
   ```powershell
   $env:PYTHONUTF8 = "1"
   C:\New folder\Projects\CivicSignal\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
   ```
2. Start Frontend (`frontend/`):
   ```powershell
   npm run dev
   ```
3. Verify `http://localhost:8000/health` returns `{"status":"ok",...}` and `http://localhost:5173` loads cleanly.
4. Keep `DEMO_TOKEN` copied in clipboard for the Officer Triage simulation step.

---

## Exact 3-Minute Demo Script

- **`0:00–0:20` — Problem & Core Principle:**  
  Introduce CivicSignal as an independent Bengaluru civic transparency prototype: *"Gemini proposes. The citizen confirms. CivicSignal records."* Point out the top non-affiliation banner and the clean 2-pane reporting workspace where location starts unselected by design.
- **`0:20–0:50` — Photo Upload & Kannada Note:**  
  Click **Road Pothole** in **Sample Field Cases** (or upload `demo_photos/pothole.jpg`), and show the pre-filled / typed Kannada description (`ರಸ್ತೆಯಲ್ಲಿ ದೊಡ್ಡ ಗುಂಡಿ ಇದೆ, ವಾಹನಗಳಿಗೆ ತೊಂದರೆಯಾಗುತ್ತಿದೆ`) or record a quick voice note via **Record Voice Note**.
- **`0:50–1:20` — Gemini Multimodal Analysis & Deterministic Routing:**  
  Click **Run Gemini Triage**. Walk through the **Live AI Triage & Telemetry Console**: category (`POTHOLE`), severity (`HIGH`), English summary, confidence meter, detected language (`kn`), and deterministic Python **Suggested Department** (`BBMP Road Infrastructure`). Expand **Under the Hood: Gemini Pipeline Trace** to show EXIF GPS stripping, Stage 1 status, Stage 2 model, and latency.
- **`1:20–1:45` — Location Confirmation & 100m/7-Day Duplicate Check:**  
  Point out the explicit location source (`MAP_PIN`, `GPS`, or `SAMPLE_PRESET`), coordinates, and the **100m / 7-day duplicate warning** if a nearby real report exists (recorded separately, never auto-merged). Check *"I confirm this civic issue and location are accurate"*.
- **`1:45–2:15` — Ticket Creation & Ticket Details:**  
  Click **Confirm & Publish Report** to receive a `CS-2026-XXXXXX` receipt (`ward: Unassigned`, `is_sample: false`). Click **View in Public Feed**, then open **Details** on the ticket to inspect the full recorded metadata.
- **`2:15–2:40` — Public Map & Accountability Dashboard:**  
  Switch to **Map** view on the Public Feed to show color-coded severity pins and `SAMPLE DATA — DEMONSTRATION ONLY` vs. `Citizen Submission` popups. Open **Accountability** to show strict separation between **Citizen Submissions** and **Bengaluru Sample Dataset (18 Records)**.
- **`2:40–3:00` — Architecture, Officer Simulation & Honest Limitations:**  
  Open **Architecture** in the navbar to show the 4-stage pipeline and live `/health` config. Switch to **Officer Triage (Prototype Officer Simulation)**, enter `X-Demo-Token`, and click **Load Field Verification Photo** to run Before-vs-After Gemini-assisted resolution verification. Close by noting CivicSignal is an independent transparency prototype with no BBMP/GBA government integration.

---

## Backup Demo Plan

1. **Known-Good Bundled Sample Assets:**
   - Use `frontend/public/samples/pothole-before.jpg` (or `Road Pothole` button) with Kannada note: `ರಸ್ತೆಯಲ್ಲಿ ದೊಡ್ಡ ಗುಂಡಿ ಇದೆ, ವಾಹನಗಳಿಗೆ ತೊಂದರೆಯಾಗುತ್ತಿದೆ`.
   - Use `Non-Civic Filter` (`frontend/public/samples/non-civic-desk.jpg`) to demonstrate Stage 1 non-civic rejection.
   - Use `Load Field Verification Photo` (`frontend/public/samples/pothole-after-fixed.jpg`) in **Officer Triage** for Before-vs-After verification.
2. **If Live Gemini Quota or Network Stalls:**
   - **Never fake a live Gemini call.** State honestly that the live Gemini API is rate-limited/unreachable, and walk through the **Public Feed & Map**, **Accountability Dashboard** (18 pre-seeded Bengaluru records), **Architecture** modal, and **pytest** offline test suite (`19 passed`) which verifies all guards, EXIF stripping, fallback chain, and duplicate detection.
3. **If Map Tiles Fail to Load (Offline Venue Wi-Fi):**
   - OpenStreetMap tiles require internet; all form inputs, coordinate selection (`Use Current GPS` / `Sample Field Cases`), and backend API calls continue to function normally without tiles.
4. **If Backend Process Stops:**
   - Restart `uvicorn app.main:app --port 8000`; `backend/data/store.json` persists all submitted citizen tickets across restarts.
