# Technical Specifications

## Overview

Lookback is a day summarizer application designed for professionals who commute home from work. The core insight is that the 30+ minute drive home is underutilized time that could be spent organizing thoughts and preparing for the next day's standup meeting.

The application allows users to leave voice notes while driving, answering guided prompts about their day. These voice recordings are transcribed and processed by AI to generate clean, structured bullet points. The results are stored in a calendar-based organizer, making it easy to navigate past entries and recall what was accomplished on any given day.

The target user is a working professional who attends daily standups and wants a frictionless way to capture their work summary without typing. The voice-first approach ensures safety while driving and reduces the cognitive load of end-of-day documentation.

## Feature Metadata

**Feature Type**: New Capability (MVP)
**Estimated Complexity**: Medium
**Primary Systems Affected**: Voice recording, AI processing, data storage, calendar UI
**Key Dependencies**: OpenAI APIs (Whisper + GPT), Supabase (Postgres + Auth)

## User Story

As a working professional with a daily commute
I want to verbally summarize my day and have it automatically organized
So that I can easily recall my accomplishments during tomorrow's standup meeting

## Requirements

### Functional Requirements
- [ ] User can register and log in to the application
- [ ] User can record voice notes via a mic button
- [ ] System transcribes voice recordings using OpenAI Whisper
- [ ] System processes transcripts into structured bullet points using GPT
- [ ] User answers three guided questions: "Walk me through your day", "To-do list for the future", "Any shoutout or highlight of the day?"
- [ ] User can review and edit AI-generated bullets before saving
- [ ] User can edit saved daily entries
- [ ] Entries are saved with date association
- [ ] User can view entries in a calendar interface
- [ ] User can navigate to any past date and view that day's entry
- [ ] User can generate weekly summaries on-demand for any week
- [ ] User can generate monthly summaries on-demand for any month
- [ ] Weekly/monthly summaries aggregate daily entries into key accomplishments, task status, and highlights
- [ ] User can edit generated rollup summaries before saving
- [ ] User can export summaries (copy to clipboard or download as text)

### Non-Functional Requirements
- [ ] Voice recording works reliably in mobile browsers
- [ ] AI processing completes within reasonable time (< 30 seconds per question)
- [ ] Data is securely stored and associated with authenticated user

## Architecture

The system follows a three-tier architecture:

1. **Frontend (Next.js)**: Web application accessible via mobile browser. Handles voice recording via browser APIs, displays the recording UI with question prompts, shows AI-generated bullets for review, and provides calendar navigation.

2. **Backend (Python/FastAPI)**: REST API server that receives audio uploads, communicates with OpenAI APIs for transcription and processing, and manages CRUD operations for entries via Supabase.

3. **Database (Supabase/Postgres)**: Stores user accounts, daily entries with structured bullet points, and raw transcripts for potential reprocessing.

```
┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
│                 │         │                 │         │                 │
│  Next.js        │───API──▶│  FastAPI        │───────▶│    Supabase     │
│  Frontend       │         │  Backend        │         │   (Postgres)    │
│                 │◀──JSON──│                 │◀────────│                 │
└─────────────────┘         └────────┬────────┘         └─────────────────┘
                                     │
                                     ▼
                            ┌─────────────────┐
                            │   OpenAI APIs   │
                            │ Whisper + GPT   │
                            └─────────────────┘
```

### Key Design Decisions

**Decision 1: Three Minimal Questions**
- **Choice**: Limit to exactly 3 questions - "Walk me through your day", "To-do list for the future", "Any shoutout or highlight of the day?"
- **Rationale**: Users are tired after work and driving; minimal friction is critical for adoption
- **Alternatives Considered**: Single open-ended question (too unstructured), more detailed standup format (too much friction)
- **Trade-offs**: Less granular data, but higher completion rate

**Decision 2: Web App First (Next.js)**
- **Choice**: Build as Next.js web application rather than native mobile
- **Rationale**: Faster development iteration, works on mobile browsers, user has no frontend experience - web is easier to learn
- **Alternatives Considered**: Expo/React Native (native feel but steeper learning curve)
- **Trade-offs**: Less native feel, but can convert to native wrapper later using Capacitor if needed

**Decision 3: OpenAI Whisper for Transcription**
- **Choice**: Use OpenAI Whisper API for speech-to-text
- **Rationale**: High accuracy, handles accents well, simple API, already using OpenAI for GPT processing
- **Alternatives Considered**: Deepgram (cheaper, streaming), Google Speech-to-Text (good SDKs), on-device (free but lower accuracy)
- **Trade-offs**: Cost per minute, requires network connection

**Decision 4: Supabase for Database**
- **Choice**: Supabase (managed Postgres) with built-in auth
- **Rationale**: Postgres for structured data + date queries, auth out of the box, fast to prototype, nice API layer
- **Alternatives Considered**: Raw PostgreSQL (more setup), SQLite local-first (offline support but sync complexity)
- **Trade-offs**: Vendor dependency, but significant reduction in development time

