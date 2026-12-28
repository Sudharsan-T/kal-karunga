import base64
import json
import os
import tempfile
from pathlib import Path
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

import app as kk

FAKE_WAV = b"RIFF" + b"\x00" * 60
FAKE_KEY = "test-secret-do-not-leak"


class _FakeAsyncClient:
    """Deterministic httpx.AsyncClient mock that captures exact Sarvam calls."""

    def __init__(self, handler, *args, **kwargs):
        self._handler = handler

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, tb):
        return False

    async def post(self, url, **kwargs):
        return self._handler(url, kwargs)


def _mock_response(status_code: int, payload: dict) -> httpx.Response:
    return httpx.Response(status_code=status_code, json=payload)


def run_api_checks() -> None:
    orig_data_dir = kk.DATA_DIR
    orig_tasks_file = kk.TASKS_FILE
    orig_key = os.environ.pop("SARVAM_API_KEY", None)

    try:
        with tempfile.TemporaryDirectory() as tmp:
            kk.DATA_DIR = Path(tmp)
            kk.TASKS_FILE = kk.DATA_DIR / "tasks.json"
            kk.reset_telemetry()
            kk.reset_rate_limits()

            # --- Part A: No API key (honest fallback + CRUD + seed + telemetry) ---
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

                # 2. Health, config, and Sarvam status endpoints
                health = client.get("/api/health")
                assert health.status_code == 200
                h_data = health.json()
                assert h_data["status"] == "ok" and h_data["sarvam_configured"] is False
                assert "saaras:v4" in h_data["models"]

                cfg = client.get("/api/config").json()
                assert cfg["sarvam_configured"] is False
                assert len(cfg["languages"]) == 12
                assert any(l["key"] == "ta" and l["code"] == "ta-IN" for l in cfg["languages"])

                st = client.get("/api/sarvam/status").json()
                assert st["configured"] is False and st["mode"] == "browser-fallback"
                assert len(st["models"]) == 3

                verify = client.post("/api/sarvam/verify").json()
                assert verify["ok"] is False and verify["mode"] == "browser-fallback"

                # 3. Parse-time understands Tanglish locative + relative duration
                p1 = client.post("/api/parse-time", json={"text": "naalaiku kaalaila amma ku call pannanum"}).json()
                assert p1["found"] is True and p1["due_at"].endswith("T09:00Z") and p1["due_at_local"].endswith("T09:00")
                p2 = client.post("/api/parse-time", json={"text": "call amma in 15 seconds"}).json()
                assert p2["found"] is True and p2["relative"] is True

                # 4. Seed idempotency
                s1 = client.post("/api/tasks/seed").json()
                assert s1["added"] == 3 and len(s1["tasks"]) == 3
                s2 = client.post("/api/tasks/seed").json()
                assert s2["added"] == 0 and len(s2["tasks"]) == 3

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
                assert len(listed) == 1 and listed[0]["reminder_language"] == "tanglish"

                # 6. Validation errors
                assert client.post("/api/tasks", json={"text": "gym", "due_at": "not-a-date"}).status_code == 400
                assert client.post("/api/tasks", json={"text": "   ", "due_at": "2026-12-29T18:00"}).status_code == 400
                assert client.post("/api/tasks/doesnotexist/done").status_code == 404
                assert client.delete("/api/tasks/doesnotexist").status_code == 404

                # 7. Full lifecycle without key: create -> 503 fallback persisted -> patch -> snooze -> done -> reopen -> clear-done -> delete
                created = client.post(
                    "/api/tasks",
                    json={"text": "kal shaam gym jana hai", "due_at": "2026-12-29T18:00", "reminder_language": "ta"},
                )
                assert created.status_code == 201
                tid = created.json()["id"]

                tr = client.post("/api/transcribe", files={"file": ("note.webm", b"abc", "audio/webm")})
                assert tr.status_code == 503 and "SARVAM_API_KEY" in tr.json()["error"]

                nudge = client.post(f"/api/tasks/{tid}/nudge")
                assert nudge.status_code == 503
                assert nudge.json()["provider"] == "browser-fallback"
                # Fallback persisted on reload
                reloaded = next(t for t in client.get("/api/tasks").json() if t["id"] == tid)
                assert reloaded["last_nudge_provider"] == "browser-fallback"
                assert "kal shaam gym jana hai" in reloaded["last_nudge_text"]

                patched = client.patch(f"/api/tasks/{tid}", json={"reminder_language": "te"})
                assert patched.status_code == 200 and patched.json()["reminder_language"] == "te"

                snoozed = client.post(f"/api/tasks/{tid}/snooze").json()
                assert snoozed["snooze_count"] == 1 and snoozed["due_at"] == "2026-12-29T18:10Z"
                assert snoozed["last_nudge_text"] == "" and snoozed["nudge_version"] >= 1

                assert client.post(f"/api/tasks/{tid}/done").json()["done"] is True
                assert client.post(f"/api/tasks/{tid}/reopen").json()["done"] is False
                assert client.post(f"/api/tasks/{tid}/done").json()["done"] is True
                assert client.post("/api/tasks/clear-done").json()["removed"] == 1
                assert client.delete("/api/tasks/legacy1").json()["deleted"] is True

            # --- Part B: Mocked Live Sarvam API Paths (STT, Mayura, Bulbul, Fallback, Error, Verify, Size Guard) ---
            kk.reset_telemetry()
            kk.reset_rate_limits()
            captured_calls: list[tuple[str, dict]] = []

            def happy_handler(url: str, kwargs: dict) -> httpx.Response:
                captured_calls.append((url, kwargs))
                assert kwargs["headers"]["api-subscription-key"] == FAKE_KEY
                if url == kk.SARVAM_STT_URL:
                    assert kwargs["data"] == {"model": "saaras:v4", "mode": "codemix"}
                    return _mock_response(200, {"transcript": "naalaiku kaalaila amma ku call", "language_code": "ta-IN"})
                if url == kk.SARVAM_TRANSLATE_URL:
                    assert kwargs["json"]["model"] == "mayura:v1"
                    assert kwargs["json"]["mode"] == "modern-colloquial"
                    return _mock_response(200, {"translated_text": "நாளைக்கு அம்மாவுக்கு கால் பண்ணுங்க!"})
                if url == kk.SARVAM_TTS_URL:
                    assert kwargs["json"]["model"] == "bulbul:v3"
                    assert kwargs["json"]["speaker"] == "shubh"
                    return _mock_response(200, {"audios": [base64.b64encode(FAKE_WAV).decode()]})
                raise AssertionError(f"Unexpected URL: {url}")

            with (
                patch.object(kk, "get_sarvam_api_key", return_value=FAKE_KEY),
                patch.object(kk.httpx, "AsyncClient", lambda *a, **kw: _FakeAsyncClient(happy_handler)),
            ):
                client = TestClient(kk.app)

                # 8. Upload guard (empty & >10MB)
                assert client.post("/api/transcribe", files={"file": ("e.webm", b"", "audio/webm")}).status_code == 400
                big = b"x" * (kk.MAX_AUDIO_BYTES + 1)
                assert client.post("/api/transcribe", files={"file": ("big.webm", big, "audio/webm")}).status_code == 413

                # 9. Happy STT -> create -> Mayura + Bulbul nudge -> provenance + headers
                tr_ok = client.post("/api/transcribe", files={"file": ("v.webm", b"audio123", "audio/webm")})
                assert tr_ok.status_code == 200
                tr_j = tr_ok.json()
                assert tr_j["model"] == "saaras:v4" and tr_j["language_code"] == "ta-IN"

                t_live = client.post(
                    "/api/tasks",
                    json={"text": tr_j["transcript"], "due_at": "2026-12-29T09:00", "reminder_language": "ta"},
                ).json()
                n_ok = client.post(f"/api/tasks/{t_live['id']}/nudge")
                assert n_ok.status_code == 200
                assert n_ok.content == FAKE_WAV
                assert n_ok.headers["X-Nudge-Provider"] == "sarvam"
                assert n_ok.headers["X-Nudge-Models"] == "mayura:v1,bulbul:v3"
                assert n_ok.headers["X-Nudge-Translated"] == "true"

                saved_live = next(t for t in client.get("/api/tasks").json() if t["id"] == t_live["id"])
                assert saved_live["last_nudge_provider"] == "sarvam"
                assert saved_live["last_nudge_models"] == ["mayura:v1", "bulbul:v3"]

                # 10. Verify endpoint runs live 3-stage probe and never leaks API key
                ver_ok = client.post("/api/sarvam/verify")
                assert ver_ok.status_code == 200
                vj = ver_ok.json()
                assert vj["ok"] is True and len(vj["checks"]) == 3
                assert FAKE_KEY not in json.dumps(vj)

            # 11. Mayura failure falls back cleanly to Hinglish/Tanglish + Bulbul still plays
            def mayura_fail_handler(url: str, kwargs: dict) -> httpx.Response:
                if url == kk.SARVAM_TRANSLATE_URL:
                    return _mock_response(500, {"error": "temporarily unavailable"})
                if url == kk.SARVAM_TTS_URL:
                    return _mock_response(200, {"audios": [base64.b64encode(FAKE_WAV).decode()]})
                raise AssertionError(url)

            with (
                patch.object(kk, "get_sarvam_api_key", return_value=FAKE_KEY),
                patch.object(kk.httpx, "AsyncClient", lambda *a, **kw: _FakeAsyncClient(mayura_fail_handler)),
            ):
                client = TestClient(kk.app)
                n_fb = client.post(f"/api/tasks/{t_live['id']}/nudge")
                assert n_fb.status_code == 200
                assert n_fb.headers["X-Nudge-Translated"] == "false"
                assert n_fb.headers["X-Nudge-Models"] == "bulbul:v3"
                assert "Tamil" in n_fb.headers["X-Nudge-Fallback"]

            # 12. TTS failure returns honest 502 with reminder text preserved
            def tts_fail_handler(url: str, kwargs: dict) -> httpx.Response:
                if url == kk.SARVAM_TRANSLATE_URL:
                    return _mock_response(200, {"translated_text": "Tamil text"})
                if url == kk.SARVAM_TTS_URL:
                    return _mock_response(502, {"error": "upstream down"})
                raise AssertionError(url)

            with (
                patch.object(kk, "get_sarvam_api_key", return_value=FAKE_KEY),
                patch.object(kk.httpx, "AsyncClient", lambda *a, **kw: _FakeAsyncClient(tts_fail_handler)),
            ):
                client = TestClient(kk.app)
                n_err = client.post(f"/api/tasks/{t_live['id']}/nudge")
                assert n_err.status_code == 502
                assert n_err.json()["nudge_text"] == "Tamil text"

            # Final telemetry integrity check (no secret anywhere)
            final_status = TestClient(kk.app).get("/api/sarvam/status").json()
            assert final_status["metrics"]["total_calls"] >= 8
            assert final_status["metrics"]["ok_calls"] >= 6
            assert final_status["metrics"]["error_calls"] >= 2
            assert FAKE_KEY not in json.dumps(final_status)

            # 13. Security regression checks (headers, CORS/Origin, rate limits, redaction, sanitization)
            sec_client = TestClient(kk.app)
            head_res = sec_client.head("/")
            assert head_res.status_code == 200, f"HEAD / returned {head_res.status_code}"

            idx_res = sec_client.get("/", headers={"x-forwarded-proto": "https"})
            assert idx_res.status_code == 200
            assert "frame-ancestors 'none'" in idx_res.headers.get("content-security-policy", "")
            assert idx_res.headers.get("x-frame-options") == "DENY"
            assert idx_res.headers.get("x-content-type-options") == "nosniff"
            assert idx_res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
            assert "microphone=(self)" in idx_res.headers.get("permissions-policy", "")
            assert "max-age=31536000" in idx_res.headers.get("strict-transport-security", "")

            api_res = sec_client.get("/api/health")
            assert api_res.headers.get("cache-control") == "no-store"

            bad_origin = sec_client.post(
                "/api/tasks/seed", headers={"origin": "https://evil.example"}
            )
            assert bad_origin.status_code == 403, f"Cross-origin POST expected 403, got {bad_origin.status_code}"

            # Secret redaction check
            with patch.object(kk, "get_sarvam_api_key", return_value=FAKE_KEY):
                redacted = kk._redact_secrets(
                    f"oops key={FAKE_KEY} Bearer abcdefghijklmnop sk-1234567890abcdef"
                )
                assert FAKE_KEY not in redacted
                assert "abcdefghijklmnop" not in redacted
                assert "1234567890abcdef" not in redacted

            # Filename + MIME sanitization check
            assert kk._sanitize_audio_filename("../../etc/passwd") == "passwd"
            assert kk._sanitize_audio_filename("a/b/voice note!@#.webm") == "voice_note_.webm"
            assert kk._sanitize_audio_content_type("text/html") == "audio/webm"
            assert kk._sanitize_audio_content_type("audio/ogg; codecs=opus") == "audio/ogg"

            # Upstream error detail not leaked verbatim on 502
            def leaky_tts_handler(url, kwargs):
                if url == kk.SARVAM_TRANSLATE_URL:
                    return _mock_response(200, {"translated_text": "Tamil text"})
                return _mock_response(500, {"error": f"upstream secret {FAKE_KEY}"})

            with (
                patch.object(kk, "get_sarvam_api_key", return_value=FAKE_KEY),
                patch.object(kk.httpx, "AsyncClient", lambda *a, **kw: _FakeAsyncClient(leaky_tts_handler)),
            ):
                leak_res = sec_client.post(f"/api/tasks/{t_live['id']}/nudge")
                assert leak_res.status_code == 502
                assert FAKE_KEY not in leak_res.text

            # Rate limiting check on /api/sarvam/verify
            kk.reset_rate_limits()
            with patch.object(kk, "get_sarvam_api_key", return_value=None):
                limit = kk.RATE_LIMITS["verify"][0]
                for _ in range(limit):
                    r = sec_client.post("/api/sarvam/verify")
                    assert r.status_code == 200
                r_429 = sec_client.post("/api/sarvam/verify")
                assert r_429.status_code == 429, f"Expected 429 after {limit} verify calls, got {r_429.status_code}"
                assert int(r_429.headers.get("retry-after", "0")) >= 1

            # 14. Timezone consistency (America/New_York & UTC, canonical UTC 'Z' storage)
            kk.reset_rate_limits()
            ny_parse = sec_client.post(
                "/api/parse-time",
                json={"text": "kal shaam 6 baje gym", "timezone": "America/New_York"},
            )
            assert ny_parse.status_code == 200
            ny_p = ny_parse.json()
            assert ny_p["timezone"] == "America/New_York"
            assert ny_p["due_at_local"].endswith("T18:00"), ny_p
            assert ny_p["due_at"].endswith("T23:00Z"), ny_p

            tz_task_res = sec_client.post(
                "/api/tasks",
                json={
                    "text": "Call Amma NY test",
                    "due_at": "2027-01-15T23:00Z",  # 6:00 PM EST in America/New_York
                    "timezone": "America/New_York",
                    "reminder_language": "tanglish",
                    "nag_level": "gentle",
                },
            )
            assert tz_task_res.status_code == 201, tz_task_res.text
            tz_task = tz_task_res.json()
            assert tz_task["due_at"] == "2027-01-15T23:00Z"
            assert tz_task["timezone"] == "America/New_York"
            assert tz_task["nag_level"] == "gentle"
            # Spoken reminder time MUST render in America/New_York (6:00 PM), NOT UTC (11:00 PM) or IST!
            ny_spoken = kk.format_due_for_speech(tz_task["due_at"], "America/New_York")
            utc_spoken = kk.format_due_for_speech(tz_task["due_at"], "UTC")
            assert "6:00 PM" in ny_spoken, f"Expected 6:00 PM NY speech, got {ny_spoken!r}"
            assert "11:00 PM" in utc_spoken, f"Expected 11:00 PM UTC speech, got {utc_spoken!r}"

            # 15. Stale spoken invalidation after snooze (must regenerate for new due_at!)
            captured_mayura: list[str] = []
            captured_tts: list[dict] = []

            def tracking_sarvam_handler(url, kwargs):
                if url == kk.SARVAM_TRANSLATE_URL:
                    src = kwargs["json"]["input"]
                    captured_mayura.append(src)
                    return _mock_response(200, {"translated_text": f"TA::{src}"})
                if url == kk.SARVAM_TTS_URL:
                    body = kwargs["json"]
                    captured_tts.append(body)
                    return _mock_response(200, {"audios": [base64.b64encode(FAKE_WAV).decode()]})
                raise AssertionError(f"Unexpected URL: {url}")

            ta_task = sec_client.post(
                "/api/tasks",
                json={
                    "text": "Drink water",
                    "due_at": "2027-01-15T23:00Z",  # 6:00 PM EST
                    "timezone": "America/New_York",
                    "reminder_language": "ta",
                    "nag_level": "gentle",
                },
            ).json()

            with (
                patch.object(kk, "get_sarvam_api_key", return_value=FAKE_KEY),
                patch.object(kk.httpx, "AsyncClient", lambda *a, **kw: _FakeAsyncClient(tracking_sarvam_handler)),
            ):
                n1 = sec_client.post(f"/api/tasks/{ta_task['id']}/nudge", json={"timezone": "America/New_York"})
                assert n1.status_code == 200
                assert "6:00 PM" in captured_mayura[-1], captured_mayura[-1]
                assert "Gentle reminder" in captured_mayura[-1], captured_mayura[-1]
                assert captured_tts[-1]["pace"] == 0.92
                assert n1.headers.get("x-nudge-nag-level") == "gentle"
                assert n1.headers.get("x-nudge-due-at") == "2027-01-15T23:00Z"

                # Snooze +10m -> MUST clear stale spoken text & bump nudge_version
                snz = sec_client.post(
                    f"/api/tasks/{ta_task['id']}/snooze",
                    json={"timezone": "America/New_York"},
                ).json()
                assert snz["due_at"] == "2027-01-15T23:10Z", snz
                assert snz["last_nudge_text"] == "", f"Stale spoken text was not cleared on snooze: {snz['last_nudge_text']!r}"
                assert snz["nudge_version"] == 1
                assert snz["spoken_stale"] is False

                # Re-nudge after snooze -> MUST regenerate Mayura & Bulbul with NEW time (6:10 PM)
                n2 = sec_client.post(f"/api/tasks/{ta_task['id']}/nudge", json={"timezone": "America/New_York"})
                assert n2.status_code == 200
                assert "6:10 PM" in captured_mayura[-1], captured_mayura[-1]
                assert "6:00 PM" not in captured_mayura[-1], captured_mayura[-1]
                assert n2.headers.get("x-nudge-due-at") == "2027-01-15T23:10Z"
                assert n2.headers.get("x-nudge-version") == "1"

                # 16. Real backend Nag Level differences (firm & full) + invalid rejected with 400
                n_firm = sec_client.post(
                    f"/api/tasks/{ta_task['id']}/nudge",
                    json={"timezone": "America/New_York", "nag_level": "firm"},
                )
                assert n_firm.status_code == 200
                assert "Do not delay" in captured_mayura[-1], captured_mayura[-1]
                assert captured_tts[-1]["pace"] == 1.0
                assert n_firm.headers.get("x-nudge-nag-level") == "firm"

                n_full = sec_client.post(
                    f"/api/tasks/{ta_task['id']}/nudge",
                    json={"timezone": "America/New_York", "nag_level": "full"},
                )
                assert n_full.status_code == 200
                assert "Urgent alert!" in captured_mayura[-1], captured_mayura[-1]
                assert captured_tts[-1]["pace"] == 1.12
                assert n_full.headers.get("x-nudge-nag-level") == "full"

                bad_nag_create = sec_client.post(
                    "/api/tasks",
                    json={
                        "text": "Invalid nag test",
                        "due_at": "2027-01-15T23:00Z",
                        "nag_level": "nuclear",
                    },
                )
                assert bad_nag_create.status_code == 400

                bad_nag_nudge = sec_client.post(
                    f"/api/tasks/{ta_task['id']}/nudge",
                    json={"nag_level": "scream"},
                )
                assert bad_nag_nudge.status_code == 400

        print("All 16 API, Sarvam, security, timezone, snooze-invalidation & nag check groups passed.")
    finally:
        kk.DATA_DIR = orig_data_dir
        kk.TASKS_FILE = orig_tasks_file
        if orig_key is not None:
            os.environ["SARVAM_API_KEY"] = orig_key


if __name__ == "__main__":
    run_api_checks()
