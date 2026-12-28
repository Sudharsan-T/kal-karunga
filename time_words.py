from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone
from typing import Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


def resolve_timezone(tz_name: str | None) -> tuple[ZoneInfo, str]:
    """Validate an IANA timezone name; default safely to UTC (never hardcode IST)."""
    raw = (tz_name or "").strip()
    if raw:
        try:
            return ZoneInfo(raw), raw
        except (ZoneInfoNotFoundError, ValueError, KeyError):
            pass
    return ZoneInfo("UTC"), "UTC"

# Simple word maps for English, Hinglish, and Tanglish spoken numbers (1 to 12)
NUMBER_WORDS: dict[str, int] = {
    # English
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
    "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11, "twelve": 12,
    # Hinglish
    "ek": 1, "do": 2, "teen": 3, "char": 4, "chaar": 4, "paanch": 5, "panch": 5,
    "chhe": 6, "chhah": 6, "che": 6, "saat": 7, "sat": 7, "aath": 8, "ath": 8,
    "nau": 9, "das": 10, "gyarah": 11, "barah": 12,
    # Hindi script
    "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5,
    "छह": 6, "छे": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10, "ग्यारह": 11, "बारह": 12,
    # Tanglish
    "onnu": 1, "oru": 1, "rendu": 2, "moonu": 3, "naalu": 4, "nalu": 4,
    "anju": 5, "aaru": 6, "aru": 6, "ezhu": 7, "ettu": 8, "ombodhu": 9,
    "onbadhu": 9, "pathu": 10, "pathinonnu": 11, "pannendu": 12,
    # Tamil script
    "ஒன்று": 1, "ஒரு": 1, "ரெண்டு": 2, "இரண்டு": 2, "மூணு": 3, "மூன்று": 3,
    "நாலு": 4, "நான்கு": 4, "அஞ்சு": 5, "ஐந்து": 5, "ஆறு": 6, "ஏழு": 7,
    "எட்டு": 8, "ஒன்பது": 9, "பத்து": 10, "பதினொன்று": 11, "பன்னிரண்டு": 12,
}

# Normalize Devanagari and Tamil digits to ASCII digits
_DIGIT_MAP = str.maketrans(
    "०१२३४५६७८९௦௧௨௩௪௫௬௭௮௯",
    "01234567890123456789",
)

# Relative duration patterns (English, Hinglish, Tanglish)
_HALF_HOUR_WORDS = re.compile(
    r"\b(?:in\s+half\s+an\s+hour|aadhe\s+ghante\s+mein|aadha\s+ghanta|arai\s+mani\s+nerathula)\b",
    re.IGNORECASE,
)

_REL_EN = re.compile(
    r"\b(?:in|after)\s+(\d{1,3})\s*(seconds?|secs?|sec|s|minutes?|mins?|min|hours?|hrs?|hr)\b",
    re.IGNORECASE,
)

_REL_EXPLICIT_SUFFIX = re.compile(
    r"\b(\d{1,3})\s*(seconds?|secs?|sec|minutes?|mins?|min|nimisham|nimishathula|nimishathil|hours?|hrs?|hr|ghante|ghanta|mani\s+neram|mani\s+nerathula)\s+(?:mein|me|baad|la|kalichu|apram|later)\b",
    re.IGNORECASE,
)

_REL_TANGLISH_IMPLICIT = re.compile(
    r"\b(\d{1,3})\s*(nimishathula|nimishathil|nimisham\s+kalichu|mani\s+nerathula)\b",
    re.IGNORECASE,
)

# Phrases that negate "kal" / "naalaikku" (for example "kal nahi" means "not tomorrow")
_NEGATED_TOMORROW = re.compile(
    r"(?:\b(?:kal|naalaikku|nalaikku|naalaiku|nalaiku|tomorrow)\s+(?:nahi|nahin|na|illa|illai|not)\b"
    r"|कल\s+नहीं|நாளைக்கு\s+இல்ல)",
    re.IGNORECASE,
)

_TOMORROW_WORDS = re.compile(
    r"(?:\b(?:tomorrow|tmrw|tmr|kal|naalaikku|nalaikku|naalaiku|nalaiku|naalai|nalai)\b|कल|நாளைக்கு|நாளை)",
    re.IGNORECASE,
)

