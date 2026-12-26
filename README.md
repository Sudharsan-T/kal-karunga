# Kal Karunga

**Stop Procrastinating** — a lean Sarvam hackathon app with one simple flow: speak a task in Hinglish or Tanglish, save it with a due time, get a voice nudge right away, and mark it **Done** or **Snooze +10m**.

## Sarvam Products Used

- **Saaras STT (`POST https://api.sarvam.ai/speech-to-text`)**: `model=saaras:v4`, `mode=codemix` for code-mixed Hinglish / Tanglish speech transcription.
- **Bulbul TTS (`POST https://api.sarvam.ai/text-to-speech`)**: `model=bulbul:v3`, `speaker=shubh`, `output_audio_codec=wav` for short voice nudges.
  - Language code defaults to **`hi-IN`** for Hinglish nudge text. It switches to **`ta-IN`** when STT detects Tamil/Tanglish (`ta-*`), when the task contains Tamil script, or when you select **Tanglish (`ta-IN`)** in the form.

## Local Setup & Run

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and set SARVAM_API_KEY to your real key (never commit .env)
uvicorn app:app --reload
```

Open **http://127.0.0.1:8000** in your browser.

Tasks are stored locally in `data/tasks.json` (gitignored).

## Demo Flow

1. Click **Speak Task**, say a task in Hinglish or Tanglish (e.g., *"Gym jana hai"* or *"Assignment submit pannanum"*), and stop recording.
2. Sarvam **Saaras** transcribes it into the Task box. You can edit the text, adjust the due time, and confirm **Hinglish (`hi-IN`)** or **Tanglish (`ta-IN`)**. *(Manual typing works too if the mic or API key isn't available.)*
3. Click **Save & Play Nudge** — the task persists locally and Sarvam **Bulbul** plays a short voice nudge.
4. Click **Nudge** anytime to replay the voice nudge, **Snooze +10m** to push the due time forward by 10 minutes, or **Done** to finish it.
