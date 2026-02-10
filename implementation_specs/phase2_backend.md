# Phase 2: Backend Implementation

Building the FastAPI backend with voice processing and AI integration.

**Tasks in this phase**: 10 (Tasks 8-17)

**Depends on**: Phase 1 complete

**Outcome**: Fully functional API with authentication, voice transcription, entry management, and rollup generation.

---

## [ ] Task 8: CREATE backend/app/config.py

- **IMPLEMENT**: Configuration management with Pydantic settings
- **DETAILS**:
  - Load environment variables
  - Define Settings class with OPENAI_API_KEY, SUPABASE_URL, SUPABASE_KEY, JWT_SECRET
  - Create settings singleton
- **IMPORTS**: `from pydantic_settings import BaseSettings`
- **GOTCHA**: Install `pydantic-settings` separately if needed
- **VALIDATE**: `python -c "from app.config import settings; print(settings)"` runs without error

---

## [ ] Task 9: CREATE backend/app/models/schemas.py

- **IMPLEMENT**: Pydantic models for API request/response (normalized data model)
- **DETAILS**:
  ```python
  # === Voice Processing ===
  TranscribeResponse: transcript (str)
  ProcessRequest: transcript (str), question_type (str: walkthrough|todo|shoutout)
  ProcessResponse: bullets (list[str])

  # === Bullets (individual items) ===
  BulletCreate: type (str), content (str), position (int, optional)
  BulletUpdate: content (str, optional), position (int, optional)
  BulletResponse: id (uuid), type (str), content (str), position (int)

  # === Transcripts ===
  TranscriptCreate: type (str), content (str)
  TranscriptResponse: id (uuid), type (str), content (str)

  # === Entries ===
  EntryCreate:
    date (date)
    bullets (list[BulletCreate])  # All bullets for this entry
    transcripts (list[TranscriptCreate], optional)  # Raw transcripts

  EntryUpdate:
    bullets (list[BulletCreate], optional)  # Replace all bullets if provided

  EntryResponse:
    id (uuid)
    date (date)
    bullets (list[BulletResponse])  # Grouped by type in response
    transcripts (list[TranscriptResponse], optional)
    created_at (datetime)
    updated_at (datetime)

  # === Rollups ===
  RollupBulletCreate: type (str: accomplishment|task|highlight), content (str), position (int, optional)
  RollupBulletResponse: id (uuid), type (str), content (str), position (int)

  RollupGenerateRequest: period_type (str: weekly|monthly), period_start (date)

  RollupCreate:
    period_type (str)
    period_start (date)
    bullets (list[RollupBulletCreate])

  RollupUpdate:
    bullets (list[RollupBulletCreate], optional)

  RollupResponse:
    id (uuid)
    period_type (str)
    period_start (date)
    bullets (list[RollupBulletResponse])
    created_at (datetime)
    updated_at (datetime)

  # === Auth ===
  UserCreate: email (str), password (str)
  Token: access_token (str), token_type (str)

  # === Export ===
  ExportRequest: format (str: text|markdown)
  ```
- **IMPORTS**: `from pydantic import BaseModel`, `from datetime import date, datetime`, `from uuid import UUID`
- **VALIDATE**: `python -c "from app.models.schemas import EntryCreate, BulletCreate, RollupCreate"` imports successfully

---

## [ ] Task 10: CREATE backend/app/services/supabase.py

- **IMPLEMENT**: Supabase client wrapper
- **DETAILS**:
  - Initialize Supabase client with URL and key
  - Function: get_supabase_client() returns client instance
- **IMPORTS**: `from supabase import create_client, Client`
- **VALIDATE**: `python -c "from app.services.supabase import get_supabase_client"` runs

---

## [ ] Task 11: CREATE backend/app/services/whisper.py

- **IMPLEMENT**: OpenAI Whisper transcription service
- **DETAILS**:
  - Function: async transcribe_audio(audio_file: bytes, filename: str) -> str
  - Use OpenAI client with Whisper API
  - Handle audio file upload
  - Return transcript text