_TODAY_WORDS = re.compile(
    r"(?:\b(?:today|aaj|aj|innikku|inikku|innaikku|indru)\b|आज|இன்னைக்கு|இன்று)",
    re.IGNORECASE,
)

_MORNING_WORDS = re.compile(
    r"(?:\b(?:morning|subah|suba|kaalai|kaalaila|kalai|kalaila)\b|सुबह|காலை|காலையில|காலையில்)",
    re.IGNORECASE,
)

_AFTERNOON_WORDS = re.compile(
    r"(?:\b(?:afternoon|dopahar|dophar|madhyanam|madhiyam|madhiyanam)\b|दोपहर|மதியம்|மதியத்துல)",
    re.IGNORECASE,
)

_EVENING_WORDS = re.compile(
    r"(?:\b(?:evening|shaam|sham|saayangaalam|sayangaalam|saayangalam|maalai|maalaila|malai|malaila)\b|शाम|சாயங்காலம்|மாலை|மாலையில|மாலையில்)",
    re.IGNORECASE,
)

_NIGHT_WORDS = re.compile(
    r"(?:\b(?:night|raat|rat|raatri|iravu|iravula)\b|रात|இரவு|இரவுல|இரவில்)",
    re.IGNORECASE,
)

_TIME_MARKERS = r"(?:am|pm|a\.m\.|p\.m\.|baje|bj|manikku|maniku|mani|बजे|மணிக்கு|மணி)"

_DIGIT_COLON_TIME = re.compile(
    r"(?<!\d)(\d{1,2})\s*[:.]\s*(\d{2})(?:\s*(am|pm|a\.m\.|p\.m\.))?(?!\d)",
    re.IGNORECASE,
)

_DIGIT_MARKER_TIME = re.compile(
    rf"(?<!\d)(\d{{1,2}})\s*({_TIME_MARKERS})(?!\w)",
    re.IGNORECASE,
)

_WORD_NAMES_ALT = "|".join(sorted((re.escape(w) for w in NUMBER_WORDS), key=len, reverse=True))
_WORD_MARKER_TIME = re.compile(
    rf"(?<![\w\u0900-\u097f\u0b80-\u0bff])({_WORD_NAMES_ALT})\s*({_TIME_MARKERS})(?![\w\u0900-\u097f\u0b80-\u0bff])",
    re.IGNORECASE,
)


def _normalize_text(text: str) -> str:
    return text.translate(_DIGIT_MAP).strip()


def _unit_to_seconds(unit: str) -> int | None:
    u = unit.lower().strip()
    if u.startswith(("sec", "s")):
        return 1
    if u.startswith(("min", "nimish")):
        return 60
    if u.startswith(("hr", "hour", "ghant", "mani")):
        return 3600
    return None


def _parse_relative_time(text: str, now: datetime) -> dict[str, Any] | None:
    m_half = _HALF_HOUR_WORDS.search(text)
    if m_half:
        candidate = now + timedelta(minutes=30)
        heard = m_half.group(0).strip()
        return {
            "found": True,
            "due_at": candidate.strftime("%Y-%m-%dT%H:%M"),
            "note": f"I heard {heard}. Scheduled 30 minutes from now. You can change it.",
            "day": "today" if candidate.date() == now.date() else "tomorrow",
            "period": None,
            "relative": True,
            "moved_to_tomorrow": candidate.date() > now.date(),
            "passed_today": False,
        }

    match = (
        _REL_EN.search(text)
        or _REL_EXPLICIT_SUFFIX.search(text)
        or _REL_TANGLISH_IMPLICIT.search(text)
    )
    if not match:
        return None

    amount = int(match.group(1))
    unit_raw = match.group(2)
    mult = _unit_to_seconds(unit_raw)
    if not mult or amount <= 0:
        return None

    total_seconds = min(amount * mult, 7 * 24 * 3600)
    base = now.replace(microsecond=0)
    candidate = base + timedelta(seconds=total_seconds)
    fmt = "%Y-%m-%dT%H:%M:%S" if mult == 1 else "%Y-%m-%dT%H:%M"
    heard = match.group(0).strip()
    if mult == 1:
        span_text = f"{amount} second{'s' if amount != 1 else ''}"
    elif mult == 60:
        span_text = f"{amount} minute{'s' if amount != 1 else ''}"
    else:
        span_text = f"{amount} hour{'s' if amount != 1 else ''}"

    return {
        "found": True,
        "due_at": candidate.strftime(fmt),
        "note": f"I heard {heard}. Scheduled {span_text} from now. You can change it.",
        "day": "today" if candidate.date() == base.date() else "tomorrow",
        "period": None,
        "relative": True,
        "moved_to_tomorrow": candidate.date() > base.date(),
        "passed_today": False,
    }


