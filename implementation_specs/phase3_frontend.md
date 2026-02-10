# Phase 3: Frontend Implementation

Building the Next.js frontend with voice recording, UI components, and rollups.

**Tasks in this phase**: 21 (Tasks 18-38)

**Depends on**: Phase 2 complete (backend API available)

**Outcome**: Complete web application with recording flow, calendar view, entry editing, and rollup generation.

---

## Library Layer (Tasks 18-19)

### [ ] Task 18: CREATE frontend/src/lib/api.ts

- **IMPLEMENT**: API client for backend communication (normalized data model)
- **DETAILS**:
  - Base URL from environment variable
  - TypeScript interfaces:
    ```typescript
    interface Bullet { id: string; type: string; content: string; position: number; }
    interface Transcript { id: string; type: string; content: string; }
    interface Entry { id: string; date: string; bullets: Bullet[]; transcripts?: Transcript[]; }
    interface RollupBullet { id: string; type: string; content: string; position: number; }
    interface Rollup { id: string; period_type: string; period_start: string; bullets: RollupBullet[]; }
    ```
  - Functions:
    - login(email, password) -> token
    - register(email, password) -> success
    - transcribeAudio(audioBlob) -> transcript
    - processTranscript(transcript, questionType) -> bullets (string[])
    - saveEntry(date, bullets, transcripts?) -> Entry
    - getEntries(month) -> Entry[]
    - getEntry(date) -> Entry
    - updateEntry(date, bullets) -> Entry
    - addBullet(date, bullet) -> Bullet
    - updateBullet(date, bulletId, content) -> Bullet
    - deleteBullet(date, bulletId) -> void
    - reorderBullets(date, bulletIds) -> void
    - generateWeeklyRollup(week) -> RollupBullet[]
    - generateMonthlyRollup(month) -> RollupBullet[]
    - getWeeklyRollup(week) -> Rollup | null
    - getMonthlyRollup(month) -> Rollup | null
    - saveWeeklyRollup(week, bullets) -> Rollup
    - saveMonthlyRollup(month, bullets) -> Rollup
    - exportRollup(type, period, format) -> text
  - Include auth token in headers
- **IMPORTS**: Standard fetch API
- **GOTCHA**: Handle token storage (localStorage or cookie)
- **GOTCHA**: Group bullets by type when displaying (walkthrough, todo, shoutout)
- **VALIDATE**: TypeScript compiles without errors

---

### [ ] Task 19: CREATE frontend/src/lib/supabase.ts

- **IMPLEMENT**: Supabase client for frontend auth
- **DETAILS**:
  - Initialize Supabase client with public URL and anon key
  - Export client instance
- **IMPORTS**: `import { createClient } from '@supabase/supabase-js'`
- **VALIDATE**: `npm run build` succeeds

---

## Core Components (Tasks 20-24)

### [ ] Task 20: CREATE frontend/src/components/AudioRecorder.tsx

- **IMPLEMENT**: Voice recording component with mic button
- **DETAILS**:
  - State: isRecording, audioBlob, recordingTime
  - Use MediaRecorder API for browser recording
  - Display mic button (toggles recording)
  - Show recording timer when active
  - Call onRecordingComplete callback with audio blob
- **IMPORTS**: React hooks, possibly a recording library
- **GOTCHA**: Request microphone permission, handle denial gracefully
- **GOTCHA**: Test on mobile Safari - may need specific MIME types
- **VALIDATE**: Component renders, clicking mic starts/stops recording

---

### [ ] Task 21: CREATE frontend/src/components/QuestionPrompt.tsx

- **IMPLEMENT**: Display current question during recording
- **DETAILS**:
  - Props: questionNumber (1-3), questionText
  - Display question prominently
  - Show progress indicator (1/3, 2/3, 3/3)
  - Questions:
    1. "Walk me through your day"
    2. "To-do list for the future"
    3. "Any shoutout or highlight of the day?"
- **VALIDATE**: Component renders with correct question text

---

