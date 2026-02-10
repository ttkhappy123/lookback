from pydantic import BaseModel
from datetime import date, datetime
from uuid import UUID
from typing import Optional


# === Voice Processing ===

class TranscribeResponse(BaseModel):
    transcript: str


class ProcessRequest(BaseModel):
    transcript: str
    question_type: str  # walkthrough | todo | shoutout


class ProcessResponse(BaseModel):
    bullets: list[str]


# === Bullets ===

class BulletCreate(BaseModel):
    type: str  # walkthrough | todo | shoutout
    content: str
    position: Optional[int] = 0


class BulletUpdate(BaseModel):
    content: Optional[str] = None
    position: Optional[int] = None


class BulletResponse(BaseModel):
    id: UUID
    type: str
    content: str
    position: int


# === Transcripts ===

class TranscriptCreate(BaseModel):
    type: str  # walkthrough | todo | shoutout
    content: str


class TranscriptResponse(BaseModel):
    id: UUID
    type: str
    content: str


# === Entries ===

class EntryCreate(BaseModel):
    date: date
    bullets: list[BulletCreate]
    transcripts: Optional[list[TranscriptCreate]] = None


class EntryUpdate(BaseModel):
    bullets: Optional[list[BulletCreate]] = None


class EntryResponse(BaseModel):
    id: UUID
    date: date
    bullets: list[BulletResponse]
    transcripts: Optional[list[TranscriptResponse]] = None
    created_at: datetime
    updated_at: datetime


# === Rollups ===

class RollupBulletCreate(BaseModel):
    type: str  # accomplishment | task | highlight
    content: str
    position: Optional[int] = 0


class RollupBulletResponse(BaseModel):
    id: UUID
    type: str
    content: str
    position: int


class RollupGenerateRequest(BaseModel):
    period_type: str  # weekly | monthly
    period_start: date


class RollupCreate(BaseModel):
    period_type: str
    period_start: date
    bullets: list[RollupBulletCreate]


class RollupUpdate(BaseModel):
    bullets: Optional[list[RollupBulletCreate]] = None


class RollupResponse(BaseModel):
    id: UUID
    period_type: str
    period_start: date
    bullets: list[RollupBulletResponse]
    created_at: datetime
    updated_at: datetime


# === Auth ===

class UserCreate(BaseModel):
    email: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# === Export ===

class ExportRequest(BaseModel):
    format: str  # text | markdown