def _parse_clock_time(text: str) -> tuple[int, int, str | None, str] | None:
    """Return (hour, minute, meridiem_or_none, matched_phrase) if a clock time is found."""
    m = _DIGIT_COLON_TIME.search(text)
    if m:
        hour = int(m.group(1))
        minute = int(m.group(2))
        raw_ampm = (m.group(3) or "").lower().replace(".", "")
        if 0 <= hour <= 23 and 0 <= minute <= 59:
            ampm = raw_ampm if raw_ampm in ("am", "pm") else None
            return hour, minute, ampm, m.group(0).strip()

    m = _DIGIT_MARKER_TIME.search(text)
    if m:
        hour = int(m.group(1))
        marker = m.group(2).lower().replace(".", "")
        if 0 <= hour <= 23:
            ampm = marker if marker in ("am", "pm") else None
            return hour, 0, ampm, m.group(0).strip()

    m = _WORD_MARKER_TIME.search(text)
    if m:
        word = m.group(1).lower()
        marker = m.group(2).lower().replace(".", "")
        hour = NUMBER_WORDS.get(word)
        if hour is not None:
            ampm = marker if marker in ("am", "pm") else None
            return hour, 0, ampm, m.group(0).strip()

    return None


def _apply_period_to_hour(hour: int, ampm: str | None, period: str | None) -> int:
    if ampm == "am":
        return 0 if hour == 12 else hour
    if ampm == "pm":
        return 12 if hour == 12 else hour + 12
    if hour >= 13 or hour == 0:
        return hour

    if period == "morning":
        return 12 if hour == 12 else hour
    if period == "afternoon":
        if 1 <= hour <= 6:
            return hour + 12
        return hour
    if period == "evening":
        return 12 if hour == 12 else hour + 12
    if period == "night":
        if 5 <= hour <= 11:
            return hour + 12
        return 0 if hour == 12 else hour

    # No explicit am/pm and no period word.
    # Hours 1 to 7 usually mean afternoon or evening when people talk about tasks.
    if 1 <= hour <= 7:
        return hour + 12
    return hour