### [ ] Task 22: CREATE frontend/src/components/BulletList.tsx

- **IMPLEMENT**: Display and edit bullet points (normalized model)
- **DETAILS**:
  - Props:
    - bullets: { id?: string; content: string; position: number }[]
    - title: string
    - editable: boolean
    - onAdd?: (content: string) => void
    - onUpdate?: (id: string, content: string) => void
    - onDelete?: (id: string) => void
    - onReorder?: (orderedIds: string[]) => void
  - Render bullets as list items sorted by position
  - If editable:
    - Click bullet text to edit inline → calls onUpdate
    - Add button to append new bullet → calls onAdd
    - Delete button (X) to remove bullet → calls onDelete
    - Drag to reorder → calls onReorder (optional, can be phase 2)
  - Keyboard support: Enter to confirm edit, Escape to cancel
- **GOTCHA**: New bullets (without id) need to be saved before they have an id
- **GOTCHA**: Manage focus properly when adding/editing bullets
- **VALIDATE**: Component renders bullets, edit mode works, add/remove works

---

### [ ] Task 23: CREATE frontend/src/components/CalendarGrid.tsx

- **IMPLEMENT**: Monthly calendar view
- **DETAILS**:
  - Props: month (Date), entries (array with dates), onDateClick
  - Display month/year header with nav arrows
  - Render 7-column grid (Sun-Sat)
  - Highlight dates that have entries
  - Call onDateClick when date is clicked
- **IMPORTS**: `date-fns` for date manipulation
- **VALIDATE**: Component renders current month, navigation works

---

### [ ] Task 24: CREATE frontend/src/components/EntryCard.tsx

- **IMPLEMENT**: Display single day's summary with edit capability (normalized model)
- **DETAILS**:
  - Props:
    - entry: { id: string; date: string; bullets: Bullet[] }
    - editable: boolean
    - onBulletAdd?: (type: string, content: string) => void
    - onBulletUpdate?: (bulletId: string, content: string) => void
    - onBulletDelete?: (bulletId: string) => void
  - Display date as header
  - Group bullets by type and show three sections with BulletList:
    - "What I did" (bullets where type === 'walkthrough')
    - "To-dos" (bullets where type === 'todo')
    - "Highlights" (bullets where type === 'shoutout')
  - Helper function to filter bullets:
    ```typescript
    const groupBullets = (bullets: Bullet[]) => ({
      walkthrough: bullets.filter(b => b.type === 'walkthrough').sort((a,b) => a.position - b.position),
      todo: bullets.filter(b => b.type === 'todo').sort((a,b) => a.position - b.position),
      shoutout: bullets.filter(b => b.type === 'shoutout').sort((a,b) => a.position - b.position),
    });
    ```
  - If editable, pass callbacks to BulletList components
- **VALIDATE**: Component renders entry data, edit mode works

---

## Rollup Components (Tasks 25-28)

### [ ] Task 25: CREATE frontend/src/components/WeekPicker.tsx

- **IMPLEMENT**: Week selection component for rollups
- **DETAILS**:
  - Props: selectedWeek (ISO week string), onChange (callback)
  - Display current selected week (e.g., "Week 5, 2026 (Jan 27 - Feb 2)")
  - Previous/Next week navigation arrows
  - Call onChange with ISO week string (e.g., "2026-W05")
- **IMPORTS**: `date-fns` for week calculations
- **VALIDATE**: Component renders, week navigation works

---

### [ ] Task 26: CREATE frontend/src/components/MonthPicker.tsx

- **IMPLEMENT**: Month selection component for rollups
- **DETAILS**:
  - Props: selectedMonth (YYYY-MM string), onChange (callback)
  - Display current selected month (e.g., "February 2026")
  - Previous/Next month navigation arrows
  - Call onChange with month string (e.g., "2026-02")
- **IMPORTS**: `date-fns` for month formatting
- **VALIDATE**: Component renders, month navigation works

---

### [ ] Task 27: CREATE frontend/src/components/RollupCard.tsx