- **IMPORTS**: `from openai import OpenAI`
- **GOTCHA**: Audio file must be in supported format (webm, mp3, wav, m4a)
- **VALIDATE**: Unit test with mock OpenAI client

---

## [ ] Task 12: CREATE backend/app/services/ai_processor.py

- **IMPLEMENT**: GPT processing service for bullet extraction and rollup generation
- **DETAILS**:
  - Function: async process_transcript(transcript: str, question_type: str) -> list[str]
  - Build prompt based on question_type:
    - walkthrough: "Extract key accomplishments and activities as bullet points"
    - todo: "Extract action items and future tasks as bullet points"
    - shoutout: "Extract highlights, wins, and acknowledgments as bullet points"
  - Call GPT API with structured output request
  - Parse response into list of bullet strings
  - Function: async generate_rollup(entries: list[EntryResponse], period_type: str) -> dict
  - Aggregate all entries' bullets and call GPT to summarize into:
    - accomplishments: Key achievements from walkthrough bullets
    - tasks_summary: Completed tasks and carried-over items from todo bullets
    - highlights: Notable wins and shoutouts from shoutout bullets
  - Return dict with all three summary lists
- **IMPORTS**: `from openai import OpenAI`
- **GOTCHA**: Use JSON mode or structured outputs for reliable parsing
- **VALIDATE**: Unit test with mock OpenAI client

---

## [ ] Task 13: CREATE backend/app/routers/voice.py

- **IMPLEMENT**: Voice transcription endpoint
- **DETAILS**:
  - POST /voice/transcribe
  - Accept audio file upload (multipart/form-data)
  - Call whisper service
  - Return TranscribeResponse
- **IMPORTS**: `from fastapi import APIRouter, UploadFile, File`
- **VALIDATE**: `curl -X POST http://localhost:8000/voice/transcribe -F "file=@test.webm"` (with test file)

---

## [ ] Task 14: CREATE backend/app/routers/entries.py

- **IMPLEMENT**: Entry management endpoints (normalized model)
- **DETAILS**:
  - POST /entries/process - Process transcript into bullets
    - Accept ProcessRequest, return ProcessResponse
    - Call ai_processor service

  - POST /entries - Create entry with bullets
    - Accept EntryCreate
    - Transaction: Insert entry, then insert all bullets, then insert transcripts
    - Return EntryResponse with nested bullets

  - GET /entries?month=YYYY-MM - Get entries for calendar
    - Query entries with JOIN to bullets for date range
    - Group bullets by entry and type
    - Return list of EntryResponse

  - GET /entries/{date} - Get single entry with all details
    - Query entry with bullets and transcripts
    - Return EntryResponse or 404

  - PUT /entries/{date} - Update entry bullets
    - Accept EntryUpdate
    - Transaction: Delete existing bullets, insert new bullets
    - Return EntryResponse

  - DELETE /entries/{date} - Delete entry (cascades to bullets/transcripts)
    - Delete entry row (CASCADE handles related data)
    - Return 204

  - **Bullet-level operations** (optional, for fine-grained updates):
    - POST /entries/{date}/bullets - Add single bullet
    - PUT /entries/{date}/bullets/{bullet_id} - Update single bullet
    - DELETE /entries/{date}/bullets/{bullet_id} - Delete single bullet
    - PUT /entries/{date}/bullets/reorder - Reorder bullets (update positions)

- **IMPORTS**: `from fastapi import APIRouter, Depends, HTTPException`
- **GOTCHA**: Use transactions for multi-table operations
- **GOTCHA**: Require authentication for all entry endpoints
- **VALIDATE**: API tests with authenticated requests

---

## [ ] Task 15: CREATE backend/app/routers/auth.py

