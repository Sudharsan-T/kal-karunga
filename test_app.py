import json
import os
import tempfile
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

import app as kk


def run_api_checks() -> None:
    orig_data_dir = kk.DATA_DIR
    orig_tasks_file = kk.TASKS_FILE
    orig_key = os.environ.pop("SARVAM_API_KEY", None)

    try:
        with tempfile.TemporaryDirectory() as tmp:
            kk.DATA_DIR = Path(tmp)
            kk.TASKS_FILE = kk.DATA_DIR / "tasks.json"

            with patch.object(kk, "get_sarvam_api_key", return_value=None):
                client = TestClient(kk.app)

                # 1. HTML shell and split static assets serve cleanly
                for path, needle in [
                    ("/", "Kal Karunga"),
                    ("/static/styles.css", "--bg:"),
                    ("/static/app.js", "detectTimeWords"),
                ]:
                    res = client.get(path)
                    assert res.status_code == 200, f"GET {path} returned {res.status_code}"
                    assert needle in res.text, f"GET {path} missing {needle!r}"

                # 2. Config reports missing key honestly with 12 languages
                cfg = client.get("/api/config")
                assert cfg.status_code == 200
                cfg_data = cfg.json()
                assert cfg_data["sarvam_configured"] is False
                assert len(cfg_data["languages"]) == 12
                assert any(lang["key"] == "ta" and lang["code"] == "ta-IN" for lang in cfg_data["languages"])

                # 3. Parse-time understands Tanglish locative forms too
                parsed = client.post("/api/parse-time", json={"text": "naalaiku kaalaila amma ku call pannanum"})
                assert parsed.status_code == 200
                p_data = parsed.json()
                assert p_data["found"] is True
                assert p_data["period"] == "morning"
                assert p_data["due_at"].endswith("T09:00")

                # 4. Empty task list
                assert client.get("/api/tasks").json() == []

                # 5. Legacy task compatibility (no reminder_language saved)
                legacy = [
                    {
                        "id": "legacy1",
                        "text": "நாளைக்கு காலை call amma",
                        "due_at": "2026-12-29T09:00",
                        "done": False,
                        "snooze_count": 0,
                    }
                ]
                kk.TASKS_FILE.write_text(json.dumps(legacy, ensure_ascii=False), encoding="utf-8")
                listed = client.get("/api/tasks").json()
                assert len(listed) == 1
                assert listed[0]["reminder_language"] == "tanglish"
                assert listed[0]["reminder_language_label"] == "Tanglish"

                # 6. Validation errors
                bad_time = client.post("/api/tasks", json={"text": "gym", "due_at": "not-a-date"})
                assert bad_time.status_code == 400
                blank_text = client.post("/api/tasks", json={"text": "   ", "due_at": "2026-12-29T18:00"})
                assert blank_text.status_code == 400
                missing_task = client.post("/api/tasks/doesnotexist/done")
                assert missing_task.status_code == 404

                # 7. Create -> graceful 503 nudge fallback -> snooze -> done lifecycle
                created = client.post(
                    "/api/tasks",
                    json={
                        "text": "kal shaam gym jana hai",
                        "due_at": "2026-12-29T18:00",
                        "reminder_language": "ta",
                    },
                )
                assert created.status_code == 201
                task = created.json()
                task_id = task["id"]
                assert task["reminder_language"] == "ta"
                assert task["reminder_language_label"] == "Tamil"

                tr = client.post("/api/transcribe", files={"file": ("note.webm", b"abc", "audio/webm")})
                assert tr.status_code == 503
                assert "SARVAM_API_KEY" in tr.json()["error"]

                nudge = client.post(f"/api/tasks/{task_id}/nudge")
                assert nudge.status_code == 503
                nudge_data = nudge.json()
                assert "nudge_text" in nudge_data and "kal shaam gym jana hai" in nudge_data["nudge_text"]

                snoozed = client.post(f"/api/tasks/{task_id}/snooze")
                assert snoozed.status_code == 200
                assert snoozed.json()["snooze_count"] == 1
                assert snoozed.json()["due_at"] == "2026-12-29T18:10"

                done = client.post(f"/api/tasks/{task_id}/done")
                assert done.status_code == 200
                assert done.json()["done"] is True

        print("All 7 API integration check groups passed.")
    finally:
        kk.DATA_DIR = orig_data_dir
        kk.TASKS_FILE = orig_tasks_file
        if orig_key is not None:
            os.environ["SARVAM_API_KEY"] = orig_key


if __name__ == "__main__":
    run_api_checks()
