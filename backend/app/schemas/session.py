from pydantic import Field, HttpUrl, field_validator, BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime, timezone
from app.models.session import SessionStatus
from app.schemas.user import UserResponse
from app.schemas.skill import SkillResponse

class SessionBase(BaseModel):
    match_id: int
    teacher_id: int
    learner_id: int
    skill_id: int
    duration_minutes: Optional[int] = 60
    scheduled_at: Optional[datetime] = None

class SessionCreate(SessionBase):
    duration_minutes: int = Field(default=60, ge=1, le=480)

class SessionUpdate(BaseModel):
    scheduled_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=1, le=480)
    meeting_link: Optional[str] = None

    @field_validator("meeting_link")
    @classmethod
    def validate_link(cls, value):
        if value:
            value = str(HttpUrl(value))
            if len(value) > 255:
                raise ValueError("Meeting link is too long")
        return value

class SessionResponse(SessionBase):
    model_config = ConfigDict(from_attributes=True)

    has_rated: bool = False
    requested_by: Optional[int] = None

    @field_validator("scheduled_at")
    @classmethod
    def restore_utc(cls, value):
        # SQLite drops timezone metadata from UTC timestamps.
        return value.replace(tzinfo=timezone.utc) if value and not value.tzinfo else value

    id: int
    status: SessionStatus
    meeting_link: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    
    teacher: UserResponse
    learner: UserResponse
    skill: SkillResponse

