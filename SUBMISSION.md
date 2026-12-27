# Kal Karunga — Submission Notes

**Tagline:** Speak a task in Tanglish or Hinglish. Get a spoken reminder in the Indian language you choose.

## Links
- **GitHub repo:** https://github.com/Sudharsan-T/kal-karunga
- **Live browser demo (GitHub Pages):** https://sudharsan-t.github.io/kal-karunga/
- **Checkpoint 2 demo video (live Sarvam):** https://github.com/Sudharsan-T/kal-karunga/releases/tag/checkpoint-2

## Problem
Many students and busy households in India think and speak in code-mixed Tanglish or Hinglish ("kal shaam gym jana hai", "naalaikku kaalai assignment submit pannanum"), not formal English forms. Typing tasks into standard reminder apps slows them down, and English-only alerts are easy to ignore.

## Solution
Kal Karunga turns a single short voice note into a scheduled reminder that speaks back in the user's chosen Indian language.

- **Saaras (STT):** Transcribes Tanglish and Hinglish voice notes.
- **Time word parser (`time_words.py`):** Detects `kal`, `naalaikku`, `aaj`, `innikku`, `subah`, `kaalai`, `shaam`, `maalai`, `raat`, `iravu`, `6pm`, `6:30`, `6 baje`, `6 manikku`, `chhe`, `aaru`, and handles past-time rollover to tomorrow.
- **Mayura (Translation):** Converts short reminder text into Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, or Odia (with safe fallback + on-screen notice if unavailable).
- **Bulbul (TTS):** Speaks the reminder aloud on save and again when the due time arrives.

## What is live vs local
- **GitHub Pages demo:** Uses browser localStorage and browser speech synthesis so judges can try the workflow immediately without an API key.
- **Local / Docker app (`app.py`, `Dockerfile`):** Runs the full FastAPI + Sarvam AI flow (Saaras + Mayura + Bulbul) using the user's `SARVAM_API_KEY` in `.env`.

## Verification
- Automated checks: `python3 test_time_words.py` — 14/14 passing (also green in GitHub Actions `checks.yml`).
- Live Pages URL returns HTTP 200 and serves `docs/index.html`.
- No secrets committed (`.env` and `data/tasks.json` are gitignored).