**Decision 5: Standalone App**
- **Choice**: Build as standalone application, not integrated into existing tools
- **Rationale**: Reduce complexity for MVP, integrations (Slack, Notion, Jira) can be added later
- **Alternatives Considered**: Start with integrations
- **Trade-offs**: Users need to use a separate app, but cleaner architecture to start

### Technology Stack

- **Frontend**: Next.js (React framework)
- **Backend**: Python 3.x with FastAPI
- **Database**: Supabase (Postgres)
- **Voice Transcription**: OpenAI Whisper API
- **AI Processing**: OpenAI GPT API
- **Authentication**: Supabase Auth

### Data Model (Normalized)

**Users Table** (managed by Supabase Auth)
- id (uuid, primary key)
- email (string)
- created_at (timestamp)

**Entries Table** - Date anchor for daily summaries
- id (uuid, primary key)
- user_id (foreign key → users, CASCADE delete)
- date (date, UNIQUE per user)
- created_at (timestamp)
- updated_at (timestamp)

**Bullets Table** - Individual bullet points (normalized)
- id (uuid, primary key)
- entry_id (foreign key → entries, CASCADE delete)
- type (enum: walkthrough | todo | shoutout)
- content (text)
- position (int) - for ordering within type
- created_at (timestamp)
- updated_at (timestamp)

**Transcripts Table** - Raw voice transcripts
- id (uuid, primary key)
- entry_id (foreign key → entries, CASCADE delete)
- type (enum: walkthrough | todo | shoutout)
- content (text)
- created_at (timestamp)
- UNIQUE(entry_id, type)

**Rollups Table** - Weekly/monthly summary anchors
- id (uuid, primary key)
- user_id (foreign key → users, CASCADE delete)
- period_type (enum: weekly | monthly)
- period_start (date)
- created_at (timestamp)
- updated_at (timestamp)
- UNIQUE(user_id, period_type, period_start)

**Rollup_Bullets Table** - Aggregated bullet points
- id (uuid, primary key)
- rollup_id (foreign key → rollups, CASCADE delete)
- type (enum: accomplishment | task | highlight)
- content (text)
- position (int) - for ordering within type
- created_at (timestamp)
- updated_at (timestamp)

**Data Model Benefits:**
- Individual bullets can be queried, updated, reordered independently
- No JSON manipulation required for bullet updates
- Efficient calendar queries with proper indexes
- Clean separation of concerns (entries, bullets, transcripts)

## Context References

### Project Structure

```
lookback/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app entry
│   │   ├── config.py            # Environment variables
│   │   ├── routers/
│   │   │   ├── auth.py
│   │   │   ├── voice.py
│   │   │   ├── entries.py
│   │   │   └── rollups.py
│   │   ├── services/
│   │   │   ├── whisper.py       # OpenAI Whisper integration
│   │   │   ├── ai_processor.py  # GPT bullet extraction
│   │   │   └── supabase.py      # DB client
│   │   └── models/
│   │       └── schemas.py       # Pydantic models
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── app/                 # Next.js app router pages
│   │   ├── components/
│   │   └── lib/                 # API client, utilities
│   ├── package.json
│   └── .env.local
│
└── README.md
```

### API Endpoints

```
POST   /auth/register
POST   /auth/login

POST   /voice/transcribe          # Upload audio → returns transcript
POST   /entries/process           # Send transcript → returns structured bullets
POST   /entries                   # Save final entry
GET    /entries?month=2026-02     # Get entries for calendar view
GET    /entries/{date}            # Get single day's entry
PUT    /entries/{date}            # Edit saved entry

POST   /rollups/weekly/generate   # Generate weekly summary (on-demand)
GET    /rollups/weekly?week=2026-W05   # Get saved weekly rollup
PUT    /rollups/weekly/{week}     # Edit/save weekly rollup
POST   /rollups/monthly/generate  # Generate monthly summary (on-demand)
GET    /rollups/monthly?month=2026-02  # Get saved monthly rollup
PUT    /rollups/monthly/{month}   # Edit/save monthly rollup
GET    /rollups/export?type=weekly&period=2026-W05&format=text  # Export rollup
```

### Frontend Pages

| Page | Purpose |
|------|---------|
| `/login` | Authentication (login/register) |
| `/record` | Main screen - mic button, 3 questions, recording UI |
| `/review` | After recording - shows AI-generated bullets, edit capability |
| `/calendar` | Monthly calendar view, click date to see entry |
| `/entry/[date]` | Single day view (editable) |
| `/rollups` | Rollups hub - tabs for weekly/monthly |
| `/rollups/weekly` | Weekly summary view - select week, generate/view/edit |
| `/rollups/monthly` | Monthly summary view - select month, generate/view/edit |

