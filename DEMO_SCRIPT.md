# Kal Karunga — Under-3-Minute Demo Script (Exact Clicks)

## Pre-Demo Prep (60 sec before)
1. Open `https://kal-karunga.onrender.com/` (after confirming Render deployed `main`!) or run locally with `uvicorn app:app --reload` at `http://127.0.0.1:8000`.
2. Confirm top-right pill reads **Sarvam live** (olive dot). Turn system volume up.
3. Keep `https://sudharsan-t.github.io/kal-karunga/` open in tab 2 as zero-key backup.
4. Start with an empty task list (or 1–2 tasks) so the empty-state CTA and warm-paper layout read clearly.

---

## Script (~2 min 15 sec)

### 1. Problem & Hero (0:00–0:20)
- **Show:** Hero (*"Say it in Tanglish. Hear it in your language."*) + proof strip (`3 live`, `12`, `1 phrase`, `Built-in`) + **Without / With Kal Karunga** strip.
- **Say:** *"Most reminder apps force Indian users into formal English forms and silent notifications we ignore. Kal Karunga lets you speak one Tanglish or Hinglish sentence and speaks the reminder back aloud in your chosen Indian language — using Saaras, Mayura, and Bulbul."*

### 2. One-Click Value + Voice Capture + Time Parse (0:20–0:55)
- **Click:** **Speak Task**, say *"naalaiku kaalaila amma ku call pannanum"*, click **Stop Recording** *(or press `Esc`; fallback if mic flaky: click **Tanglish → Tamil** chip under Quick try)*.
- **Point at:** Filled **Task** box, amber time-hint pill (`I heard naalaiku kaalaila`), auto-picked **Due time** (`9:00 AM` tomorrow).
- **Say:** *"Sarvam Saaras (`saaras:v4`, codemix) transcribes natural Tanglish right into the box. Our parser understands Tanglish/Hinglish day words, script digits, negated `kal nahi`, and relative times like `in 15 seconds`."*

### 3. Mayura Rewrite + Bulbul Audio + Live Language Switch (0:55–1:30)
- **Click:** **Speak reminder in** → **Tamil** → **Save & Play Nudge** *(or `Ctrl/Cmd + Enter`)*.
- **Wait for:** Audio to play aloud via Bulbul and the card provenance badge (`Sarvam · mayura:v1 + bulbul:v3 · ...ms`) to appear.
- **Click:** On that task card, switch the inline language dropdown from **Tamil** to **Telugu** → click **Nudge**.
- **Say:** *"Mayura (`mayura:v1`) rewrites the reminder in colloquial Tamil, then Telugu, and Bulbul (`bulbul:v3`, `shubh`) speaks it immediately. Every card shows the exact Sarvam models and latency."*

### 4. Auto-Due Loop + Actions (1:30–1:55)
- **Click:** **Demo 15s** chip → **Save & Play Nudge** (mention it fires automatically in 15s while page stays open), OR click **Snooze +10m**, **Done**, **Done** filter tab, **Reopen**, and trash **Delete** icon on a sample task.
- **Say:** *"Snooze and Done update optimistically with server persistence; overdue reminders speak once without spamming old tasks."*

### 5. Undeniable Sarvam Engine Proof (1:55–2:15)
- **Click:** Top nav **Engine** link → click **Verify Pipeline**.
- **Point at:** Green box `All 3 Sarvam APIs verified live` + per-stage latency pills + **Recent call log** (zero secrets/audio stored).
- **Say:** *"Judges can verify all three Sarvam APIs live right here — or via `/api/health` and `/api/sarvam/status`. Thank you!"*
