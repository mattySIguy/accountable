"""Request bodies. Required fields are checked here (R10)."""

from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Status = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email", "stage"]


class OrganizationIn(BaseModel):
    name: Name
    website: str | None = None
    industry: str | None = None
    notes: str | None = None


class ContactIn(BaseModel):
    name: Name
    email: str | None = None
    phone: str | None = None
    job_title: str | None = None
    organization_id: int
    status: Status = "lead"


class DealIn(BaseModel):
    name: Name
    organization_id: int
    contact_id: int | None = None
    stage: Stage = "new"
    value_usd: int = Field(default=0, ge=0)
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: date | None = None


class ActivityIn(BaseModel):
    type: ActivityType
    description: Name
    occurred_at: datetime | None = None
    contact_id: int | None = None
    deal_id: int | None = None
    follow_up_date: date | None = None
    follow_up_done: bool = False


class MoveIn(BaseModel):
    stage: Stage
    before_id: int | None = None
    after_id: int | None = None
