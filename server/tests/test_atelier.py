from itertools import product

import pytest
from app.config import Settings
from app.main import create_app
from fastapi.testclient import TestClient

URL = "/api/atelier/preview"
SEALS = ["wave", "thorn", "sun"]
FINISH = ["bell", "archive", "tower", "dawn"]
DIRECT = ["choir", *SEALS, *FINISH]
PARTS = ["key", "atelier", "curtain", "spindle", "mimic"]
GIFT = ["promise", "choir", *PARTS, *SEALS, "cloak", "solo", "bell", "archive", "release", "tower", "gift", "dawn"]


@pytest.fixture
def client(tmp_path, monkeypatch):
    settings = Settings(database_path=str(tmp_path / "test.sqlite3"), competition_open=False, allow_guest=False)
    app = create_app(settings)
    with TestClient(app) as c:
        # Once the app is running the preview must work without any session or persistence.
        monkeypatch.setattr(app.state.db, "connect", lambda *args, **kwargs: pytest.fail("Unexpected database access"))
        yield c


@pytest.mark.parametrize(("spindle", "seals", "mimic"), product([False, True], repeat=3))
def test_preview_recomputes_each_thread_in_display_order(client, spindle, seals, mimic):
    events = ["choir"]
    if mimic:
        events.append("mimic")
    if not seals:
        events.append("hint")
    events.extend(["wave", "key", "thorn", "atelier", "sun", "bell", "archive", "tower"])
    if spindle:
        events.extend(["curtain", "spindle"])
    events.append("dawn")
    threads = [name for name, earned in (("spindle", spindle), ("seals", seals), ("mimic", mimic)) if earned]
    result = client.post(URL, json={"events": events})
    assert result.status_code == 200
    assert result.json() == {
        "reward": "shipping" if threads else "none",
        "percent": 0,
        "code": "DEMO-NEW0-SHIP" if threads else None,
        "threads": threads,
    }


@pytest.mark.parametrize(
    "events",
    [
        ["choir", *PARTS, *SEALS, "cloak", *FINISH],
        [event for event in GIFT if event != "gift"],
        ["choir", *SEALS, *FINISH[:-1], *PARTS, "cloak", "dawn"],
    ],
)
def test_keep_cloak_gets_shipping_even_with_all_other_gift_conditions(client, events):
    result = client.post(URL, json={"events": events})
    assert result.json() == {
        "reward": "shipping",
        "percent": 0,
        "code": "DEMO-NEW0-SHIP",
        "threads": ["spindle", "seals", "mimic", "cloak"],
    }


@pytest.mark.parametrize("detour", [[], ["hint"], ["sun"], ["wave", "wave", "hint"]])
def test_gift_keeps_single_ten_percent_code_even_after_a_mistake_or_hint(client, detour):
    events = GIFT.copy()
    start = events.index("wave")
    events[start:start] = detour
    result = client.post(URL, json={"events": events})
    threads = ["spindle", "mimic", "cloak", "gift"]
    if not detour:
        threads.insert(1, "seals")
    assert result.json() == {"reward": "discount", "percent": 10, "code": "DEMO-NEW0-10", "threads": threads}


@pytest.mark.parametrize("missing", ["promise", "spindle", "mimic", "cloak", "solo", "release", "tower"])
def test_gift_requires_the_complete_chain(client, missing):
    events = [event for event in GIFT if event != missing]
    assert client.post(URL, json={"events": events}).status_code == 422


@pytest.mark.parametrize(
    ("event", "before"),
    [
        ("promise", "key"),
        ("solo", "sun"),
        ("solo", "archive"),
        ("release", "archive"),
        ("release", "gift"),
        ("cloak", "sun"),
        ("gift", "tower"),
        ("gift", "cloak"),
    ],
)
def test_late_choices_and_unearned_actions_are_rejected(client, event, before):
    events = GIFT.copy()
    events.remove(event)
    events.insert(events.index(before), event)
    assert client.post(URL, json={"events": events}).status_code == 422


def test_wrong_press_resets_all_catches_and_never_awards_a_second_try(client):
    events = ["choir", "wave", "wave", "thorn", "sun", *SEALS, "bell", "archive", "tower", "mimic", "dawn"]
    for _ in range(2):
        response = client.post(URL, json={"events": events})
        assert response.json() == {"reward": "shipping", "percent": 0, "code": "DEMO-NEW0-SHIP", "threads": ["mimic"]}
    assert client.post(URL, json={"events": DIRECT}).json()["threads"] == ["seals"]


@pytest.mark.parametrize("presses", [["wave", "hint", "thorn", "sun"], ["sun", *SEALS]])
def test_hint_or_mistake_without_other_finds_gets_no_code(client, presses):
    events = ["choir", *presses, *FINISH]
    assert client.post(URL, json={"events": events}).json() == {
        "reward": "none",
        "percent": 0,
        "code": None,
        "threads": [],
    }


@pytest.mark.parametrize(
    "events",
    [
        ["key", *DIRECT],
        [*DIRECT, "mimic"],
        ["choir", "mimic", *SEALS, *FINISH[:-1]],
        ["choir", "wave", "wave", "thorn", "sun", *FINISH],
        ["choir", "wave", "bell", "thorn", "sun", "archive", "tower", "dawn"],
        ["choir", *SEALS, "archive", "bell", "tower", "dawn"],
        ["choir", *SEALS, "bell", "tower", "archive", "dawn"],
        ["choir", *SEALS, "bell", "archive", "mimic", "dawn"],
        ["choir", *SEALS, "hint", *FINISH],
        ["choir", *SEALS, *SEALS, *FINISH],
        ["choir", "atelier", "key", *SEALS, *FINISH],
        ["choir", "key", "curtain", "atelier", *SEALS, *FINISH],
        ["choir", "key", "atelier", "spindle", "curtain", *SEALS, *FINISH],
        ["choir", "hint", "hint", *SEALS, *FINISH],
        ["choir", "mimic", "mimic", *SEALS, *FINISH],
        ["choir", *SEALS, *FINISH, "dawn"],
    ],
)
def test_preview_rejects_impossible_histories(client, events):
    assert client.post(URL, json={"events": events}).status_code == 422


def test_preview_accepts_only_bounded_event_names(client):
    longest = ["choir", *(["sun"] * (256 - len(DIRECT))), *SEALS, *FINISH]
    assert client.post(URL, json={"events": longest}).json()["reward"] == "none"
    for body in [
        {"events": ["choir", "sun", *longest[1:]]},
        {"events": ["choir", "discount", *SEALS, *FINISH]},
        {"events": ["choir", True, *SEALS, *FINISH]},
        {"events": DIRECT, "reward": "discount"},
        {"events": DIRECT, "code": "DEMO-NEW0-10"},
        {"events": DIRECT, "percent": 10},
        {"events": DIRECT, "threads": ["spindle"]},
        {"events": DIRECT, "telegram_id": 42},
        {"events": []},
    ]:
        assert client.post(URL, json=body).status_code == 422
