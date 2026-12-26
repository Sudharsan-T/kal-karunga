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
from pydantic import BaseModel, Field

from time_words import parse_time_words

BASE_DIR = Path(__file__).resolve().parent
STATIC_INDEX = BASE_DIR / "static" / "index.html"
DATA_DIR = BASE_DIR / "data"
TASKS_FILE = DATA_DIR / "tasks.json"

load_dotenv(BASE_DIR / ".env")

SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text"
SARVAM_TTS_URL = "https://api.sarvam.ai/text-to-speech"
ALLOWED_TTS_LANGUAGES = {"hi-IN", "ta-IN"}

_tasks_lock = threading.Lock()

app = FastAPI(title="Kal Karunga", description="Stop procrastinating with Sarvam voice nudges.")


class TaskCreate(BaseModel):
    text: str = Field(..., min_length=1, max_length=300)
    due_at: str = Field(..., description="Local time for the task")
    language_code: str | None = Field(default="hi-IN")


class TimeParseRequest(BaseModel):
    text: str = Field(default="", max_length=500)


def format_due_iso(dt: datetime) -> str:
    if dt.second != 0:
        return dt.strftime("%Y-%m-%dT%H:%M:%S")
    return dt.strftime("%Y-%m-%dT%H:%M")


def get_sarvam_api_key() -> str | None:
    key = os.getenv("SARVAM_API_KEY", "").strip()
    return key or None


def normalize_language_code(value: str | None, text: str = "") -> str:
    """Use hi-IN for Hinglish by default; switch to ta-IN for Tanglish/Tamil."""
    if value and value.strip().lower().startswith("ta"):
        return "ta-IN"
    if any("\u0b80" <= ch <= "\u0bff" for ch in text):
        return "ta-IN"
    if value in ALLOWED_TTS_LANGUAGES:
        return value
    return "hi-IN"


def parse_due_datetime(raw: str) -> datetime:
    cleaned = raw.strip()
    if cleaned.endswith("Z"):
        cleaned = cleaned[:-1]
    try:
        dt = datetime.fromisoformat(cleaned)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid due time format.") from exc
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


def build_nudge_text(task: dict[str, Any]) -> tuple[str, str]:
    lang = normalize_language_code(task.get("language_code"), task.get("text", ""))
    text = task["text"].strip()
    due_label = format_due_for_speech(task["due_at"])
    if lang == "ta-IN":
        nudge = f"Nalaiku illa, ippo pannanum! {text}, due {due_label}. Start pannunga!"
    else:
        nudge = f"Arre yaar, kal nahi, abhi karna hai! {text}, due {due_label}. Chalo shuru karo!"
    return nudge[:480], lang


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
    return f"Sarvam API returned HTTP {resp.status_code}."


@app.get("/")
async def index() -> FileResponse:
    return FileResponse(STATIC_INDEX)


@app.get("/api/config")
async def config() -> dict[str, bool]:
    return {"sarvam_configured": get_sarvam_api_key() is not None}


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
                    "SARVAM_API_KEY is not configured in .env. "
                    "Add it locally and restart, or type your task manually."
                )
            },
        )

    audio_bytes = await file.read()
    if not audio_bytes:
        return JSONResponse(status_code=400, content={"error": "Recorded audio is empty."})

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
            content={"error": "Could not reach Sarvam STT service. Please try again or type manually."},
        )

    if resp.status_code >= 400:
        return JSONResponse(
            status_code=502,
            content={"error": f"Transcription failed: {extract_api_error(resp)}"},
        )

    try:
        payload = resp.json()
    except ValueError:
        return JSONResponse(
            status_code=502,
            content={"error": "Unexpected response from Sarvam STT service."},
        )

    transcript = str(payload.get("transcript") or "").strip()
    if not transcript:
        return JSONResponse(
            status_code=422,
            content={"error": "No speech detected. Try speaking closer to the mic or type manually."},
        )

    detected_lang = payload.get("language_code")
    language_code = normalize_language_code(
        str(detected_lang) if detected_lang else None,
        transcript,
    )
    return JSONResponse(
        content={
            "transcript": transcript,
            "language_code": language_code,
        }
    )


@app.get("/api/tasks")
async def list_tasks() -> list[dict[str, Any]]:
    with _tasks_lock:
        return sort_tasks(load_tasks())


@app.post("/api/tasks", status_code=201)
async def create_task(body: TaskCreate) -> dict[str, Any]:
    text = body.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Task text cannot be empty.")

    due_dt = parse_due_datetime(body.due_at)
    due_iso = format_due_iso(due_dt)
    now_iso = datetime.now().isoformat(timespec="seconds")

    task = {
        "id": uuid.uuid4().hex[:10],
        "text": text,
        "due_at": due_iso,
        "language_code": normalize_language_code(body.language_code, text),
        "done": False,
        "snooze_count": 0,
        "created_at": now_iso,
        "updated_at": now_iso,
    }

    with _tasks_lock:
        tasks = load_tasks()
        tasks.append(task)
        save_tasks(tasks)

    return task


@app.post("/api/tasks/{task_id}/done")
async def mark_done(task_id: str) -> dict[str, Any]:
    with _tasks_lock:
        tasks = load_tasks()
        for task in tasks:
            if task.get("id") == task_id:
                task["done"] = True
                task["updated_at"] = datetime.now().isoformat(timespec="seconds")
                save_tasks(tasks)
                return task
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
                return task
    raise HTTPException(status_code=404, detail="Task not found.")


@app.post("/api/tasks/{task_id}/nudge")
async def nudge_task(task_id: str) -> Response:
    with _tasks_lock:
        tasks = load_tasks()
        task = next((t for t in tasks if t.get("id") == task_id), None)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")

    nudge_text, language_code = build_nudge_text(task)

    api_key = get_sarvam_api_key()
    if not api_key:
        return JSONResponse(
            status_code=503,
            content={
                "error": (
                    "SARVAM_API_KEY is not configured in .env. "
                    "Add it locally and restart to play voice nudges."
                ),
                "nudge_text": nudge_text,
            },
        )

    payload = {
        "text": nudge_text,
        "language_code": language_code,
        "model": "bulbul:v3",
        "speaker": "shubh",
        "output_audio_codec": "wav",
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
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
                "error": "Could not reach Sarvam TTS service.",
                "nudge_text": nudge_text,
            },
        )

    if resp.status_code >= 400:
        return JSONResponse(
            status_code=502,
            content={
                "error": f"Voice nudge failed: {extract_api_error(resp)}",
                "nudge_text": nudge_text,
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
                "error": "Unexpected audio response from Sarvam TTS service.",
                "nudge_text": nudge_text,
            },
        )

    return Response(
        content=wav_bytes,
        media_type="audio/wav",
        headers={
            "X-Nudge-Text": quote(nudge_text, safe=""),
            "X-Nudge-Language": language_code,
            "Cache-Control": "no-store",
        },
    )
