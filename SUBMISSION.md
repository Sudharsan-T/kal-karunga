# Kal Karunga — Submission Copy (Sarvam Year End)

- **Title:** Kal Karunga
- **One-line tagline:** Say a task in Tanglish or Hinglish; hear your reminder spoken back in any of 12 Indian language options.
- **Live app (Render, Sarvam AI live):** https://kal-karunga.onrender.com/
- **GitHub repo:** https://github.com/Sudharsan-T/kal-karunga
- **Backup browser demo (GitHub Pages, zero key):** https://sudharsan-t.github.io/kal-karunga/
- **Demo video (Checkpoint 2, live Sarvam):** https://github.com/Sudharsan-T/kal-karunga/releases/tag/checkpoint-2

## Short Description (paste into submission form)
Students and busy households across India think and speak in code-mixed Tanglish or Hinglish (*"naalaiku kaalaila amma ku call pannanum"*, *"kal shaam 6 baje gym jana hai"*), not formal English forms. Kal Karunga turns one short voice note into a scheduled reminder that speaks back aloud in the Indian language you choose.

Powered end-to-end by **3 Sarvam AI APIs**:
- **Saaras (`saaras:v4`, `mode=codemix`)** transcribes natural Tanglish/Hinglish speech (verified live: `369 ms`).
- **Mayura (`mayura:v1`, `mode=modern-colloquial`)** rewrites the reminder in Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, or Odia (`od-IN`) (verified live: `1603 ms`).
- **Bulbul (`bulbul:v3`, speaker `shubh`)** speaks the reminder aloud right on save and again when due (verified live: `1554 ms`, `143,046 B` WAV).

## What Makes It Different
- **Zero English date-picker friction:** `time_words.py` parses day, period, clock, script digits (Devanagari/Tamil), negated *"kal nahi"*, and relative demo phrases (`in 15 seconds`, `5 min mein`, `5 nimishathula`).
- **Undeniable sponsor proof built into the UI:** Every task card displays provider, model(s), and latency (`Sarvam · mayura:v1 + bulbul:v3`), plus a live **Sarvam AI Engine Status** panel (`/api/health`, `/api/sarvam/status`, `POST /api/sarvam/verify`) with a 10s-cooldown round-trip probe and sanitized call log (zero secrets).
- **Honest resilience:** If Mayura fails, Bulbul still speaks Hinglish/Tanglish with an on-screen notice. If `SARVAM_API_KEY` is absent, the app enters labelled browser-voice fallback mode (`speechSynthesis`) so judges can test the entire UX in <30 seconds.

## Tech Stack
- **Backend:** Python, FastAPI, Uvicorn, HTTPX, atomic JSON persistence (`data/tasks.json`).
- **AI / Voice:** Sarvam AI (`saaras:v4`, `mayura:v1`, `bulbul:v3`).
- **Frontend:** Vanilla HTML/CSS/JS (warm-paper palette, zero frameworks, zero gradients, 360px+ responsive).
- **Verification:** `test_time_words.py` (**25/25**), `test_app.py` (**12/12** groups incl. mocked STT/Mayura/TTS/fallback/502/10MB guard/secret check), `tests/e2e_playwright.mjs` (desktop `1280px` + mobile `360px`, no-key + live Sarvam).

## Exact Submission Checklist — Tue 29 Dec 2026 Night IST
1. **Trigger manual Render deploy from `main`** (verified 28 Dec that Render was still serving an older green inline build with 404 on `/static/styles.css` & `/static/app.js`). Confirm `https://kal-karunga.onrender.com/api/health` returns `200` and `sarvam_configured: true`, and the top-right pill reads **Sarvam live**.
2. Click **Verify Pipeline** on the live Render URL once before recording/submitting so the **Sarvam AI Engine Status** panel shows 3/3 OK live.
3. Confirm GitHub Pages backup `https://sudharsan-t.github.io/kal-karunga/` loads cleanly (`200`).
4. Paste title, tagline, short description, live Render URL, GitHub URL, backup Pages URL, demo video URL, and Sarvam models (`saaras:v4`, `mayura:v1`, `bulbul:v3`) into the submission form.
5. Verify GitHub Actions `checks.yml` is green on `main` and submit before the 29 Dec night deadline; save confirmation screenshot.
