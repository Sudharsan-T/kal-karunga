# Kal Karunga — Submission Draft (Sarvam Year End)

- **Title:** Kal Karunga
- **One-line tagline:** Speak a task in Tanglish or Hinglish into a 24-hour voice alarm dial; hear reminders spoken back in 10 Indian languages plus Tanglish & Hinglish via Sarvam AI.
- **Live app (Render, Sarvam AI live — `d4a74d3` deployed `dep-dcp0v0t6e07s73ccre0g`, verified live 28 Dec 2026):** https://kal-karunga.onrender.com/ *(note: free-tier cold start takes ~30–60s on first hit; manual deploy used after pushing code to `main`)*
- **GitHub repo:** https://github.com/Sudharsan-T/kal-karunga
- **Zero-key static backup (earlier standalone UI, GitHub Pages):** https://sudharsan-t.github.io/kal-karunga/
- **Demo video:** See `DEMO_SCRIPT.md` and local silent v5 walkthrough `demo/kal-karunga-v5-demo.mp4` *(record live mic/Bulbul voiceover using the exact 2-min script before uploading to GitHub Releases; Checkpoint 2 live Sarvam video remains at https://github.com/Sudharsan-T/kal-karunga/releases/tag/checkpoint-2)*.

---

## Problem
Students and busy households across India think and speak in code-mixed Tanglish or Hinglish (*"naalaiku kaalaila amma ku call pannanum"*, *"kal shaam 6 baje gym jana hai"*), not formal English forms. Existing reminder apps force manual date/time pickers and send silent English notifications that are easy to swipe away and postpone to tomorrow.

## Solution & Differentiated UX
Kal Karunga is a **24-hour Voice Alarm Dial** designed specifically for code-mixed Indian speakers:
- **Live 24H Voice Reminder Ring:** Plots tasks radially around the user's real local day (respecting their browser's IANA timezone — zero hardcoded IST), with a moving current-time hand, pulsing due pins, and a giant **center microphone** button.
- **Language Rail (two-way synced + persisted):** One tap switches Tanglish, Hinglish, Hindi (`hi-IN`), Tamil (`ta-IN`), Telugu (`te-IN`), Kannada (`kn-IN`), Malayalam (`ml-IN`), Bengali (`bn-IN`), Marathi (`mr-IN`), Gujarati (`gu-IN`), Punjabi (`pa-IN`), and Odia (`od-IN`). Syncs both ways with the composer dropdown and persists across reload.
- **Real Backend Nag Levels (`Gentle` / `Firm` / `Full Nag`):** Validated against a server allowlist, persisted per task, and wired directly into the **Mayura translation prompt** and **Bulbul TTS `pace`** (`0.92×`, `1.0×`, `1.12×`) plus ring pulse urgency.
- **Done Streak Card (real data only):** Shows actual completed count and `% cleared` from the saved task queue — never fabricated XP or fake streak days.
- **Snooze Regeneration:** Snoozing (`+10m`) stores the new UTC instant and invalidates cached spoken output (`nudge_version` incremented, `last_nudge_*` cleared), guaranteeing the next nudge regenerates fresh text and audio for the new due time.

## Sarvam AI Stack (All 3 APIs Integrated)
1. **Saaras (`saaras:v4`, `mode=codemix`)** — Transcribes recorded Tanglish/Hinglish voice notes directly from `POST /api/transcribe` (10 MB guard, MIME allowlist, sanitized filename).
2. **Mayura (`mayura:v1`, `mode=modern-colloquial`)** — Translates nag-level-shaped reminder prompts into **10 Indian languages** (`hi`, `ta`, `te`, `kn`, `ml`, `bn`, `mr`, `gu`, `pa`, `od` using `od-IN`). Tanglish & Hinglish bypass translation intentionally so code-mixed phrasing stays natural.
3. **Bulbul (`bulbul:v3`, `speaker=shubh`, `output_audio_codec=wav`)** — Streams spoken WAV audio from `POST /api/tasks/{id}/nudge` with `pace` set by `nag_level`, returning `X-Nudge-Models`, `X-Nudge-Latency-Ms`, `X-Nudge-Due-At`, `X-Nudge-Version`, and `X-Nudge-Nag-Level` headers (`Cache-Control: no-store`).

**Built-in sponsor verification:** `/api/health`, `/api/sarvam/status`, and `POST /api/sarvam/verify` (10s cooldown round-trip probe, sanitized call log — zero secrets or raw audio stored).

