# Kal Karunga

**Say it in Tanglish. Hear it in your language.**

1. **Demo video (Checkpoint 2 live Sarvam AI recording):** https://github.com/Sudharsan-T/kal-karunga/releases/tag/checkpoint-2 *(direct [15s clip](https://github.com/Sudharsan-T/kal-karunga/releases/download/checkpoint-2/kal-karunga-checkpoint2-15s.mp4) · [original cut](https://github.com/Sudharsan-T/kal-karunga/releases/download/checkpoint-2/kal-karunga-checkpoint2.mp4) · v5 Voice Alarm Dial script in [DEMO_SCRIPT.md](DEMO_SCRIPT.md))*
2. **Live app (Render, Sarvam AI live):** https://kal-karunga.onrender.com/ *(verified live on `d4a74d3`, 28 Dec 2026 — see [JUDGE.md](JUDGE.md))*
3. **Zero-key static backup (earlier standalone UI, GitHub Pages):** https://sudharsan-t.github.io/kal-karunga/

> **Warm-up note:** The live app runs on Render's free tier and sleeps when idle, so the first request takes **~30–60 seconds** to wake up. Wait for the page to finish loading and check that the top-right status pill reads **Sarvam live**.

Students and busy households in India think in code-mixed Tanglish and Hinglish (*"naalaiku kaalaila amma ku call pannanum"*, *"kal shaam 6 baje gym jana hai"*), not English reminder forms. Kal Karunga turns one short voice note into a scheduled **24-hour voice alarm dial** (timezone-consistent via IANA → UTC `Z` storage) with **10 translated Indian languages + Tanglish & Hinglish**, real backend **Nag Levels** (`Gentle` / `Firm` / `Full Nag`), snooze cache invalidation, and a real-data **Done Streak** card.

---

## Try It in 3 Steps (< 30 seconds)

1. Tap **Speak Task** (or tap **Demo 15s** / any **Quick try** phrase) and say a task with a time word (`kal shaam`, `naalaiku kaalaila`, `kal dopahar 2 baje`, `in 15 seconds`, `5 min mein`).
2. Review the auto-filled due time and pick a reminder language (**Hinglish, Tanglish, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, or Odia**).
3. Tap **Save & Play Nudge** — Mayura rewrites the reminder, Bulbul speaks it aloud, and the card logs exact provider + model + latency. Keep the page open to hear due reminders fire automatically.

*No tasks yet? Click **Load 3 sample tasks** to test inline language switching, **Nudge**, **Snooze +10m**, **Done / Reopen**, **Delete**, and filters immediately.*

---

## Before vs After

| | Standard English reminder app | Kal Karunga + Sarvam AI |
| :--- | :--- | :--- |
| **Input** | Type formal English title + tap date/time pickers | Speak 1 Tanglish/Hinglish sentence (or tap Quick try) |
| **Time parsing** | Manual calendar/clock UI | Auto-detects `kal`, `naalaiku`, `kaalaila`, `maalaila`, `iravula`, `dopahar`, `madhyanam`, `in 15 seconds`, `5 min mein`, `5 nimishathula`, Devanagari/Tamil digits, negated `kal nahi` |
| **Reminder** | Silent English notification (easy to ignore) | Colloquial rewrite (Mayura) + spoken audio (Bulbul) in 12 languages |
| **No-key fallback** | Broken / blank error | Labelled browser-voice fallback (`speechSynthesis`) persisted honestly |

---

## Screenshots

| Desktop workspace (warm paper) | Live Sarvam AI Engine Status (`Verify Pipeline` 3/3 OK) | Mobile (`360px`) |
| :---: | :---: | :---: |
| ![Desktop workspace](docs/screenshots/desktop.png) | ![Sarvam engine proof](docs/screenshots/engine-proof.png) | ![Mobile 360px view](docs/screenshots/mobile-360.png) |

---

## Architecture

```mermaid
flowchart LR
    U["User (Mic / Quick Try)"] -->|audio or text| FE["Warm-Paper UI (static/)"]
    FE -->|POST /api/transcribe| API["FastAPI (app.py)"]
    API -->|saaras:v4, codemix| STT["Sarvam Saaras STT"]
    STT -->|transcript + lang| API
    API -->|parse_time_words| TW["Time Parser (time_words.py)"]
    FE -->|POST /api/tasks/:id/nudge| API
    API -->|mayura:v1, modern-colloquial| MT["Sarvam Mayura Translate"]
    API -->|bulbul:v3, speaker:shubh| TTS["Sarvam Bulbul TTS"]
    API -->|WAV + X-Nudge-* headers| FE
    API -->|atomic JSON| DB[("data/tasks.json")]
    API -->|sanitized metrics + ring buffer| TEL["/api/health & /api/sarvam/status"]
    API -.->|no key / Mayura fallback| FB["Honest Browser Fallback"]
```

