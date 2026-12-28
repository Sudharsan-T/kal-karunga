# Kal Karunga — Judge Audit (Baseline `d81b415`)

**Audited:** 28 Dec 2026 (IST), ~11:37 AM  
**Reviewer lens:** Sarvam Year End hackathon judge spending 60 seconds on the live URL + repo + local run.  
**Submission deadline:** 29 Dec 2026 night IST.

---

## 60-Second Verdict

**Not winnable yet.** The core idea is memorable and culturally authentic (*speak Tanglish/Hinglish → spoken reminder in your Indian language*), and the three Sarvam APIs genuinely work live when tested. However, a judge opening the app today hits **a stale Render deploy, weak visible Sarvam proof, zero seed/demo data on fresh state, missing task management basics (delete/reopen/edit/filter), missing relative-time parsing for fast live demos, and no automated browser E2E proof.**

---

## Baseline Scorecard (Before Rework)

| Dimension | Score | Why (Tested Evidence) |
| :--- | :---: | :--- |
| **Problem clarity** | **6 / 10** | Hero says *"We say a task out loud and forget it later"*, which is relatable, but never sharpens **who** it is for, **why** English-only reminder apps fail code-mixed Indian speakers, or a concrete **before/after** comparison. |
| **Wow factor** | **5 / 10** | Nice idea, flat first impression: empty task list on fresh start, no sample tasks to click immediately, no relative-time demo trigger (`"in 10 seconds"` / `"in 2 min"` returns `found=False`), cannot switch a task's reminder language right on the card to demo Tamil → Hindi → Telugu live. |
| **Real flow completion** | **5 / 10** | Core create/snooze/done works, but **no delete**, **no reopen**, **no edit**, **no filter tabs**, **no clear-done** on the main FastAPI app (`DELETE /api/tasks/foo` → `404`, `POST /api/tasks/seed` → `404`). Fallback nudge text when key is missing is **not persisted** to disk, so reload loses it. |
| **Sponsor (Sarvam) proof** | **4 / 10** | All 3 Sarvam APIs pass live (`mayura:v1` 200 in 1556 ms, `bulbul:v3` 200 in 742 ms, `saaras:v4` 200 in 354 ms), **yet the UI only shows a tiny `"Voice ready"` pill and static footer text `"Saaras · Mayura · Bulbul"`.** There is **no `/api/health` (`404`)**, **no `/api/sarvam/status` (`404`)**, **no latency/model/last-call panel**, **no per-card provider badge**, and **no README API verification snippet.** |
| **Trust & reliability** | **5 / 10** | First hit to `https://kal-karunga.onrender.com/` returned **HTTP `502`** (cold wake). Second hit returned `200`, **but served an old inline-CSS green build** — `/static/styles.css` and `/static/app.js` both returned **`404`**. `test_app.py` does not test mocked Sarvam STT/Mayura/TTS success or failure paths, and there is no browser E2E test suite. |
| **UI & polish** | **6 / 10** | Local `static/` already uses the warm paper palette (cream/ink/olive/terracotta/amber), good typography (`Fraunces` + `DM Sans` + `JetBrains Mono`), and solid accessibility basics. Still uses subtle `radial-gradient` on `body` and `linear-gradient` shimmer on skeletons, lacks task filters, countdowns, keyboard save shortcut (`Cmd/Ctrl+Enter`), and live deployment is still on the old green theme. |
| **Overall** | **5.2 / 10** | **Promising prototype, weak hackathon submission.** Fixable in focused slices today. |

---

## Tested Works / Does-Not-Work Matrix

