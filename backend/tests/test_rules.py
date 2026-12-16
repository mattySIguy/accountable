from datetime import date

import pytest

from backend import rules

TODAY = date(2026, 12, 15)


@pytest.mark.parametrize(
    "stage,prob",
    [
        ("new", 5),
        ("qualified", 20),
        ("proposal", 40),
        ("negotiation", 70),
        ("won", 100),
        ("lost", 0),
    ],
)
def test_stage_probability(stage, prob):
    assert rules.stage_probability(stage) == prob


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_closing_sets_close_date_to_today(stage):
    changes, _ = rules.apply_stage_change({"stage": "negotiation"}, stage, TODAY)
    assert changes["close_date"] == TODAY


def test_moving_out_of_won_keeps_close_date():
    changes, entry = rules.apply_stage_change({"stage": "won"}, "proposal", TODAY)
    assert "close_date" not in changes
    assert changes["probability"] == 40
    assert entry == "Moved from Won to Proposal"


def test_hand_set_probability_kept_without_stage_change():
    changes, entry = rules.apply_stage_change(
        {"stage": "proposal", "probability": 55}, "proposal", TODAY
    )
    assert changes == {} and entry is None


def test_probability_replaced_on_stage_change():
    changes, _ = rules.apply_stage_change(
        {"stage": "proposal", "probability": 55}, "negotiation", TODAY
    )
    assert changes["probability"] == 70


def test_stage_entry_text():
    _, entry = rules.apply_stage_change({"stage": "proposal"}, "negotiation", TODAY)
    assert entry == "Moved from Proposal to Negotiation"


def test_positions():
    assert rules.position_between(1.0, 2.0) == 1.5
    assert rules.position_between(None, 3.0) == 2.0  # top
    assert rules.position_between(3.0, None) == 4.0  # bottom
    assert rules.position_between(None, None) == 1.0  # empty column
    assert rules.position_between(1.0, 1.0 + 1e-7) is None  # too close: renumber
    assert rules.top_position([]) == 1.0
    assert rules.top_position([3.0, 1.0]) == 0.0
    assert rules.renumber([7, 3, 9]) == {7: 1.0, 3: 2.0, 9: 3.0}


def test_late():
    assert rules.is_late("proposal", date(2026, 12, 14), TODAY)
    assert not rules.is_late("proposal", TODAY, TODAY)
    assert not rules.is_late("won", date(2026, 1, 1), TODAY)
    assert not rules.is_late("lost", date(2026, 1, 1), TODAY)
    assert not rules.is_late("new", None, TODAY)


def test_expected():
    assert rules.expected(10000, 40) == 4000


def test_board_window_90_days():
    assert rules.on_board("new", date(2020, 1, 1), TODAY)
    assert rules.on_board("won", date(2026, 9, 16), TODAY)  # exactly 90 days
    assert not rules.on_board("won", date(2026, 9, 15), TODAY)  # 91 days
