# Kal Karunga

You speak a task in Tanglish or Hinglish. Sarvam hears you and writes it down. The app saves the task and the time you pick. Sarvam speaks a short reminder in your own language. When you finish, tap Done. If you need more time, tap Snooze.

## Sarvam products used

* **Saaras** hears your speech and turns Tanglish or Hinglish into text.
* **Bulbul** speaks a short voice reminder for each task.

Reminders speak in Hinglish by default. The app switches to Tanglish when Saaras hears Tamil, when your task uses Tamil letters, or when you choose Tanglish.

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

## How to try it

1. Tap **Speak Task**, say what you need to do in Hinglish or Tanglish, and stop.
2. Saaras fills in the task box. Fix any word if needed, check the time, and pick Hinglish or Tanglish. You can also type the task by hand.
3. Tap **Save & Play Nudge**. The app saves your task and Bulbul speaks a reminder right away.
4. Tap **Nudge** to hear it again, **Snooze +10m** to push the time forward by 10 minutes, or **Done** when you finish.
