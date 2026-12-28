from __future__ import annotations

import base64
import json
import os
import tempfile
import threading
import uuid
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any
from urllib.parse import quote

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from time_words import parse_time_words

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
STATIC_INDEX = STATIC_DIR / "index.html"
DATA_DIR = BASE_DIR / "data"
TASKS_FILE = DATA_DIR / "tasks.json"

load_dotenv(BASE_DIR / ".env")

SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text"
SARVAM_TRANSLATE_URL = "https://api.sarvam.ai/translate"
SARVAM_TTS_URL = "https://api.sarvam.ai/text-to-speech"

# Verified live against both Mayura (mayura:v1) and Bulbul (bulbul:v3, speaker shubh).
# Note: Odia uses od-IN in Sarvam.
REMINDER_LANGUAGES: dict[str, dict[str, Any]] = {
    "hinglish": {"label": "Hinglish", "code": "hi-IN", "translate": False},
    "tanglish": {"label": "Tanglish", "code": "ta-IN", "translate": False},
    "hi": {"label": "Hindi", "code": "hi-IN", "translate": True},
    "ta": {"label": "Tamil", "code": "ta-IN", "translate": True},
    "te": {"label": "Telugu", "code": "te-IN", "translate": True},
    "kn": {"label": "Kannada", "code": "kn-IN", "translate": True},
    "ml": {"label": "Malayalam", "code": "ml-IN", "translate": True},
    "bn": {"label": "Bengali", "code": "bn-IN", "translate": True},
    "mr": {"label": "Marathi", "code": "mr-IN", "translate": True},
    "gu": {"label": "Gujarati", "code": "gu-IN", "translate": True},
    "pa": {"label": "Punjabi", "code": "pa-IN", "translate": True},
    "od": {"label": "Odia", "code": "od-IN", "translate": True},
}

_tasks_lock = threading.Lock()

app = FastAPI(title="Kal Karunga", description="Speak tasks and hear reminders in your language.")
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


class TaskCreate(BaseModel):
    text: str = Field(..., min_length=1, max_length=300)
    due_at: str = Field(..., description="Local time for the task")
    language_code: str | None = Field(default=None)
    reminder_language: str | None = Field(default=None)


class TimeParseRequest(BaseModel):
    text: str = Field(default="", max_length=500)


def format_due_iso(dt: datetime) -> str:
    if dt.second != 0:
        return dt.strftime("%Y-%m-%dT%H:%M:%S")
    return dt.strftime("%Y-%m-%dT%H:%M")


def get_sarvam_api_key() -> str | None:
    key = os.getenv("SARVAM_API_KEY", "").strip()
    return key or None


def normalize_reminder_language(
    reminder_language: str | None = None,
    language_code: str | None = None,
    text: str = "",
) -> str:
    """Resolve the saved reminder language key while staying compatible with old tasks."""
    if reminder_language:
        cleaned = reminder_language.strip().lower()
        if cleaned in REMINDER_LANGUAGES:
            return cleaned
        # Accept BCP 47 codes cleanly too
        for key, info in REMINDER_LANGUAGES.items():
            if info["translate"] and info["code"].lower() == cleaned:
                return key

    if language_code and language_code.strip().lower().startswith("ta"):
        return "tanglish"
    if any("\u0b80" <= ch <= "\u0bff" for ch in text):
        return "tanglish"
    return "hinglish"


def enrich_task(task: dict[str, Any]) -> dict[str, Any]:
    """Ensure older saved tasks include reminder_language and label."""
    item = dict(task)
    rem_key = normalize_reminder_language(
        item.get("reminder_language"),
        item.get("language_code"),
        item.get("text", ""),
    )
    info = REMINDER_LANGUAGES[rem_key]
    item["reminder_language"] = rem_key
    item["reminder_language_label"] = info["label"]
    item["language_code"] = info["code"]
    return item