## What Is Real vs Mocked vs Fallback
- **Real end-to-end:** Time-word parsing (English, Hinglish, Tanglish, Devanagari/Tamil digits, negated *"kal nahi"*, relative durations), IANA-to-UTC instant conversion, atomic JSON persistence (`data/tasks.json`), Done/Snooze/Reopen/Delete/Clear-done/Seed CRUD, real backend `nag_level` prompt + pace control, stale-audio invalidation on snooze/edit, security headers/CSP/CORS/rate limiting/secret redaction, and Sarvam STT/Translate/TTS HTTP integrations.
- **Fallback (honestly labelled):** When `SARVAM_API_KEY` is absent, the app enters `browser-fallback` mode using `window.speechSynthesis` so judges can test the entire flow without a key. If Mayura fails transiently, Bulbul still speaks Hinglish/Tanglish with an on-screen notice.
- **Automated tests (mocked Sarvam):** `test_app.py` mocks Sarvam HTTP calls to verify request payloads, error paths, fallback behavior, snooze invalidation, and `nag_level` differentiation deterministically in CI without burning API credits.
- **Previous live Sarvam probe (recorded 28 Dec 2026 in `JUDGE.md`):** `saaras:v4` 200 (`369 ms`), `mayura:v1` 200 (`1603 ms`), `bulbul:v3` 200 (`1554 ms`, `143,046 B` WAV). *(No fabricated user counts, retention numbers, or accuracy percentages are claimed.)*

## Tech Stack & Security Hardening
- **Backend:** Python, FastAPI, Uvicorn, HTTPX, stdlib `zoneinfo` (IANA timezones → canonical UTC `Z` storage), atomic temp-file JSON persistence.
- **Frontend:** Vanilla HTML/CSS/JS (chai-parchment/saffron/sindoor/sage palette, `Bricolage Grotesque` + `Plus Jakarta Sans` + `IBM Plex Mono`, zero frameworks, zero gradients, zero `innerHTML` sinks, `360px`/`375px`+ responsive, `prefers-reduced-motion`).
- **Security:** Per-IP sliding-window rate limits (`429` + `Retry-After`) on `/api/transcribe`, `/api/tasks/{id}/nudge`, `/api/sarvam/verify`, and task creation (`MAX_TASKS=200`); strict CSP (`frame-ancestors 'none'`), `X-Frame-Options: DENY`, `HSTS`, `X-Content-Type-Options: nosniff`, `Permissions-Policy: microphone=(self)`, `Cache-Control: no-store` on `/api/*`, explicit `ALLOWED_ORIGINS` CORS + `403` cross-origin POST guard, upload MIME/filename sanitization, secret redaction in logs/errors, global `500` handler.

## Verification & Automated Tests
- `test_time_words.py`: **27/27 passed** (incl. `America/New_York` & `UTC` timezone-aware parsing)
- `test_app.py`: **16/16 check groups passed** (API CRUD, mocked Saaras/Mayura/Bulbul, Mayura fallback, 502 sanitization, rate limiting `429`, CSP/HSTS/CORS `403`, `_redact_secrets`, UTC timezone consistency, snooze invalidation & re-generation, real `gentle`/`firm`/`full` nag differentiation + `400` invalid rejection)
- `node --check static/app.js && node --check tests/e2e_playwright.mjs`: **passed**
- **Playwright E2E (local + live Render `d4a74d3`):** `1280×800`, `375×812` & `360×800` ring overlap audit (`0px` overflow, 0 label/pin/mic overlaps), `America/New_York` full flow (language rail two-way sync + reload, `6:00 PM` → `23:00Z`, live Sarvam `bulbul:v3` `Full Nag` `2726 ms` → snooze clears stale text `nudge_version=1` → re-nudge `Gentle` `2133 ms` returns `6:10 PM`), `UTC` wall-clock rendering (`23:10Z` → `11:10 PM`), `HEAD /` = `200`, cross-origin `POST` = `403`, and all 6 security headers confirmed live. Test task deleted cleanly (`task_count: 0`).

## Known Limitations (Honest Scope)
- **Public demo, no user auth:** Single shared `data/tasks.json` store; rate limiting and `MAX_TASKS=200` mitigate abuse, and a multi-user production launch would add auth + per-user DB.
- **Browser-tab scheduling:** Due-time auto-play fires while the tab stays open (no OS push/background service worker yet).
- **Render free tier:** Cold start takes ~30–60s on first request; `data/tasks.json` is ephemeral across container restarts/redeploys.
- **GitHub Pages backup (`docs/`):** Serves the earlier standalone zero-backend demo; the full Sarvam Voice Alarm Dial lives on Render/local FastAPI (`static/`).
- **Dependencies:** `requirements.txt` is unpinned for cross-version Python 3.12/3.14 compatibility; run `pip-audit` in CI before production hardening.