### Verified Working (28 Dec 2026)
- [x] `python test_time_words.py` — **17/17** passed (English, Hinglish, Tanglish, locatives `kaalaila`/`maalaila`/`iravula`, Devanagari/Tamil digits, negated `kal nahi`).
- [x] `python test_app.py` — **7/7** check groups passed (missing-key `503` fallback, static asset serving, legacy task enrichment, validation `400`/`404`, create → snooze → done lifecycle).
- [x] Live Sarvam **`mayura:v1`** (`https://api.sarvam.ai/translate`, `mode=modern-colloquial`, target `ta-IN`) — HTTP **200**, **1556 ms**, `translated_len=76`.
- [x] Live Sarvam **`bulbul:v3`** (`https://api.sarvam.ai/text-to-speech`, `speaker=shubh`, `hi-IN`) — HTTP **200**, **742 ms**, **105,414 bytes WAV**.
- [x] Live Sarvam **`saaras:v4`** (`https://api.sarvam.ai/speech-to-text`, `mode=codemix`, fed the generated WAV) — HTTP **200**, **354 ms**, transcript `'कल नहीं, अभी करना है। Call अम्मा।'` (`hi-IN`).
- [x] GitHub Pages backup `https://sudharsan-t.github.io/kal-karunga/` — HTTP **200** in `0.68 s`, serving split `docs/styles.css` + `docs/app.js`.
- [x] Secrets hygiene — `.env`, `data/tasks.json`, and `demo/` are untracked; `.env` and `data/tasks.json` are gitignored.

### Tested Broken / Missing (28 Dec 2026)
- [ ] **Render live deploy is stale & cold-502s:** First request to `https://kal-karunga.onrender.com/` returned **HTTP `502`**. After wake, `/` returned **HTTP `200`** with the old green `#164e37` inline-style build; `/static/styles.css` → **`404`**, `/static/app.js` → **`404`**. (`/api/config` returns `{"sarvam_configured":true,...}` so the key IS set on Render.)
- [ ] **No health or Sarvam telemetry endpoint:** `GET /api/health` → **`404`**, `GET /api/sarvam/status` → **`404`**. Judges cannot inspect provider, models, latency, or last-call outcome.
- [ ] **No per-card Sarvam provenance:** Task cards do not show whether audio came from `Sarvam Mayura + Bulbul` (with latency ms), `Sarvam Bulbul`, or `Browser fallback`.
- [ ] **No seed/demo data endpoint or button:** Fresh state is empty; `POST /api/tasks/seed` → **`404`**. Takes >30s for a judge to see value.
- [ ] **Incomplete task CRUD:** `DELETE /api/tasks/{id}` → **`404`**, no reopen for done tasks, no clear-done button on main app, no task filters (`All / Active / Due / Done`), no inline reminder-language switcher for instant multi-language demos.
- [ ] **No relative-time parsing for fast demos:** `POST /api/parse-time` with `"in 2 minutes call amma"` → `found=False`, `"10 min mein chai"` → `found=False`.
- [ ] **No upload size guard or shared HTTP telemetry:** `/api/transcribe` reads unbounded bytes into memory and logs zero latency/status history.
- [ ] **Unproven Sarvam success/failure paths in tests:** `test_app.py` only tests `get_sarvam_api_key() -> None` (missing key). Zero tests mock live STT/Translate/TTS payloads, Mayura fallback, or TTS 502 handling.
- [ ] **No automated browser E2E test or screenshots:** No Playwright smoke test checking 360px mobile + desktop layout, console errors, persistence across reload, or visual artifacts in README.
- [ ] **Minor UI/CSS polish gaps:** `body` has `radial-gradient` and `.skeleton-line` has `linear-gradient` shimmer; missing `Before / After` framing, missing `Cmd/Ctrl+Enter` save & `/` focus shortcuts, missing live due countdown, missing `README.md` Mermaid architecture diagram & exact Sarvam `curl` verification steps.

---

## Prioritized Fix Plan (Executed in Separate Commits & Pushed)