def parse_due_datetime(raw: str) -> datetime:
    cleaned = raw.strip()
    if cleaned.endswith("Z"):
        cleaned = cleaned[:-1]
    try:
        dt = datetime.fromisoformat(cleaned)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="That due time does not look right.") from exc
    if dt.tzinfo is not None:
        dt = dt.replace(tzinfo=None)
    return dt


def format_due_for_speech(due_at: str) -> str:
    dt = parse_due_datetime(due_at)
    hour_12 = dt.strftime("%I").lstrip("0") or "12"
    time_part = f"{hour_12}:{dt.strftime('%M %p')}"
    now = datetime.now()
    if dt.date() == now.date():
        return f"today at {time_part}"
    if dt.date() == (now + timedelta(days=1)).date():
        return f"tomorrow at {time_part}"
    return f"{dt.strftime('%d %b')} at {time_part}"


def build_base_reminder(task: dict[str, Any]) -> tuple[str, str]:
    """Build the short Hinglish or Tanglish reminder words."""
    rem_key = normalize_reminder_language(
        task.get("reminder_language"),
        task.get("language_code"),
        task.get("text", ""),
    )
    text = task["text"].strip()
    due_label = format_due_for_speech(task["due_at"])
    if rem_key == "tanglish":
        return f"Nalaiku illa, ippo pannanum! {text}, due {due_label}. Start pannunga!", "ta-IN"
    return f"Arre yaar, kal nahi, abhi karna hai! {text}, due {due_label}. Chalo shuru karo!", "hi-IN"


def build_source_for_mayura(task: dict[str, Any]) -> str:
    text = task["text"].strip()
    due_label = format_due_for_speech(task["due_at"])
    return f"Do not delay. Remember to {text}, due {due_label}. Start now!"[:480]


def load_tasks() -> list[dict[str, Any]]:
    if not TASKS_FILE.exists():
        return []
    try:
        raw = json.loads(TASKS_FILE.read_text(encoding="utf-8"))
        return raw if isinstance(raw, list) else []
    except (OSError, json.JSONDecodeError):
        return []


def save_tasks(tasks: list[dict[str, Any]]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    fd, tmp_path = tempfile.mkstemp(prefix="tasks_", suffix=".json", dir=str(DATA_DIR))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as tmp_file:
            json.dump(tasks, tmp_file, ensure_ascii=False, indent=2)
        os.replace(tmp_path, TASKS_FILE)
    except Exception:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)
        raise


