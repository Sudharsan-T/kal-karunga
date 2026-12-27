# Kal Karunga — 60–90s Demo Script

## Setup before recording
- Local run: `uvicorn app:app --reload` with `SARVAM_API_KEY` in `.env`, open `http://127.0.0.1:8000` (volume up).
- Fallback / no-key check: open `https://sudharsan-t.github.io/kal-karunga/`.
- Clear any old test tasks so the first screen is clean.

## Script

1. **Hook (0:00–0:12)**
   - Show the clean first screen.
   - Say: *"Most reminder apps make you type in English. In India, we think in Hinglish and Tanglish. Kal Karunga lets you speak one sentence and get a reminder spoken back in your language."*

2. **Voice capture + time parsing (0:12–0:32)**
   - Tap **Speak Task**, say: *"naalaikku kaalai assignment submit pannanum"* (or *"kal shaam gym jana hai"*), stop.
   - Point at the filled text box and auto-selected due time.
   - Say: *"Saaras transcribes Tanglish and Hinglish straight into the task box, and our parser picks tomorrow morning automatically."*

3. **Language selection + spoken nudge (0:32–0:55)**
   - Select **Tamil** (or Hindi/Telugu/Malayalam).
   - Tap **Save & Play Nudge**.
   - Let **Bulbul** speak the translated reminder aloud. Show the card with the translated reminder words.
   - Say: *"Mayura rewrites the short reminder in Tamil, and Bulbul speaks it aloud immediately."*

4. **Due-time reminder + Snooze/Done (0:55–1:15)**
   - Briefly show a task reaching due time (or tap **Nudge** / **Snooze +10m** / **Done**).
   - Say: *"When time arrives, the card shows Time is up and speaks once—no spam from old tasks. Snooze pushes it ten minutes ahead, Done clears it."*

5. **Close (1:15–1:25)**
   - Mention: 10 Indian languages + Hinglish/Tanglish, graceful fallback if translation fails, 14/14 passing time-word checks, live browser demo on GitHub Pages.