1. **Slice 1 — Judge Audit (`JUDGE.md`)** *(this commit)*
2. **Slice 2 — Backend, Sarvam Proof & Time-Word Parser:** Add `/api/health`, `/api/sarvam/status`, `/api/sarvam/verify`, call telemetry ring buffer (zero secrets), per-task provenance fields, `POST /api/tasks/seed`, `DELETE /api/tasks/{id}`, `POST /api/tasks/{id}/reopen`, `PATCH /api/tasks/{id}`, `POST /api/tasks/clear-done`, upload size guard, fallback persistence, and relative-time + afternoon parsing (`in 10 sec`, `in 2 min`, `10 min mein`, `5 nimishathula`, `dopahar`, `madhyanam`).
3. **Slice 3 — Warm-Paper UI Rework & Browser Demo Sync:** Sharpen hero pitch + proof metrics + compact Before/After strip, live Sarvam Engine Status panel with Verify button & recent call log, per-card provenance + language switcher + delete/reopen + due countdown, filter tabs + Clear done + empty-state seed button + `"Demo in 15s"` shortcut, keyboard shortcuts (`/` focus, `Cmd/Ctrl+Enter` save, `Esc` stop), flat warm-paper CSS (zero gradients), and sync `docs/` GitHub Pages backup.
4. **Slice 4 — Comprehensive Tests & Playwright E2E:** Expand `test_time_words.py` and `test_app.py` (covering mocked Sarvam STT/Mayura/TTS success, Mayura fallback, TTS failure, telemetry, CRUD, seed, upload guard), add `tests/e2e_playwright.mjs` (360px + 1280px, golden path + error path + reload persistence + console/overflow assertions), and capture clean screenshots into `docs/screenshots/`.
5. **Slice 5 — Winnable Docs, Pitch, CI & Deployment Hygiene:** Upgrade `README.md` (live URL first, 3-step try-it, exact Sarvam API calls + verification, Mermaid architecture diagram, screenshots, honest Render status), `SUBMISSION.md`, `DEMO_SCRIPT.md` (<3 min exact clicks), `render.yaml` (one-click/clear Render config), and `.github/workflows/checks.yml`.

---

## Re-Audit Scorecard (After Rework, 28 Dec 2026)

| Dimension | Before | After | Evidence |
| :--- | :---: | :---: | :--- |
| **Problem clarity** | 6 / 10 | **9 / 10** | Sharp hero (*"Say it in Tanglish. Hear it in your language."*), who/pain/outcome subtitle, proof strip (`3 live`, `12`, `1 phrase`, `Built-in`), and Before/After strip. |
| **Wow factor** | 5 / 10 | **8.5 / 10** | `Demo 15s` relative-time chip, `Load 3 sample tasks` CTA (<30s value), inline card language switcher (Tamil → Telugu → Hindi re-nudge on the spot). |
| **Real flow completion** | 5 / 10 | **9 / 10** | Full CRUD (`PATCH`, `DELETE`, `reopen`, `clear-done`, `seed`), filter tabs (`All/Active/Due/Done`), keyboard shortcuts (`/`, `Ctrl/Cmd+Enter`, `Esc`), fallback persisted across reload. Verified in Playwright E2E (desktop + 360px). |
| **Sponsor (Sarvam) proof** | 4 / 10 | **9.5 / 10** | Live **Sarvam AI Engine Status** panel, `/api/health`, `/api/sarvam/status`, `POST /api/sarvam/verify` (verified 3/3 OK live in `3548 ms`: `mayura:v1` 1603 ms, `bulbul:v3` 1554 ms, `saaras:v4` 369 ms), per-card provenance badges, README `curl` proof, zero secrets. |
| **Trust & reliability** | 5 / 10 | **8 / 10** | `25/25` parser checks, `12/12` API/Sarvam integration groups (incl. mocked STT/Mayura/TTS, fallback, 502, 10 MB guard, secret leak check), no-key + live Playwright E2E passed. **Remaining external risk:** Render live URL still needs manual redeploy from `main` (see below). |
| **UI & polish** | 6 / 10 | **9 / 10** | Flat warm-paper palette (`0` CSS gradients, `0` purple/blue), `0` horizontal overflow at `1280px` & `360px`, `0` console/page errors, crisp screenshots in `docs/screenshots/`. |
| **Overall** | **5.2 / 10** | **8.8 / 10** | **Winnable once Render redeploys `main`.** |

### Remaining Action Before Submission (Owner Only)
- **Trigger a manual deploy of `main` on Render** (`https://kal-karunga.onrender.com/`) and verify `/api/health` returns `200` with `sarvam_configured: true` and `/static/styles.css` returns `200` (not `404`).