- **IMPLEMENT**: Display weekly/monthly summary with edit capability (normalized model)
- **DETAILS**:
  - Props:
    - rollup: { id: string; period_type: string; period_start: string; bullets: RollupBullet[] }
    - editable: boolean
    - onBulletAdd?: (type: string, content: string) => void
    - onBulletUpdate?: (bulletId: string, content: string) => void
    - onBulletDelete?: (bulletId: string) => void
  - Display period as header (e.g., "Week 5, 2026" or "February 2026")
  - Group rollup bullets by type and show three sections with BulletList:
    - "Key Accomplishments" (bullets where type === 'accomplishment')
    - "Tasks Summary" (bullets where type === 'task')
    - "Highlights & Wins" (bullets where type === 'highlight')
  - Helper function to filter bullets:
    ```typescript
    const groupRollupBullets = (bullets: RollupBullet[]) => ({
      accomplishment: bullets.filter(b => b.type === 'accomplishment').sort((a,b) => a.position - b.position),
      task: bullets.filter(b => b.type === 'task').sort((a,b) => a.position - b.position),
      highlight: bullets.filter(b => b.type === 'highlight').sort((a,b) => a.position - b.position),
    });
    ```
  - If editable, pass callbacks to BulletList components
- **VALIDATE**: Component renders rollup data, edit mode works

---

### [ ] Task 28: CREATE frontend/src/components/ExportButton.tsx

- **IMPLEMENT**: Export summary button with options
- **DETAILS**:
  - Props: onExport (callback with format: 'clipboard' | 'download')
  - Display button with dropdown or two separate buttons:
    - "Copy to Clipboard" - copies formatted text
    - "Download" - downloads as .txt file
  - Call onExport with selected format
- **GOTCHA**: Use navigator.clipboard API for copy, create Blob for download
- **VALIDATE**: Both export options work correctly

---

## Pages - Auth & Core Flow (Tasks 29-33)

### [ ] Task 29: CREATE frontend/src/app/login/page.tsx

- **IMPLEMENT**: Login and registration page
- **DETAILS**:
  - Form with email and password fields
  - Toggle between login and register mode
  - Call API login/register functions
  - Store token on success
  - Redirect to /record on success
- **VALIDATE**: Can register new user and login

---

### [ ] Task 30: CREATE frontend/src/app/record/page.tsx

- **IMPLEMENT**: Main recording page with 3-question flow
- **DETAILS**:
  - State: currentQuestion (1-3), recordings (array), transcripts (array), bullets (object)
  - Flow:
    1. Show QuestionPrompt for current question
    2. Show AudioRecorder
    3. On recording complete:
       - Upload to /voice/transcribe
       - Show transcript for review
       - Process with /entries/process
       - Show bullets preview (editable)
       - "Next" button advances to next question or review
  - After all 3 questions, redirect to /review
- **GOTCHA**: Handle API errors gracefully, allow re-recording
- **VALIDATE**: Can record all 3 questions, see transcripts and bullets

---

### [ ] Task 31: CREATE frontend/src/app/review/page.tsx

- **IMPLEMENT**: Review page before saving with edit capability
- **DETAILS**:
  - Display all three bullet sections using BulletList (editable)
  - Allow editing bullets before saving
  - Show raw transcripts in collapsible section
  - "Save" button calls POST /entries
  - On success, redirect to /calendar
  - "Back" button returns to recording
- **VALIDATE**: Can edit bullets, review and save entry successfully

---

### [ ] Task 32: CREATE frontend/src/app/calendar/page.tsx

- **IMPLEMENT**: Calendar view page
- **DETAILS**:
  - Fetch entries for current month on load
  - Display CalendarGrid component
  - Click date navigates to /entry/[date]
  - Month navigation fetches new month's entries
  - Add navigation link to /rollups
- **VALIDATE**: Calendar shows, dates with entries are highlighted

---

### [ ] Task 33: CREATE frontend/src/app/entry/[date]/page.tsx

