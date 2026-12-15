"""Business rules as pure functions. No database calls."""
from datetime import date, timedelta

STAGES = ["new", "qualified", "proposal", "negotiation", "won", "lost"]
OPEN_STAGES = STAGES[:4]
CLOSED_STAGES = ["won", "lost"]
STAGE_LABELS = {
    "new": "New",
    "qualified": "Qualified",
    "proposal": "Proposal",
    "negotiation": "Negotiation",
    "won": "Won",
    "lost": "Lost",
}
PROBABILITY = {"new": 5, "qualified": 20, "proposal": 40, "negotiation": 70, "won": 100, "lost": 0}

BOARD_CLOSED_DAYS = 90
FOLLOW_UP_DAYS = 14
MIN_GAP = 1e-6


def stage_probability(stage: str) -> int:
    return PROBABILITY[stage]


def stage_entry_text(old: str, new: str) -> str:
    return f"Moved from {STAGE_LABELS[old]} to {STAGE_LABELS[new]}"


def apply_stage_change(deal: dict, new_stage: str, today: date) -> tuple[dict, str | None]:
    """What changes when a deal goes to new_stage.

    Returns the changed fields and the stage entry text (None if the stage is the same).
    A hand-set probability is kept when the stage does not change.
    """
    old = deal["stage"]
    if new_stage == old:
        return {}, None
    changes = {"stage": new_stage, "probability": PROBABILITY[new_stage]}
    if new_stage in CLOSED_STAGES:
        changes["close_date"] = today
    return changes, stage_entry_text(old, new_stage)


def position_between(before: float | None, after: float | None) -> float | None:
    """Position for a card dropped between `before` (above) and `after` (below).

    Returns None when the two are too close and the column needs renumbering.
    """
    if before is None and after is None:
        return 1.0
    if before is None:
        return after - 1.0
    if after is None:
        return before + 1.0
    if after - before < MIN_GAP * 2:
        return None
    return (before + after) / 2


def top_position(positions: list[float]) -> float:
    return min(positions) - 1.0 if positions else 1.0


def renumber(ids_in_order: list[int]) -> dict[int, float]:
    return {deal_id: float(i + 1) for i, deal_id in enumerate(ids_in_order)}


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def is_late(stage: str, close_date: date | None, today: date) -> bool:
    return is_open(stage) and close_date is not None and close_date < today


def expected(value_usd: int, probability: int) -> float:
    return value_usd * probability / 100


def on_board(stage: str, close_date: date | None, today: date) -> bool:
    """Open deals always show; Won and Lost only if closed in the last 90 days."""
    if is_open(stage):
        return True
    return close_date is not None and close_date >= today - timedelta(days=BOARD_CLOSED_DAYS)