- **IMPLEMENT**: Authentication endpoints using Supabase Auth
- **DETAILS**:
  - POST /auth/register - Create new user
    - Call Supabase auth.sign_up()
    - Return success message
  - POST /auth/login - Authenticate user
    - Call Supabase auth.sign_in_with_password()
    - Return Token with access_token
- **IMPORTS**: `from fastapi import APIRouter, HTTPException`
- **GOTCHA**: Supabase handles password hashing and JWT creation
- **VALIDATE**: Register and login flow works end-to-end

---

## [ ] Task 16: CREATE backend/app/routers/rollups.py

- **IMPLEMENT**: Rollup generation and management endpoints (normalized model)
- **DETAILS**:
  - POST /rollups/weekly/generate - Generate weekly summary on-demand
    - Accept week parameter (ISO week format: 2026-W05)
    - Fetch all entries + bullets for that week (JOIN query)
    - Call ai_processor.generate_rollup() with bullets grouped by type
    - Return generated rollup bullets (not yet saved)

  - POST /rollups/monthly/generate - Generate monthly summary on-demand
    - Accept month parameter (YYYY-MM format)
    - Fetch all entries + bullets for that month (JOIN query)
    - Call ai_processor.generate_rollup() with bullets grouped by type
    - Return generated rollup bullets (not yet saved)

  - GET /rollups/weekly?week=2026-W05 - Get saved weekly rollup
    - Query rollups table with JOIN to rollup_bullets
    - Return RollupResponse with nested bullets or 404

  - GET /rollups/monthly?month=2026-02 - Get saved monthly rollup
    - Query rollups table with JOIN to rollup_bullets
    - Return RollupResponse with nested bullets or 404

  - PUT /rollups/weekly/{week} - Save/update weekly rollup
    - Accept RollupCreate or RollupUpdate
    - Transaction: Upsert rollup row, delete old bullets, insert new bullets
    - Return RollupResponse

  - PUT /rollups/monthly/{month} - Save/update monthly rollup
    - Accept RollupCreate or RollupUpdate
    - Transaction: Upsert rollup row, delete old bullets, insert new bullets
    - Return RollupResponse

  - DELETE /rollups/{type}/{period} - Delete rollup
    - Delete rollup row (CASCADE handles rollup_bullets)
    - Return 204

  - GET /rollups/export - Export rollup as text
    - Accept query params: type (weekly|monthly), period, format (text|markdown)
    - Fetch rollup with bullets, format into readable text
    - Return plain text or markdown string

- **IMPORTS**: `from fastapi import APIRouter, Depends, HTTPException, Query`
- **GOTCHA**: Use transactions for multi-table operations
- **GOTCHA**: Handle case where no entries exist for the period (return empty or error)
- **VALIDATE**: Generate rollup for week with entries, verify aggregation

---

## [ ] Task 17: CREATE backend/app/main.py

- **IMPLEMENT**: FastAPI application entry point
- **DETAILS**:
  - Create FastAPI app instance
  - Configure CORS (allow frontend origin)
  - Include routers: auth, voice, entries, rollups
  - Add health check endpoint GET /health
- **IMPORTS**: `from fastapi import FastAPI`, `from fastapi.middleware.cors import CORSMiddleware`
- **VALIDATE**: `uvicorn app.main:app --reload` starts server, GET /health returns 200

---

## Phase 2 Completion Checklist

- [ ] Configuration management working
- [ ] All Pydantic schemas defined
- [ ] Supabase client wrapper created
- [ ] Whisper transcription service working
- [ ] AI processor for bullets and rollups working
- [ ] Voice transcription endpoint functional
- [ ] Entry CRUD endpoints functional
- [ ] Authentication endpoints functional
- [ ] Rollup generation and management endpoints functional
- [ ] FastAPI app starts and all routes registered

**Test the backend**:
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env  # Then fill in real values
uvicorn app.main:app --reload
# Visit http://localhost:8000/docs for API documentation
```

**Next**: Proceed to `phase3_frontend.md`