def sort_tasks(tasks: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return sorted(tasks, key=lambda t: (bool(t.get("done")), t.get("due_at", "")))


def extract_api_error(resp: httpx.Response) -> str:
    try:
        body = resp.json()
        if isinstance(body, dict):
            msg = body.get("error") or body.get("message") or body.get("detail")
            if isinstance(msg, dict):
                msg = msg.get("message") or json.dumps(msg)
            if msg:
                return str(msg)[:240]
    except Exception:
        pass
    return f"Voice service returned status {resp.status_code}."


async def translate_with_mayura(
    client: httpx.AsyncClient,
    api_key: str,
    text: str,
    target_code: str,
) -> str | None:
    """Turn reminder words into the picked language using Sarvam Mayura."""
    try:
        resp = await client.post(
            SARVAM_TRANSLATE_URL,
            headers={
                "api-subscription-key": api_key,
                "Content-Type": "application/json",
            },
            json={
                "input": text,
                "source_language_code": "auto",
                "target_language_code": target_code,
                "model": "mayura:v1",
                "mode": "modern-colloquial",
            },
        )
    except httpx.HTTPError:
        return None

    if resp.status_code >= 400:
        return None

    try:
        translated = str(resp.json().get("translated_text") or "").strip()
    except ValueError:
        return None
    return translated[:500] if translated else None


@app.get("/")
async def index() -> FileResponse:
    return FileResponse(STATIC_INDEX)


@app.get("/api/config")
async def config() -> dict[str, Any]:
    return {
        "sarvam_configured": get_sarvam_api_key() is not None,
        "languages": [
            {"key": key, "label": info["label"], "code": info["code"]}
            for key, info in REMINDER_LANGUAGES.items()
        ],
    }


@app.post("/api/parse-time")
async def parse_time(body: TimeParseRequest) -> dict[str, Any]:
    return parse_time_words(body.text)


@app.post("/api/transcribe")
async def transcribe(file: UploadFile = File(...)) -> JSONResponse:
    api_key = get_sarvam_api_key()
    if not api_key:
        return JSONResponse(
            status_code=503,
            content={
                "error": (
                    "Add SARVAM_API_KEY inside .env and restart the app to turn on voice features, "
                    "or type your task by hand."
                )
            },
        )

    audio_bytes = await file.read()
    if not audio_bytes:
        return JSONResponse(status_code=400, content={"error": "No sound was recorded."})

    raw_content_type = (file.content_type or "audio/webm").split(";", 1)[0].strip()
    filename = file.filename or "recording.webm"

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                SARVAM_STT_URL,
                headers={"api-subscription-key": api_key},
                data={"model": "saaras:v4", "mode": "codemix"},
                files={"file": (filename, audio_bytes, raw_content_type or "audio/webm")},
            )
    except httpx.HTTPError:
        return JSONResponse(
            status_code=502,
            content={"error": "Could not reach Sarvam right now. Try again or type by hand."},
        )

    if resp.status_code >= 400:
        return JSONResponse(
            status_code=502,
            content={"error": f"Could not hear that clearly: {extract_api_error(resp)}"},
        )

    try:
        payload = resp.json()
    except ValueError:
        return JSONResponse(
            status_code=502,
            content={"error": "Got an unclear reply from Sarvam. Try again or type by hand."},
        )

    transcript = str(payload.get("transcript") or "").strip()
    if not transcript:
        return JSONResponse(
            status_code=422,
            content={"error": "No words were heard. Try speaking closer or type by hand."},
        )

    detected_lang = str(payload.get("language_code") or "").strip().lower()
    is_tamil = detected_lang.startswith("ta") or any("\u0b80" <= ch <= "\u0bff" for ch in transcript)
    return JSONResponse(
        content={
            "transcript": transcript,
            "language_code": "ta-IN" if is_tamil else "hi-IN",
        }
    )


@app.get("/api/tasks")
async def list_tasks() -> list[dict[str, Any]]:
    with _tasks_lock:
        return [enrich_task(t) for t in sort_tasks(load_tasks())]


@app.post("/api/tasks", status_code=201)
async def create_task(body: TaskCreate) -> dict[str, Any]:
    text = body.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Write or speak a task first.")

    due_dt = parse_due_datetime(body.due_at)
    due_iso = format_due_iso(due_dt)
    now_iso = datetime.now().isoformat(timespec="seconds")

    rem_key = normalize_reminder_language(body.reminder_language, body.language_code, text)
    info = REMINDER_LANGUAGES[rem_key]

    task = {
        "id": uuid.uuid4().hex[:10],
        "text": text,
        "due_at": due_iso,
        "reminder_language": rem_key,
        "language_code": info["code"],
        "done": False,
        "snooze_count": 0,
        "last_nudge_text": "",
        "last_nudge_note": "",
        "created_at": now_iso,
        "updated_at": now_iso,
    }

    with _tasks_lock:
        tasks = load_tasks()
        tasks.append(task)
        save_tasks(tasks)

    return enrich_task(task)


@app.post("/api/tasks/{task_id}/done")
async def mark_done(task_id: str) -> dict[str, Any]:
    with _tasks_lock:
        tasks = load_tasks()
        for task in tasks:
            if task.get("id") == task_id:
                task["done"] = True
                task["updated_at"] = datetime.now().isoformat(timespec="seconds")
                save_tasks(tasks)
                return enrich_task(task)
    raise HTTPException(status_code=404, detail="Task not found.")


