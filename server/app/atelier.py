"""Stateless demo only. A client-supplied route cannot authorize a real discount."""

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
Percent = Literal[0, 5, 10]
# The cloak and the gift change the story and label, but never stack with the spindle.
TIERS: dict[Thread, Percent] = {"spindle": 10, "seals": 5, "mimic": 5, "cloak": 10, "gift": 10}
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


def preview(events: list[Event]) -> tuple[Percent, list[Thread]]:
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
    threads = [thread for thread in TIERS if thread in seen]
    return max((TIERS[thread] for thread in threads), default=0), threads
