# Phase 4: Testing & Validation

Writing tests and validating the complete application.

**Tasks in this phase**: 8 (Tasks 39-46)

**Depends on**: Phase 3 complete (full application built)

**Outcome**: Comprehensive test coverage and validated, production-ready application.

---

## Backend Tests (Tasks 39-42)

### [ ] Task 39: CREATE backend/tests/test_whisper.py

- **IMPLEMENT**: Unit tests for Whisper service
- **TEST CASES**:
  - Test transcription with mocked OpenAI response
  - Test error handling for invalid audio
  - Test timeout handling
- **VALIDATE**: `cd backend && pytest tests/test_whisper.py -v`

---

### [ ] Task 40: CREATE backend/tests/test_ai_processor.py

- **IMPLEMENT**: Unit tests for AI processor service
- **TEST CASES**:
  - Test bullet extraction for walkthrough type
  - Test bullet extraction for todo type
  - Test bullet extraction for shoutout type
  - Test handling of empty transcript
  - Test JSON parsing of GPT response
  - Test rollup generation with multiple entries
  - Test rollup generation with empty entries list
- **VALIDATE**: `cd backend && pytest tests/test_ai_processor.py -v`

---

### [ ] Task 41: CREATE backend/tests/test_entries.py

- **IMPLEMENT**: Integration tests for entries endpoints
- **TEST CASES**:
  - Test create entry
  - Test get entries by month
  - Test get single entry by date
  - Test update entry (PUT)
  - Test 404 for non-existent entry
  - Test authentication required
- **VALIDATE**: `cd backend && pytest tests/test_entries.py -v`

---

### [ ] Task 42: CREATE backend/tests/test_rollups.py

- **IMPLEMENT**: Integration tests for rollups endpoints
- **TEST CASES**:
  - Test generate weekly rollup
  - Test generate monthly rollup
  - Test generate rollup with no entries (should return empty or error)
  - Test save weekly rollup
  - Test save monthly rollup
  - Test update existing rollup
  - Test get saved rollup
  - Test export rollup as text
  - Test authentication required
- **VALIDATE**: `cd backend && pytest tests/test_rollups.py -v`

---

## Frontend Tests (Tasks 43-46)

### [ ] Task 43: CREATE frontend/src/components/__tests__/AudioRecorder.test.tsx

- **IMPLEMENT**: Component tests for AudioRecorder
- **TEST CASES**:
  - Renders mic button
  - Click starts recording (mock MediaRecorder)
  - Click again stops recording
  - Calls onRecordingComplete with blob
- **VALIDATE**: `cd frontend && npm test -- --testPathPattern=AudioRecorder`

---

### [ ] Task 44: CREATE frontend/src/components/__tests__/BulletList.test.tsx

- **IMPLEMENT**: Component tests for BulletList edit functionality
- **TEST CASES**:
  - Renders bullets in view mode
  - Edit mode allows inline editing
  - Add button appends new bullet
  - Delete button removes bullet
  - onChange called with updated array
- **VALIDATE**: `cd frontend && npm test -- --testPathPattern=BulletList`

---

### [ ] Task 45: CREATE frontend/src/components/__tests__/CalendarGrid.test.tsx

- **IMPLEMENT**: Component tests for CalendarGrid
- **TEST CASES**:
  - Renders correct month and year
  - Renders all days of month
  - Highlights dates with entries
  - Click calls onDateClick with correct date
- **VALIDATE**: `cd frontend && npm test -- --testPathPattern=CalendarGrid`

---

### [ ] Task 46: CREATE frontend/src/components/__tests__/ExportButton.test.tsx

- **IMPLEMENT**: Component tests for ExportButton
- **TEST CASES**:
  - Renders export options
  - Copy to clipboard calls navigator.clipboard
  - Download creates and triggers file download
- **VALIDATE**: `cd frontend && npm test -- --testPathPattern=ExportButton`

---

## Validation Commands

