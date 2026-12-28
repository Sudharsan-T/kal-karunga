from datetime import datetime

from time_words import parse_time_words


def run_checks() -> None:
    # Fixed clock: Saturday 26 Dec 2026, 6:40 PM
    now = datetime(2026, 12, 26, 18, 40, 0)

    cases = [
        ("submit report tomorrow evening", "2026-12-27T18:00", "tomorrow evening"),
        ("read book today morning", "2026-12-26T09:00", "passed today"),
        ("gym at 6pm", "2026-12-27T18:00", "tomorrow"),
        ("call amma 6 manikku", "2026-12-27T18:00", "tomorrow"),
        ("kal shaam gym jana hai", "2026-12-27T18:00", "kal shaam"),
        ("naalaikku kaalai assignment submit pannanum", "2026-12-27T09:00", "naalaikku kaalai"),
        ("naalaiku kaalaila amma ku call pannanum", "2026-12-27T09:00", "naalaiku kaalaila"),
        ("innikku maalaila doctor appointment", "2026-12-26T18:00", "passed today"),
        ("naalaiku iravula tablet podanum", "2026-12-27T21:00", "naalaiku iravula"),
        ("buy milk 5:30 pm", "2026-12-27T17:30", "tomorrow"),
        ("finish slides 6.30 pm", "2026-12-27T18:30", "tomorrow"),
        ("drink water 9:15", "2026-12-27T09:15", "tomorrow"),
        ("meeting chhe baje", "2026-12-27T18:00", "tomorrow"),
        ("walk aaru mani", "2026-12-27T18:00", "tomorrow"),
        ("study raat 10 baje", "2026-12-26T22:00", "Time is set"),
        ("kal dopahar 2 baje meeting", "2026-12-27T14:00", "kal dopahar"),
        ("naalaiku madhyanam lunch", "2026-12-27T14:00", "naalaiku madhyanam"),
        ("call amma in 15 seconds", "2026-12-26T18:40:15", "15 seconds"),
        ("5 min mein chai", "2026-12-26T18:45", "5 minutes"),
        ("5 nimishathula call", "2026-12-26T18:45", "5 minutes"),
        ("in 2 hours report", "2026-12-26T20:40", "2 hours"),
        ("in half an hour walk", "2026-12-26T19:10", "30 minutes"),
        ("kal nahi, assignment submit pannanum", None, ""),
        ("buy groceries", None, ""),
        ("buy 2 shirts", None, ""),
    ]

    for text, expected_due, expected_hint in cases:
        result = parse_time_words(text, now=now)
        assert result["due_at"] == expected_due, (
            f"FAIL for {text!r}: got due_at={result['due_at']!r}, expected {expected_due!r}"
        )
        if expected_hint:
            assert expected_hint.lower() in result["note"].lower(), (
                f"FAIL note for {text!r}: got {result['note']!r}, missing {expected_hint!r}"
            )
        print(f"OK | {text!r} -> {result['due_at']} | {result['note'] or '(no time note)'}")

    # Timezone-aware checks (non-IST America/New_York and UTC, no IST hardcoding)
    ny_now = datetime(2026, 12, 26, 13, 0, 0)  # Dec 26 1:00 PM EST (UTC-5)
    ny_res = parse_time_words("kal shaam 6 baje gym", now=ny_now, tz_name="America/New_York")
    assert ny_res["timezone"] == "America/New_York"
    assert ny_res["due_at_local"] == "2026-12-27T18:00", ny_res
    assert ny_res["due_at_utc"] == "2026-12-27T23:00Z", ny_res
    assert ny_res["due_at"] == "2026-12-27T23:00Z", ny_res
    print(f"OK | NY TZ 'kal shaam 6 baje gym' -> local={ny_res['due_at_local']} utc={ny_res['due_at_utc']}")

    utc_res = parse_time_words("kal shaam 6 baje gym", now=ny_now, tz_name="UTC")
    assert utc_res["timezone"] == "UTC"
    assert utc_res["due_at_local"] == "2026-12-27T18:00", utc_res
    assert utc_res["due_at_utc"] == "2026-12-27T18:00Z", utc_res
    print(f"OK | UTC TZ 'kal shaam 6 baje gym' -> local={utc_res['due_at_local']} utc={utc_res['due_at_utc']}")

    print(f"\nAll {len(cases) + 2} time word & timezone checks passed.")


if __name__ == "__main__":
    run_checks()
