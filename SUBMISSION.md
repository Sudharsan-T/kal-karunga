# Kal Karunga — Submission Notes

**Tagline:** Speak a task in Tanglish or Hinglish. Get a spoken reminder in the Indian language you choose.

## Links
- **Live app (Render, full Sarvam):** https://kal-karunga.onrender.com/
- **GitHub repo:** https://github.com/Sudharsan-T/kal-karunga
- **Backup browser demo (GitHub Pages):** https://sudharsan-t.github.io/kal-karunga/
- **Checkpoint 2 demo video (live Sarvam):** https://github.com/Sudharsan-T/kal-karunga/releases/tag/checkpoint-2

## Problem
Many students and busy households in India think and speak in code-mixed Tanglish or Hinglish ("kal shaam gym jana hai", "naalaiku kaalaila amma ku call pannanum"), not formal English forms. Typing tasks into standard reminder apps slows them down, and English-only alerts are easy to ignore.

## Solution
Kal Karunga turns a single short voice note into a scheduled reminder that speaks back in the user's chosen Indian language.

- **Saaras (`saaras:v4`, codemix STT):** Transcribes Tanglish and Hinglish voice notes.
- **Time word parser (`time_words.py`):** Detects `kal`, `naalaikku`, `naalaiku`, `aaj`, `innikku`, `subah`, `kaalai`, `kaalaila`, `shaam`, `maalai`, `maalaila`, `raat`, `raatri`, `iravu`, `iravula`, `6pm`, `6:30`, `6 baje`, `6 manikku`, `chhe`, `aaru`, plus Devanagari/Tamil digits, and handles past-time rollover to tomorrow.
- **Mayura (`mayura:v1`, Translation):** Converts short reminder text into Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, or Odia (with safe fallback + on-screen notice if unavailable).
- **Bulbul (`bulbul:v3`, TTS):** Speaks the reminder aloud on save and again when the due time arrives (with browser-voice fallback if no API key is configured).

## What is live vs backup
- **Render live app (`https://kal-karunga.onrender.com/`):** Runs FastAPI + Sarvam AI (Saaras + Mayura + Bulbul) with `SARVAM_API_KEY` configured server-side.
- **GitHub Pages backup (`https://sudharsan-t.github.io/kal-karunga/`):** Static modular browser demo (`docs/`) using `localStorage` and browser speech synthesis so judges can try the workflow instantly without an API key or server wake delay.

## Verification
- `python3 test_time_words.py` — 17/17 passing (covers Tanglish locative forms `kaalaila`, `maalaila`, `iravula`).
- `python3 test_app.py` — 7/7 API integration check groups passing (static asset serving, missing-key 503 fallback, legacy tasks, validation, create/snooze/done lifecycle).
- GitHub Actions `checks.yml` runs both test suites on push and pull request.
- No secrets committed (`.env` and `data/tasks.json` are gitignored).

## 29 Dec Night Final Submission Checklist
1. Open `https://kal-karunga.onrender.com/` 2 minutes before recording/submitting to wake the Render free dyno and confirm the top status pill reads **Voice ready**.
2. Confirm `https://sudharsan-t.github.io/kal-karunga/` loads cleanly as backup and links to the live Render app.
3. Verify the final demo video (<3 min) shows: mic capture -> Saaras transcript -> auto due time -> Mayura translation -> Bulbul audio -> Snooze/Done.
4. Double-check the hackathon submission form has: project title, tagline, live Render URL, GitHub repo URL, backup Pages URL, demo video URL, and Sarvam APIs used (`saaras:v4`, `mayura:v1`, `bulbul:v3`).
5. Confirm GitHub Actions checks are green on `main` and no `.env` or secret files exist in the repo.
6. Submit before deadline on Tue 29 Dec 2026 night IST and save a confirmation screenshot.