Execute these commands in order to ensure correctness:

### Level 1: Syntax & Style

```bash
# Backend
cd backend && pip install flake8 black
flake8 app/ --max-line-length=120
black --check app/

# Frontend
cd frontend && npm run lint
npx tsc --noEmit
```

### Level 2: Unit Tests

```bash
# Backend
cd backend && pytest tests/ -v

# Frontend
cd frontend && npm test
```

### Level 3: Integration Tests

```bash
# Backend - start server first
cd backend && uvicorn app.main:app --port 8000 &
pytest tests/test_entries.py tests/test_rollups.py -v
```

### Level 4: Manual Validation

1. Start backend: `cd backend && uvicorn app.main:app --reload`
2. Start frontend: `cd frontend && npm run dev`
3. Open http://localhost:3000 on mobile browser
4. Register new account
5. Complete 3-question recording flow
6. Verify bullets are generated and can be edited
7. Save entry
8. Check calendar shows entry
9. Click date to view entry
10. Edit entry and save changes
11. Navigate to Rollups → Weekly
12. Select a week with entries
13. Generate weekly rollup
14. Edit rollup and save
15. Export rollup (copy and download)
16. Repeat for monthly rollup

### Level 5: Full Validation

```bash
# Run all backend tests
cd backend && pytest tests/ -v --cov=app

# Run all frontend tests
cd frontend && npm test -- --coverage

# Build frontend
cd frontend && npm run build
```

---

## Final Completion Checklist

### All Phases Complete
- [ ] Phase 1: Foundation (7 tasks)
- [ ] Phase 2: Backend (10 tasks)
- [ ] Phase 3: Frontend (21 tasks)
- [ ] Phase 4: Testing (8 tasks)

### Quality Gates
- [ ] All 46 tasks completed in order
- [ ] Each task's validation command passed
- [ ] Backend server starts without errors
- [ ] Frontend builds without errors

### Feature Verification
- [ ] Full recording flow works end-to-end
- [ ] All bullet lists are editable (daily entries, rollups)
- [ ] Calendar navigation works
- [ ] Weekly rollup generation and editing works
- [ ] Monthly rollup generation and editing works
- [ ] Export (copy to clipboard and download) works
- [ ] Authentication protects routes
- [ ] Voice recording works on mobile browser

---

## Implementation Notes

### Common Pitfalls to Avoid

- **Audio format issues**: Mobile Safari prefers different MIME types than Chrome. Test both.
- **CORS errors**: Ensure backend CORS is configured for frontend origin.
- **Token handling**: Don't store tokens insecurely. Use httpOnly cookies or secure localStorage.
- **Supabase RLS**: Make sure RLS policies are enabled, or queries will return empty.
- **Rollup edge cases**: Handle weeks/months with no entries gracefully (show message, don't error).
- **Edit state management**: Ensure unsaved changes are not lost when navigating away.

### Dependencies Between Tasks

- Tasks 1-7 (setup) must complete before Phase 2
- Task 17 (main.py) depends on Tasks 13-16 (routers including rollups)
- Tasks 18-19 (frontend lib) should complete before component tasks
- Task 22 (BulletList with edit) must complete before entry/rollup cards
- Task 38 (auth middleware) should complete before testing protected routes

### Performance Considerations

- Audio files can be large; consider compression before upload
- Whisper API has latency; show loading indicator
- Rollup generation can take several seconds (aggregating + GPT call); show prominent loading state
- Prefetch next month's entries for smoother calendar navigation

### Security Considerations

- Never log or expose API keys
- Validate all user input on backend
- Use Supabase RLS to ensure users only access their own data
- HTTPS required in production

### Rollup Generation Notes

- Weekly rollups: Aggregate entries from Monday to Sunday of selected week
- Monthly rollups: Aggregate all entries within the calendar month
- GPT prompt should consolidate similar items and highlight patterns
- Store both generated and user-edited versions (or just final edited version)