---

## Sarvam AI Proof & Exact API Calls

| Stage | Endpoint | Model & Mode | Proven live (28 Dec 2026) |
| :--- | :--- | :--- | :--- |
| **STT** | `POST https://api.sarvam.ai/speech-to-text` | `model=saaras:v4`, `mode=codemix` | HTTP **200**, **369 ms** (57-char transcript) |
| **Translate** | `POST https://api.sarvam.ai/translate` | `model=mayura:v1`, `mode=modern-colloquial` | HTTP **200**, **1603 ms** (Tamil `ta-IN`) |
| **TTS** | `POST https://api.sarvam.ai/text-to-speech` | `model=bulbul:v3`, `speaker=shubh`, `wav` | HTTP **200**, **1554 ms** (143,046 B WAV) |

> Odia uses Sarvam language code `od-IN`. All telemetry endpoints strip API keys and raw audio.

### How judges can verify Sarvam live

```bash
# 1. Health check (models + uptime + configured boolean, zero secrets)
curl -s http://127.0.0.1:8000/api/health | jq .

# 2. Telemetry & recent call log
curl -s http://127.0.0.1:8000/api/sarvam/status | jq .

# 3. End-to-end 3-stage live probe (Mayura -> Bulbul -> Saaras round-trip, 10s cooldown)
curl -s -X POST http://127.0.0.1:8000/api/sarvam/verify | jq .
```

Or click **Verify Pipeline** in the **Sarvam AI Engine Status** panel in the UI. When `SARVAM_API_KEY` is absent, the app never fakes Sarvam results — it returns `mode: "browser-fallback"`, displays the amber fallback banner, and speaks with browser `speechSynthesis`.

---

## Honest Limits

- **Demo video vintage:** The linked GitHub Release (`checkpoint-2`) shows the earlier Checkpoint 2 live Sarvam flow (mic → Saaras → Mayura/Bulbul); a fresh audible v5 Voice Alarm Dial recording following [DEMO_SCRIPT.md](DEMO_SCRIPT.md) has not yet been uploaded.
- **Render free tier:** Cold starts take ~30–60 seconds after idle, and `data/tasks.json` is ephemeral (resets on container restart or redeploy).
- **No user auth / shared queue:** This public demo shares a single `data/tasks.json` store (protected by per-IP rate limits and `MAX_TASKS=200`). Multi-user production use would need auth and a persistent database.
- **Browser-tab scheduling:** Due-time auto-play fires only while the tab stays open; there are no OS push notifications or background service worker yet.
- **Static backup (`docs/`):** The GitHub Pages link serves the earlier standalone zero-backend UI (`speechSynthesis` fallback only), not the full FastAPI + Sarvam AI Voice Alarm Dial.
- **Mocked CI & unpinned deps:** `test_app.py` mocks Sarvam HTTP calls in CI to avoid burning credits (live Sarvam probe results are recorded in [JUDGE.md](JUDGE.md)); `requirements.txt` is unpinned for Python 3.12/3.14 compatibility and does not yet run `pip-audit` in CI.
- **No fabricated metrics:** Done Streak counts only real saved tasks in the queue — no claimed user counts, retention stats, or accuracy percentages.

---

## Run Locally & Test

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Add SARVAM_API_KEY inside .env (optional — fallback mode works without a key)
uvicorn app:app --reload
```

Open **http://127.0.0.1:8000**.

```bash
# 27 time-word parser & timezone checks (English, Hinglish, Tanglish, scripts, relative durations, negation, NY/UTC)
python3 test_time_words.py

# 16 API, Sarvam, security, timezone, snooze-invalidation & nag check groups
python3 test_app.py

# Full Playwright E2E check (desktop 1280px + mobile 360px/375px + non-IST/UTC)
node tests/e2e_playwright.mjs
```

### Keyboard shortcuts
- `/` — focus task input
- `Ctrl/Cmd + Enter` — save & play nudge
- `Esc` — stop recording or playback

### Project layout
- `app.py` — FastAPI backend, Sarvam STT/Translate/TTS, telemetry ring buffer, atomic persistence.
- `time_words.py` — Rule-based English / Hinglish / Tanglish / script / relative-duration parser.
- `static/` — Warm-paper editorial web app (`index.html`, `styles.css`, `app.js`).
- `docs/` — Static zero-key backup demo for GitHub Pages + captured screenshots.
- `tests/e2e_playwright.mjs` — Headless Chromium golden-path & mobile overflow verification.
- `JUDGE.md`, `SUBMISSION.md`, `DEMO_SCRIPT.md` — Audit scorecard, submission copy, and <3-min demo script.
