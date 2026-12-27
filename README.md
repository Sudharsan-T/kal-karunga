# Kal Karunga

Try the live app: https://kal-karunga.onrender.com Free hosting may take about a minute to wake.

Watch the demo first: https://github.com/Sudharsan-T/kal-karunga/releases/tag/checkpoint-2

Backup browser demo: https://sudharsan-t.github.io/kal-karunga/

The backup page is a browser demo built from `docs/index.html` for GitHub Pages. It saves tasks in your browser and speaks reminders with browser voice. It does not call Sarvam from the web page. To run the full Sarvam voice flow with your own key, follow the setup steps below. The demo video above shows live Sarvam.

You speak a task in Tanglish or Hinglish. Sarvam hears you and writes it down. The app understands simple time words and fills in the time for you. Pick the language you want for your reminder, and Sarvam speaks it in that language. When you finish, tap Done. If you need more time, tap Snooze.

## Sarvam products used

* **Saaras** hears your speech and turns Tanglish or Hinglish into text.
* **Mayura** changes your short reminder words into the language you pick.
* **Bulbul** speaks the reminder out loud in that language.

## Languages that work

You can keep Hinglish or Tanglish as they are, or pick any of these ten Indian languages:

Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, and Odia.

Your choice is saved with each task, and old saved tasks still load fine. If Mayura cannot turn the words into your picked language right now, the app falls back to Hinglish or Tanglish and tells you on screen so your reminder still plays.

## Time words it understands

You can speak or type simple words like tomorrow, kal, naalaikku, today, aaj, innikku, morning, subah, kaalai, evening, shaam, saayangaalam, maalai, night, raat, iravu, and times like 6pm, 6:30, 6 baje, 6 manikku, six, chhe, or aaru. If a time today has already passed and you did not say a day, it picks tomorrow. You can always change the time before you save.

## Reminders when time comes

The page must stay open for the reminder to speak on time. While it stays open, the app checks the clock every few seconds. When a task time arrives, the task shows Time is up, shows the spoken reminder words on the card, and Sarvam speaks the reminder one time. Old tasks from before you opened the page do not shout all at once. Snooze pushes the time ahead by ten minutes and sets the reminder again. Done stops all reminders for that task. If your browser holds back sound, tap the task to hear it.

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
2. Saaras fills in the task box and the app picks the due time. Choose a reminder language like Tamil, Telugu, Bengali, or Malayalam. You can also type the task by hand.
3. Tap **Save & Play Nudge**. Mayura changes the reminder words into your language, the words appear on the task card, and Bulbul speaks them right away.
4. Keep the page open to hear the reminder speak on its own when the time comes. Tap **Nudge** to hear it again, **Snooze +10m** to push it ten minutes ahead, or **Done** when you finish.
