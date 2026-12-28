# Kal Karunga

**Live app (Sarvam Saaras + Mayura + Bulbul):** https://kal-karunga.onrender.com/ (free hosting may take ~1 minute to wake on cold start)

**Demo video (Checkpoint 2, live Sarvam):** https://github.com/Sudharsan-T/kal-karunga/releases/tag/checkpoint-2

**Backup browser demo (no API key needed):** https://sudharsan-t.github.io/kal-karunga/

The backup page is a static browser demo served from `docs/` on GitHub Pages. It saves tasks in `localStorage` and speaks reminders with browser voice so judges can test immediately without calling Sarvam.

You speak a task in Tanglish or Hinglish. Sarvam hears you and writes it down. The app understands simple time words and fills in the time for you. Pick the language you want for your reminder, and Sarvam speaks it in that language. When you finish, tap **Done**. If you need more time, tap **Snooze +10m**.

## Sarvam products used

* **Saaras** (`saaras:v4`, codemix) hears your speech and turns Tanglish or Hinglish into text.
* **Mayura** (`mayura:v1`, modern-colloquial) changes your short reminder words into the language you pick.
* **Bulbul** (`bulbul:v3`, speaker `shubh`) speaks the reminder out loud in that language.

## Languages that work

You can keep Hinglish or Tanglish as they are, or pick any of these ten Indian languages:

Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, and Odia.

Your choice is saved with each task, and old saved tasks still load fine. If Mayura cannot turn the words into your picked language right now, the app falls back to Hinglish or Tanglish and tells you on screen so your reminder still plays. If `SARVAM_API_KEY` is not set locally, the app clearly enters demo fallback mode and speaks reminders with browser voice.

## Time words it understands

You can speak or type simple words like `tomorrow`, `kal`, `naalaikku`, `naalaiku`, `today`, `aaj`, `innikku`, `morning`, `subah`, `kaalai`, `kaalaila`, `evening`, `shaam`, `saayangaalam`, `maalai`, `maalaila`, `night`, `raat`, `raatri`, `iravu`, `iravula`, and times like `6pm`, `6:30`, `6 baje`, `6 manikku`, `six`, `chhe`, or `aaru`. If a time today has already passed and you did not say a day, it picks tomorrow. You can always change the time before you save.

## Reminders when time comes

The page must stay open for the reminder to speak on time. While it stays open, the app checks the clock every 3 seconds. When a task time arrives, the task shows **Time is up**, displays the spoken reminder words on the card, and speaks the reminder once. Old tasks from before you opened the page do not shout all at once. Snooze pushes the time ahead by ten minutes and sets the reminder again. Done stops reminders for that task. If your browser blocks autoplay audio, tap the task card to hear it. Press `Esc` to stop recording or playback.

## Project structure

* `app.py` — FastAPI backend serving `/` + `/static` assets and Sarvam STT / Translate / TTS APIs.
* `time_words.py` — Rule-based English / Hinglish / Tanglish / script time-word parser.
* `static/` — Modular web app (`index.html`, `styles.css`, `app.js`).
* `docs/` — Modular static backup demo for GitHub Pages (`index.html`, `styles.css`, `app.js`).
* `test_time_words.py` — 17 time-word parser checks (stdlib only).
* `test_app.py` — 7 FastAPI integration check groups (static assets, missing-key 503 fallback, legacy tasks, validation, task lifecycle).

## How to run it

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Add your SARVAM_API_KEY inside .env
uvicorn app:app --reload
```

Open **http://127.0.0.1:8000** in your browser.

Your saved tasks stay in `data/tasks.json` on your computer. That file is kept out of git.

## Run tests

```bash
python3 test_time_words.py
python3 test_app.py
```

## How to try it

1. Tap **Speak Task** (or pick a **Quick try** Tanglish/Hinglish phrase), say what you need to do with a time word like `kal shaam` or `naalaiku kaalaila`, and stop.
2. Saaras fills in the task box and the app picks the due time. Choose a reminder language like Tamil, Telugu, Bengali, or Malayalam.
3. Tap **Save & Play Nudge**. Mayura changes the reminder words into your language, the words appear on the task card, and Bulbul speaks them right away.
4. Keep the page open to hear the reminder speak on its own when the time comes. Tap **Nudge** to hear it again (or **Stop** while playing), **Snooze +10m** to push it ten minutes ahead, or **Done** when you finish.