@app.post("/api/tasks/{task_id}/snooze")
async def snooze_task(task_id: str) -> dict[str, Any]:
    with _tasks_lock:
        tasks = load_tasks()
        for task in tasks:
            if task.get("id") == task_id:
                current_due = parse_due_datetime(task["due_at"])
                now = datetime.now().replace(microsecond=0)
                base_due = current_due if current_due > now else now
                new_due = base_due + timedelta(minutes=10)
                task["due_at"] = format_due_iso(new_due)
                task["done"] = False
                task["snooze_count"] = int(task.get("snooze_count", 0)) + 1
                task["updated_at"] = datetime.now().isoformat(timespec="seconds")
                save_tasks(tasks)
                return enrich_task(task)
    raise HTTPException(status_code=404, detail="Task not found.")


@app.post("/api/tasks/{task_id}/nudge")
async def nudge_task(task_id: str) -> Response:
    with _tasks_lock:
        tasks = load_tasks()
        task = next((t for t in tasks if t.get("id") == task_id), None)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")

    rem_key = normalize_reminder_language(
        task.get("reminder_language"),
        task.get("language_code"),
        task.get("text", ""),
    )
    info = REMINDER_LANGUAGES[rem_key]
    fallback_text, fallback_code = build_base_reminder(task)

    api_key = get_sarvam_api_key()
    if not api_key:
        return JSONResponse(
            status_code=503,
            content={
                "error": "Add SARVAM_API_KEY inside .env and restart the app to hear reminders.",
                "nudge_text": fallback_text,
            },
        )

    nudge_text = fallback_text
    tts_code = fallback_code
    used_mayura = False
    fallback_note = ""

    async with httpx.AsyncClient(timeout=30.0) as client:
        if info["translate"]:
            source_text = build_source_for_mayura(task)
            translated = await translate_with_mayura(client, api_key, source_text, info["code"])
            if translated:
                nudge_text = translated
                tts_code = info["code"]
                used_mayura = True
            else:
                fallback_label = "Tanglish" if fallback_code == "ta-IN" else "Hinglish"
                fallback_note = (
                    f"Could not change the reminder into {info['label']} right now, "
                    f"so I used {fallback_label} instead."
                )

        # Save spoken reminder words so the task card always shows them
        with _tasks_lock:
            tasks = load_tasks()
            for item in tasks:
                if item.get("id") == task_id:
                    item["last_nudge_text"] = nudge_text
                    item["last_nudge_note"] = fallback_note
                    item["updated_at"] = datetime.now().isoformat(timespec="seconds")
                    save_tasks(tasks)
                    break

        payload = {
            "text": nudge_text[:490],
            "language_code": tts_code,
            "model": "bulbul:v3",
            "speaker": "shubh",
            "output_audio_codec": "wav",
        }

        try:
            resp = await client.post(
                SARVAM_TTS_URL,
                headers={
                    "api-subscription-key": api_key,
                    "Content-Type": "application/json",
                },
                json=payload,
            )
        except httpx.HTTPError:
            return JSONResponse(
                status_code=502,
                content={
                    "error": "Could not reach Sarvam for the voice reminder.",
                    "nudge_text": nudge_text,
                    "fallback_note": fallback_note,
                },
            )

    if resp.status_code >= 400:
        return JSONResponse(
            status_code=502,
            content={
                "error": f"Could not speak the reminder: {extract_api_error(resp)}",
                "nudge_text": nudge_text,
                "fallback_note": fallback_note,
            },
        )

    try:
        body = resp.json()
        audios = body.get("audios") or []
        audio_b64 = audios[0]
        wav_bytes = base64.b64decode(audio_b64)
    except (ValueError, IndexError, KeyError, TypeError):
        return JSONResponse(
            status_code=502,
            content={
                "error": "Got an unclear sound reply from Sarvam.",
                "nudge_text": nudge_text,
                "fallback_note": fallback_note,
            },
        )

    return Response(
        content=wav_bytes,
        media_type="audio/wav",
        headers={
            "X-Nudge-Text": quote(nudge_text, safe=""),
            "X-Nudge-Language": tts_code,
            "X-Nudge-Translated": "true" if used_mayura else "false",
            "X-Nudge-Fallback": quote(fallback_note, safe=""),
            "Cache-Control": "no-store",
        },
    )
