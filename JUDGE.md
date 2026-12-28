# Kal Karunga — Strict Judge Audit & Scorecard

**Updated:** 28 Dec 2026 (post-v5 identity, security hardening, and 5 judge-gap fixes)
**Reviewer lens:** Strict Sarvam Year End hackathon judge optimizing for #1 prize.

---

## Before vs After Judge Scorecard

| Criterion | Baseline (`d81b415`) | Rework (`9e82e5b`/`84160cb`) | **Current v5** | Honest Evidence / Gap Status |
| :--- | :---: | :---: | :---: | :--- |
| **Sarvam API depth & authenticity** | 4.0 / 10 | 8.5 / 10 | **9.3 / 10** | Uses all 3 APIs meaningfully: `saaras:v4` (`codemix` STT), `mayura:v1` (`modern-colloquial` across 10 Indic languages), `bulbul:v3` (`shubh` WAV with dynamic `pace` per `nag_level`). Live `/api/health`, `/api/sarvam/status`, `POST /api/sarvam/verify` probe + per-card provenance headers (`X-Nudge-*`). Honest browser-fallback when key missing. |
| **Product usefulness & differentiation** | 5.5 / 10 | 8.2 / 10 | **9.2 / 10** | Own **Voice Alarm Dial** identity (zero BrainArcade clone traits): live 24H clock ring with center mic & due-time pins, front-and-center 12-option Language Rail, real backend Nag Levels (`Gentle`/`Firm`/`Full Nag`), real-data Done Streak, snooze regeneration, Full CRUD. |
| **Timezone & time-parsing edge cases** | 5.5 / 10 | 5.5 / 10 | **9.2 / 10** | Fixed: browser IANA timezone → canonical UTC `Z` storage (`zoneinfo` stdlib, zero hardcoded IST). Verified across `America/New_York`, `UTC`, and `27/27` parser checks (Devanagari/Tamil digits, negated `kal nahi`, relative `in 15s` / `5 nimishathula`). |
| **Demo reliability & error states** | 5.0 / 10 | 7.8 / 10 | **8.7 / 10** | Clear empty/loading/error states, optimistic rollback, Mayura failure fallback, mic/upload guards (10 MB + MIME allowlist), rate limits (`429`), honest browser fallback. **Remaining external risk:** Render free-tier cold start (~30–60s) and manual deploy required after each push to `main`. |
| **Language coverage honesty** | 6.5 / 10 | 7.0 / 10 | **9.5 / 10** | Explicitly distinguishes **10 translated Indian languages** (`mayura:v1`, incl. `od-IN`) from **2 code-mixed pass-through modes** (`Tanglish` & `Hinglish`), synced two-way between Language Rail, `<select>`, `localStorage`, task payload, and Bulbul TTS. |
| **Accessibility & mobile (360/375px)** | 6.0 / 10 | 7.5 / 10 | **9.2 / 10** | Skip link, focus-visible rings, keyboard shortcuts (`/`, `Ctrl/Cmd+Enter`, `Esc`), `aria-live`, `prefers-reduced-motion`, **bounding-box-audited 0 overlap** on 24H ring labels/pins/mic at `375×812` & `360×800`, `0px` horizontal overflow. |
| **Security hygiene** | 5.5 / 10 | 9.0 / 10 | **9.2 / 10** | CSP (`frame-ancestors 'none'`), `X-Frame-Options: DENY`, `HSTS`, `nosniff`, `Permissions-Policy: microphone=(self)`, `Cache-Control: no-store` on `/api/*`, explicit CORS allowlist + `403` cross-origin POST guard, per-IP rate limiting (`429`), upload filename/MIME sanitization, `_redact_secrets()`, global `500` handler, zero `innerHTML` sinks, zero secrets in git history. |
| **Truthfulness of claims & docs** | 6.0 / 10 | 7.5 / 10 | **9.5 / 10** | Zero fabricated users/metrics/streaks (`Done Streak` counts only real saved tasks), `SUBMISSION.md` separates real vs fallback vs mocked tests honestly, `TONE PREVIEW` removed once Nag went real end-to-end, `docs/` GitHub Pages clearly labelled as earlier standalone backup. |
| **First-60-seconds impression** | 5.5 / 10 | 8.5 / 10 | **9.3 / 10** | Complete 24H Voice Alarm Dial, streak, nag meter, and CTAs sit cleanly above the fold at `1280×800`. |
| **Overall (predicted)** | **5.2 / 10** | **7.9 / 10** | **9.2 / 10** | **All critical code gaps closed; deploy new commit to Render and record live-audio video for max judge score.** |

---

## Remaining Items (Nice-to-Have / External Only)
- **External — Render manual deploy:** Trigger manual deploy on `https://dashboard.render.com` so `kal-karunga.onrender.com` serves the latest `main` commit (and keep warm before judging).
- **External — Live voiceover video:** Record a real mic + Bulbul audible take using `DEMO_SCRIPT.md` and upload to GitHub Releases.
- **Nice-to-have — Multi-user auth & persistent DB:** Hackathon demo shares one `data/tasks.json` (protected by rate limits + `MAX_TASKS=200`).
- **Nice-to-have — Push notifications / service worker:** Auto-play currently requires the tab to remain open.
- **Nice-to-have — Sync `docs/` GitHub Pages backup & `pip-audit` CI job:** Keep Pages clearly labelled as the earlier standalone zero-key demo until unified.
