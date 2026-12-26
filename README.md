# Kal Karunga

You speak a task in Tanglish or Hinglish. Sarvam hears you and writes it down. The app understands simple time words and fills in the time for you. When the time comes while the page is open, Sarvam speaks a short reminder one time. When you finish, tap Done. If you need more time, tap Snooze.

## Sarvam products used

* **Saaras** hears your speech and turns Tanglish or Hinglish into text.
* **Bulbul** speaks a short voice reminder for each task.

Reminders speak in Hinglish by default. The app switches to Tanglish when Saaras hears Tamil, when your task uses Tamil letters, or when you choose Tanglish.

## Time words it understands

You can speak or type simple words like tomorrow, kal, naalaikku, today, aaj, innikku, morning, subah, kaalai, evening, shaam, saayangaalam, maalai, night, raat, iravu, and times like 6pm, 6:30, 6 baje, 6 manikku, six, chhe, or aaru. If a time today has already passed and you did not say a day, it picks tomorrow. You can always change the time before you save.

## Reminders when time comes

Keep the page open and the app checks the clock every few seconds. When a task time arrives, the task shows Time is up and Sarvam speaks the reminder one time. Old tasks from before you opened the page do not shout all at once. Snooze pushes the time ahead by ten minutes and sets the reminder again. Done stops all reminders for that task. If your browser holds back sound, tap the task to hear it.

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

1. Tap **Speak Task**, say what you need to do with a time word like kal shaam or naalaikku kaalai, and stop.
2. Saaras fills in the task box and the app picks the due time for you. Fix any word or time if needed. You can also type the task by hand.
3. Tap **Save & Play Nudge**. The app saves your task and Bulbul speaks a reminder right away.
4. Keep the page open to hear the reminder speak on its own when the time comes. Tap **Nudge** to hear it again, **Snooze +10m** to push it ten minutes ahead, or **Done** when you finish.