- **IMPLEMENT**: Single entry view page with edit capability
- **DETAILS**:
  - Dynamic route with date parameter
  - Fetch entry for specific date
  - Display EntryCard component with editable=true
  - "Edit" button toggles edit mode
  - "Save" button calls PUT /entries/{date}
  - Back button returns to calendar
  - Show "No entry" message if date has no entry
- **VALIDATE**: Can view and edit past entries by date

---

## Pages - Rollups (Tasks 34-36)

### [ ] Task 34: CREATE frontend/src/app/rollups/page.tsx

- **IMPLEMENT**: Rollups hub page with tabs
- **DETAILS**:
  - Two tabs: "Weekly" and "Monthly"
  - Default to Weekly tab
  - Each tab navigates to respective rollup page
  - Show brief explanation of rollups feature
- **VALIDATE**: Tab navigation works

---

### [ ] Task 35: CREATE frontend/src/app/rollups/weekly/page.tsx

- **IMPLEMENT**: Weekly rollup page
- **DETAILS**:
  - WeekPicker component to select week
  - "Generate Summary" button calls POST /rollups/weekly/generate
  - Display generated rollup in RollupCard (editable)
  - "Save" button calls PUT /rollups/weekly/{week}
  - If saved rollup exists, load and display it
  - ExportButton for copy/download
  - Show message if no entries exist for selected week
- **GOTCHA**: Handle loading states for generation (can take a few seconds)
- **VALIDATE**: Can generate, edit, save, and export weekly rollup

---

### [ ] Task 36: CREATE frontend/src/app/rollups/monthly/page.tsx

- **IMPLEMENT**: Monthly rollup page
- **DETAILS**:
  - MonthPicker component to select month
  - "Generate Summary" button calls POST /rollups/monthly/generate
  - Display generated rollup in RollupCard (editable)
  - "Save" button calls PUT /rollups/monthly/{month}
  - If saved rollup exists, load and display it
  - ExportButton for copy/download
  - Show message if no entries exist for selected month
- **GOTCHA**: Handle loading states for generation
- **VALIDATE**: Can generate, edit, save, and export monthly rollup

---

## Infrastructure (Tasks 37-38)

### [ ] Task 37: UPDATE frontend/src/app/page.tsx

- **IMPLEMENT**: Landing page with redirect logic
- **DETAILS**:
  - Check if user is authenticated
  - If yes, redirect to /record
  - If no, redirect to /login
- **VALIDATE**: Correct redirect behavior

---

### [ ] Task 38: ADD authentication middleware/context

- **IMPLEMENT**: Protect authenticated routes
- **DETAILS**:
  - Create AuthContext or use Next.js middleware
  - Check auth token on protected routes (/record, /review, /calendar, /entry, /rollups)
  - Redirect to /login if not authenticated
- **GOTCHA**: Handle token expiration gracefully
- **VALIDATE**: Cannot access /record or /rollups without logging in

---

## Phase 3 Completion Checklist

- [ ] API client with all functions
- [ ] Supabase client configured
- [ ] AudioRecorder working on mobile
- [ ] QuestionPrompt displaying correctly
- [ ] BulletList with full edit functionality
- [ ] CalendarGrid with navigation
- [ ] EntryCard with edit mode
- [ ] WeekPicker and MonthPicker working
- [ ] RollupCard with edit mode
- [ ] ExportButton (clipboard + download)
- [ ] Login/Register page functional
- [ ] Recording flow complete (3 questions)
- [ ] Review page with editing
- [ ] Calendar page with entry indicators
- [ ] Entry detail page with editing
- [ ] Rollups hub with tabs
- [ ] Weekly rollup page (generate, edit, save, export)
- [ ] Monthly rollup page (generate, edit, save, export)
- [ ] Landing page redirect logic
- [ ] Auth middleware protecting routes

**Test the frontend**:
```bash
cd frontend
npm install
cp .env.local.example .env.local  # Then fill in real values
npm run dev
# Visit http://localhost:3000
```

**Next**: Proceed to `phase4_testing.md`