### Frontend Components

- AudioRecorder - Mic button, recording state, timer
- QuestionPrompt - Displays current question during recording
- TranscriptReview - Shows raw transcript for verification
- BulletList - Displays/edits AI-generated bullets (editable mode)
- EditableBulletList - Inline editing of bullet points with add/remove
- CalendarGrid - Monthly view with entry indicators
- EntryCard - Single day's summary display (with edit mode)
- WeekPicker - Select week for rollup generation
- MonthPicker - Select month for rollup generation
- RollupCard - Display weekly/monthly summary (with edit mode)
- ExportButton - Copy to clipboard or download as text file

## In Scope

- ✓ User authentication (register/login)
- ✓ Voice recording via mic button
- ✓ Transcription via Whisper API
- ✓ AI processing to bullet points via GPT
- ✓ Three guided questions flow
- ✓ Save entries to database
- ✓ Calendar view for navigation
- ✓ View past entries
- ✓ Edit daily entries (all summaries editable)
- ✓ Weekly rollups (on-demand generation, editable)
- ✓ Monthly rollups (on-demand generation, editable)
- ✓ Export summaries (copy to clipboard, download as text)

## Out of Scope

- ✗ Integration with Slack, Notion, Jira (future consideration)
- ✗ Native mobile app (web-first approach)
- ✗ Offline support
- ✗ Team sharing / async standups
- ✗ Pattern recognition across entries (e.g., "you mentioned X blocker 3 times")
- ✗ CarPlay / Android Auto integration
- ✗ Automatic trigger based on location/time
- ✗ Auto-generated rollups (using on-demand approach instead)

## Testing Strategy

### Testing Approach
- Backend: pytest for unit and integration tests
- Frontend: Jest + React Testing Library for component tests
- Manual testing for voice recording and end-to-end flow

### Key Test Scenarios
1. Voice recording captures audio correctly in mobile browser
2. Whisper API returns accurate transcription
3. GPT processing returns properly structured bullets
4. Entries are correctly saved and retrieved by date
5. Calendar displays correct entry indicators
6. Authentication flow works correctly
7. Daily entries can be edited and changes persist
8. Weekly rollup aggregates correct entries for selected week
9. Monthly rollup aggregates correct entries for selected month
10. Rollup summaries can be edited and saved
11. Export produces correct text format for clipboard and download

### Testing Tools
- **Backend**: pytest, pytest-asyncio
- **Frontend**: Jest, React Testing Library
- **API Testing**: httpx (for FastAPI test client)

## Success Criteria

- [ ] User can complete full flow: record → transcribe → process → save
- [ ] All three questions can be answered in sequence
- [ ] Entries appear in calendar view with correct dates
- [ ] Past entries can be viewed by clicking calendar dates
- [ ] User can edit and save changes to daily entries
- [ ] User can generate weekly rollup for any week with entries
- [ ] User can generate monthly rollup for any month with entries
- [ ] User can edit rollup summaries before/after saving
- [ ] User can export any summary via copy or download
- [ ] Authentication protects user data
- [ ] Voice recording works in mobile Safari and Chrome

## Open Questions / Ambiguities

- Audio format: What format should recordings be saved as? (webm vs m4a - need to check browser compatibility)
- Session handling: How long should JWT tokens be valid?
- Error handling: What happens if Whisper or GPT API fails mid-flow?
- Rate limiting: Should we implement rate limiting on API endpoints?

## Notes

### Key Design Decisions for Rollups

**On-Demand Generation**: Rollups are generated when the user requests them, not automatically. This simplifies implementation (no background jobs) and users only generate when needed (review time).

**Editable Summaries**: All AI-generated content (daily bullets, weekly rollups, monthly rollups) can be edited by the user before or after saving. This accounts for AI inaccuracies and allows personalization.

**Export Options**:
- Copy to clipboard: Quick paste into review forms, Slack, email
- Download as text: Save for offline reference or upload to HR systems

### Future Expansion (Discussed)
- Team sharing for async standups
- Pattern recognition ("you mentioned X blocker 3 times this week")
- Integration with Slack, Notion, Jira

### Voice Processing Pipeline
1. Frontend records audio (webm/m4a)
2. Frontend uploads to POST /voice/transcribe
3. Backend receives file, sends to Whisper API
4. Whisper returns raw transcript
5. Backend returns transcript to frontend (user can review)
6. Frontend sends transcript to POST /entries/process with question context
7. Backend calls GPT with prompt to extract clean bullet points
8. GPT returns structured JSON with bullets
9. Frontend displays for confirmation
10. User confirms → POST /entries to save

### Prerequisites Before Implementation
- OpenAI API key
- Supabase project (free tier works)
- Node.js installed
- Python installed
