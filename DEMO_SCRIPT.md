# Kal Karunga — Under-3-Minute Demo Script

## Setup before recording / live demo
1. Wake `https://kal-karunga.onrender.com/` (or run locally: `uvicorn app:app --reload` with `SARVAM_API_KEY` in `.env`, open `http://127.0.0.1:8000`).
2. Confirm the top-right pill shows **Voice ready** and turn system volume up.
3. Keep `https://sudharsan-t.github.io/kal-karunga/` open in a second tab as instant zero-key backup.
4. Start with a clean or light task list so the warm-paper layout and cards read clearly.

## Script (~2 min 10 sec)

1. **Hook & Problem (0:00–0:20)**
   - Show the landing screen (`Kal Karunga` editorial header + Voice ready pill + two-column workspace).
   - **Say:** *"Most reminder apps force us to type formal English dates. In India, we think and speak in Hinglish and Tanglish — 'naalaiku kaalaila amma ku call pannanum' or 'kal shaam gym jana hai'. Kal Karunga lets you speak one natural sentence and speaks the reminder back in the Indian language you choose."*

2. **Voice Capture + Saaras STT + Time Word Parsing (0:20–0:55)**
   - Click **Speak Task**, say: *"naalaiku kaalaila amma ku call pannanum"*, then click **Stop Recording** (or press `Esc`).
   - Point at the filled Task input, the amber time-hint pill (`I heard naalaiku kaalaila. Time is set.`), and auto-picked due time (tomorrow, 9:00 AM).
   - **Say:** *"Sarvam Saaras (`saaras:v4`, codemix) transcribes natural Tanglish straight into the task box, and our time-word parser automatically understands 'naalaiku kaalaila' and schedules tomorrow at 9 AM — handling past-time rollover, negated 'kal nahi', and Devanagari or Tamil digits."*

3. **Language Choice + Mayura Translation + Bulbul TTS (0:55–1:30)**
   - Switch **Reminder language** to **Tamil** (or Telugu / Hindi / Malayalam — mention 10 languages + Hinglish/Tanglish).
   - Click **Save & Play Nudge**.
   - Wait for the task card to appear, display the translated reminder words, and let **Bulbul** speak aloud.
   - **Say:** *"Sarvam Mayura (`mayura:v1`) rewrites the reminder in natural colloquial Tamil, and Bulbul (`bulbul:v3`) speaks it out loud right away — while showing the exact spoken words on the card. If Mayura ever fails, it gracefully falls back so the reminder still plays."*

4. **Due-Time Loop + Optimistic Actions + Resilience (1:30–2:00)**
   - Click **Nudge** (show **Stop** toggle / `Esc`), then **Snooze +10m** (show instant optimistic update + `Snoozed 1x` badge), then **Done**.
   - Quickly show the GitHub Pages backup tab (`sudharsan-t.github.io/kal-karunga/`).
   - **Say:** *"Keep the page open and reminders speak once when time is up — never spamming old tasks. Snooze moves it ten minutes ahead instantly, Done clears it, and if a judge opens our app without an API key, the browser-voice fallback and static GitHub Pages demo both work right out of the box."*

5. **Close (2:00–2:15)**
   - **Say:** *"Kal Karunga: Saaras, Mayura, and Bulbul working together for everyday voice reminders in India. Live on Render, backed up on GitHub Pages, with automated parser and API tests passing on every push. Thank you!"*
