from datetime import datetime

from time_words import parse_time_words


def run_checks() -> None:
    # Fixed clock: Saturday 26 Dec 2026, 6:40 PM
    now = datetime(2026, 12, 26, 18, 40)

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
        ("kal nahi, assignment submit pannanum", None, ""),
        ("buy groceries", None, ""),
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

    print(f"\nAll {len(cases)} time word checks passed.")


if __name__ == "__main__":
    run_checks()
