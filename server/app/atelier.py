"""Stateless demo only. A client-supplied route cannot authorize a real promotion."""

from typing import Literal

Event = Literal[
    "promise",
    "choir",
    "key",
    "atelier",
    "curtain",
    "spindle",
    "mimic",
    "wave",
    "thorn",
    "sun",
    "hint",
    "cloak",
    "solo",
    "bell",
    "archive",
    "release",
    "tower",
    "gift",
    "dawn",
]
Thread = Literal["spindle", "seals", "mimic", "cloak", "gift"]
Reward = Literal["none", "shipping", "discount"]
Percent = Literal[0, 10]
Code = Literal["DEMO-NEW0-SHIP", "DEMO-NEW0-10"]
REWARDS: dict[Reward, tuple[Percent, Code | None]] = {
    "none": (0, None),
    "shipping": (0, "DEMO-NEW0-SHIP"),
    "discount": (10, "DEMO-NEW0-10"),
}
THREADS: tuple[Thread, ...] = ("spindle", "seals", "mimic", "cloak", "gift")
SEALS = ("wave", "thorn", "sun")
REQUIRES = {
    "atelier": {"key"},
    "curtain": {"atelier"},
    "spindle": {"curtain"},
    "cloak": {"mimic", "spindle"},
    "archive": {"bell"},
    "release": {"archive"},
    "tower": {"archive"},
    "gift": {"promise", "solo", "release", "tower", "cloak"},
    "dawn": {"tower"},
}


def preview(events: list[Event]) -> tuple[Reward, list[Thread]]:
    if not events or events[-1] != "dawn" or (events[0] != "choir" and events[:2] != ["promise", "choir"]):
        raise ValueError("Нужен полный путь от часовни до рассвета")

    seen: set[str] = set()
    marks = 0
    flawless = True
    for event in events:
        if event in seen or (event in REQUIRES and not REQUIRES[event] <= seen):
            raise ValueError("Нарушена последовательность событий")
        if (
            (event == "promise" and seen)
            or (event == "solo" and "bell" in seen)
            or (event == "release" and "tower" in seen)
        ):
            raise ValueError("Выбор сделан слишком поздно")
        if event in ("bell", "solo", "cloak") and marks != len(SEALS):
            raise ValueError("Сначала нужно открыть ларец")
        if (event in SEALS or event == "hint") and marks == len(SEALS):
            raise ValueError("Ларец уже открыт")
        if event in SEALS:
            # A wrong press resets all catches and is consumed.
            if event == SEALS[marks]:
                marks += 1
            else:
                marks = 0
                flawless = False
            continue
        seen.add(event)

    if flawless and "hint" not in seen:
        seen.add("seals")
    threads = [thread for thread in THREADS if thread in seen]
    # Only the completed gift replaces free shipping with a discount.
    if "gift" in seen:
        return "discount", threads
    return ("shipping" if threads else "none"), threads
