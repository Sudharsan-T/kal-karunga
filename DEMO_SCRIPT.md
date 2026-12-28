# Kal Karunga — Under-3-Minute Demo Script (v5 Voice Alarm Dial)

## Pre-Demo Prep (60 sec before recording)
1. Open `https://kal-karunga.onrender.com/` (wait once if Render free-tier wakes from cold start) **or** run locally with `uvicorn app:app --reload` at `http://127.0.0.1:8000`.
2. Confirm top-right status pill reads **Sarvam live** (sage green dot) and the clock pill shows your local time. Turn system volume up.
3. Confirm the **24H Voice Reminder Ring** shows your browser's IANA timezone chip (e.g., `America/New_York` or `Asia/Kolkata`).
4. Start with an empty queue (or 1–2 tasks) so the **Done Streak** empty state and **Load 3 sample tasks** CTA read clearly.

---

## Shot List & Exact Script (~2 min 15 sec)

### Shot 1 — Ring-First Hero & Problem (0:00–0:25)
- **Show:** Full `1280×800` hero — left headline (*"Say it in Tanglish. Your clock talks back."*), **Done Streak**, **Nag Level** (`SYNCED TO SERVER`), right **24H Voice Reminder Ring** with live clock hand & center **SPEAK** mic button.
- **Say:** *"Most reminder apps force Indian speakers into formal English forms and silent notifications we ignore. Kal Karunga is a 24-hour voice alarm dial built on Sarvam Saaras, Mayura, and Bulbul — and everything runs in your browser's exact timezone."*

### Shot 2 — Language Rail + Voice Capture + Time Parse (0:25–0:55)
- **Click:** Tap the **தமிழ் (Tamil)** chip on the **Language Rail** — point out the composer dropdown syncing to **Tamil** automatically and persisting across reload.
- **Click:** Center **SPEAK** mic button on the dial, say *"naalaiku kaalaila amma ku call pannanum"*, tap **Stop** *(fallback if mic unavailable: tap **Tanglish → Tamil** quick-try chip)*.
- **Point at:** Filled **Task** box, time-hint pill (`I heard naalaiku kaalaila`), auto-picked **Due time** (`9:00 AM` local wall-clock, stored as canonical UTC `Z`).

### Shot 3 — Real Nag Levels + Mayura + Bulbul Live Audio (0:55–1:30)
- **Click:** Switch **Nag Level** from **Gentle** → **Firm** → **Full Nag** — point at the ring glow turning urgent sindoor and copy showing real `0.92×` / `1.0×` / `1.12×` Bulbul pace.
- **Click:** **Save & Play Nudge** (`Ctrl/Cmd + Enter`).
- **Wait for:** Bulbul WAV audio plays aloud and the task card renders `Full Nag` badge + `Sarvam · mayura:v1 + bulbul:v3 · ...ms` provenance chip + new pin on the 24H dial.

### Shot 4 — Snooze Invalidation + Done Streak (1:30–1:55)
- **Click:** **Snooze +10m** on the task card — point out old spoken reminder words clearing immediately (never replaying stale audio!).
- **Click:** **Nudge** — fresh Mayura + Bulbul speech plays with the new **`+10m`** due time.
- **Click:** **Done** — point at the **Done Streak** card igniting saffron with the real queue count & `% cleared`, and the pin turning sage on the 24H ring.

### Shot 5 — Sarvam Engine Proof (1:55–2:15)
- **Click:** Top nav **Engine** → **Verify Pipeline**.
- **Point at:** 3 model cards (`saaras:v4`, `mayura:v1`, `bulbul:v3`), sage verification box, latency pills, and sanitized **Recent call log** (zero secrets or raw audio).
- **Say:** *"Every metric, model call, and latency is verifiable live right here — thank you!"*

---

## Automated Recording Status
- A real silent browser UI walkthrough of the v5 interface is generated locally at `demo/kal-karunga-v5-demo.mp4` via Playwright `recordVideo` + `ffmpeg`.
- **What remains for a human recording:** Record with a real microphone & live `SARVAM_API_KEY` on Render so Saaras STT transcription and Bulbul audible voice playback are heard directly in the final submission video, then upload the MP4 to GitHub Releases.