def parse_time_words(
    text: str,
    now: datetime | None = None,
    tz_name: str | None = None,
) -> dict[str, Any]:
    """Read day, part of day, clock, and relative duration words from English, Hinglish, or Tanglish.

    When `tz_name` is supplied, wall-clock words are resolved in that IANA timezone and the
    response includes canonical UTC instant `due_at_utc` (ending in 'Z'), `due_at_local`,
    and validated `timezone`.
    """
    if not text or not text.strip():
        return {"found": False, "due_at": None, "due_at_utc": None, "due_at_local": None, "note": ""}

    tz_obj: ZoneInfo | None = None
    tz_label: str | None = None
    if tz_name is not None:
        tz_obj, tz_label = resolve_timezone(tz_name)
        if now is None:
            now_local = datetime.now(tz_obj).replace(tzinfo=None)
        elif now.tzinfo is not None:
            now_local = now.astimezone(tz_obj).replace(tzinfo=None)
        else:
            now_local = now
        now = now_local
    elif now is None:
        tz_obj, tz_label = ZoneInfo("UTC"), "UTC"
        now = datetime.now(tz_obj).replace(tzinfo=None)
    elif now.tzinfo is not None:
        tz_obj = now.tzinfo if isinstance(now.tzinfo, ZoneInfo) else None
        now = now.replace(tzinfo=None)

    def _finalize(res: dict[str, Any]) -> dict[str, Any]:
        if not res.get("found") or not res.get("due_at"):
            return res
        local_str = str(res["due_at"])
        if tz_obj is not None and tz_label is not None:
            local_dt = datetime.fromisoformat(local_str).replace(tzinfo=tz_obj)
            utc_dt = local_dt.astimezone(timezone.utc)
            fmt_utc = "%Y-%m-%dT%H:%M:%SZ" if utc_dt.second != 0 else "%Y-%m-%dT%H:%MZ"
            res["due_at_local"] = local_str
            res["due_at_utc"] = utc_dt.strftime(fmt_utc)
            res["timezone"] = tz_label
            # When caller explicitly asks for timezone-aware resolution, keep due_at unambiguous UTC!
            if tz_name is not None:
                res["due_at"] = res["due_at_utc"]
        return res

    cleaned = _normalize_text(text)

    # Check explicit relative phrases first ("in 10 seconds", "2 min mein", "5 nimishathula")
    rel = _parse_relative_time(cleaned, now)
    if rel is not None:
        return _finalize(rel)

    base = now.replace(second=0, microsecond=0)
    cleaned_for_day = _NEGATED_TOMORROW.sub(" ", cleaned)

    day_kind: str | None = None
    day_phrase = ""
    m_tmr = _TOMORROW_WORDS.search(cleaned_for_day)
    m_tod = _TODAY_WORDS.search(cleaned_for_day)
    if m_tmr:
        day_kind = "tomorrow"
        day_phrase = m_tmr.group(0).strip()
    elif m_tod:
        day_kind = "today"
        day_phrase = m_tod.group(0).strip()

    period: str | None = None
    period_phrase = ""
    m_mor = _MORNING_WORDS.search(cleaned)
    m_aft = _AFTERNOON_WORDS.search(cleaned)
    m_eve = _EVENING_WORDS.search(cleaned)
    m_nig = _NIGHT_WORDS.search(cleaned)
    if m_mor:
        period = "morning"
        period_phrase = m_mor.group(0).strip()
    elif m_aft:
        period = "afternoon"
        period_phrase = m_aft.group(0).strip()
    elif m_eve:
        period = "evening"
        period_phrase = m_eve.group(0).strip()
    elif m_nig:
        period = "night"
        period_phrase = m_nig.group(0).strip()

    clock = _parse_clock_time(cleaned)

    if not day_kind and not period and not clock:
        return {"found": False, "due_at": None, "note": ""}

    if clock:
        raw_hour, minute, ampm, clock_phrase = clock
        hour = _apply_period_to_hour(raw_hour, ampm, period)
    elif period == "morning":
        hour, minute, clock_phrase = 9, 0, ""
    elif period == "afternoon":
        hour, minute, clock_phrase = 14, 0, ""
    elif period == "evening":
        hour, minute, clock_phrase = 18, 0, ""
    elif period == "night":
        hour, minute, clock_phrase = 21, 0, ""
    else:
        # Only a day word was said (tomorrow or today). Use 9 AM as a sensible default.
        hour, minute, clock_phrase = 9, 0, ""

    target_date = base.date() + timedelta(days=1) if day_kind == "tomorrow" else base.date()
    candidate = datetime(target_date.year, target_date.month, target_date.day, hour, minute)

    moved_to_tomorrow = False
    passed_today = False
    if candidate <= base:
        if day_kind is None:
            candidate = candidate + timedelta(days=1)
            moved_to_tomorrow = True
        elif day_kind == "today":
            passed_today = True

    heard_parts = [p for p in (day_phrase, period_phrase, clock_phrase) if p]
    heard = " ".join(heard_parts)

    if passed_today:
        note = f"I heard {heard}. That time passed today. You can change it."
    elif moved_to_tomorrow:
        note = f"I heard {heard}. That time passed today, so I picked tomorrow. You can change it."
    else:
        note = f"I heard {heard}. Time is set. You can change it."

    return _finalize({
        "found": True,
        "due_at": candidate.strftime("%Y-%m-%dT%H:%M"),
        "note": note,
        "day": day_kind or ("tomorrow" if moved_to_tomorrow else "today"),
        "period": period,
        "relative": False,
        "moved_to_tomorrow": moved_to_tomorrow,
        "passed_today": passed_today,
    })
