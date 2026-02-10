# Phase 1: Foundation / Project Setup

Setting up the project structure, dependencies, and external services.

**Tasks in this phase**: 7 (Tasks 1-7)

**Estimated effort**: Initial setup

**Outcome**: Project skeleton ready for development with all dependencies and database configured.

---

## [ ] Task 1: CREATE backend project structure

- **IMPLEMENT**: Initialize Python project with FastAPI structure
- **DETAILS**:
  - Create `backend/` directory
  - Create `backend/app/` with `__init__.py`
  - Create subdirectories: `routers/`, `services/`, `models/`
  - Add `__init__.py` to each subdirectory
- **VALIDATE**: `ls -la backend/app/` shows all directories

---

## [ ] Task 2: CREATE backend/requirements.txt

- **IMPLEMENT**: Define Python dependencies
- **DETAILS**:
  ```
  fastapi>=0.109.0
  uvicorn[standard]>=0.27.0
  python-multipart>=0.0.6
  openai>=1.10.0
  supabase>=2.3.0
  python-jose[cryptography]>=3.3.0
  passlib[bcrypt]>=1.7.4
  python-dotenv>=1.0.0
  pydantic>=2.5.0
  pydantic-settings>=2.1.0
  httpx>=0.26.0
  pytest>=7.4.0
  pytest-asyncio>=0.23.0
  ```
- **VALIDATE**: `cat backend/requirements.txt` shows all dependencies

---

## [ ] Task 3: CREATE backend/.env.example

- **IMPLEMENT**: Environment variable template
- **DETAILS**:
  ```
  OPENAI_API_KEY=your_openai_api_key
  SUPABASE_URL=your_supabase_url
  SUPABASE_KEY=your_supabase_anon_key
  JWT_SECRET=your_jwt_secret_key
  ```
- **GOTCHA**: Never commit actual .env file with real keys
- **VALIDATE**: `cat backend/.env.example` shows template

---

## [ ] Task 4: CREATE frontend project with Next.js

- **IMPLEMENT**: Initialize Next.js project
- **DETAILS**:
  - Run `npx create-next-app@latest frontend` with options:
    - TypeScript: Yes
    - ESLint: Yes
    - Tailwind CSS: Yes
    - src/ directory: Yes
    - App Router: Yes
    - Import alias: @/*
- **VALIDATE**: `ls frontend/src/app` shows page.tsx

---

## [ ] Task 5: ADD frontend dependencies

- **IMPLEMENT**: Install additional frontend packages
- **DETAILS**:
  ```bash
  cd frontend && npm install @supabase/supabase-js date-fns
  ```
- **VALIDATE**: `grep "supabase" frontend/package.json` shows dependency

---

## [ ] Task 6: CREATE frontend/.env.local.example

- **IMPLEMENT**: Frontend environment template
- **DETAILS**:
  ```
  NEXT_PUBLIC_API_URL=http://localhost:8000
  NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
  NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
  ```
- **VALIDATE**: `cat frontend/.env.local.example` shows template

---

## [ ] Task 7: CONFIGURE Supabase database schema

- **IMPLEMENT**: Create tables in Supabase SQL editor
- **DETAILS**:
  ```sql
  -- ============================================
  -- ENTRIES: Date anchor for daily summaries
  -- ============================================
  CREATE TABLE entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, date)
  );

  -- Index for calendar queries (fetch entries by month)
  CREATE INDEX idx_entries_user_date ON entries(user_id, date);

  -- ============================================
  -- BULLETS: Individual bullet points (normalized)
  -- ============================================
  CREATE TABLE bullets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    entry_id UUID REFERENCES entries(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('walkthrough', 'todo', 'shoutout')),
    content TEXT NOT NULL,
    position INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );

  -- Index for fetching bullets by entry
  CREATE INDEX idx_bullets_entry ON bullets(entry_id);
  -- Index for ordering bullets
  CREATE INDEX idx_bullets_entry_type_pos ON bullets(entry_id, type, position);

  -- ============================================
  -- TRANSCRIPTS: Raw voice transcripts
  -- ============================================
  CREATE TABLE transcripts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    entry_id UUID REFERENCES entries(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('walkthrough', 'todo', 'shoutout')),
    content TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(entry_id, type)
  );

  CREATE INDEX idx_transcripts_entry ON transcripts(entry_id);

  -- ============================================
  -- ROLLUPS: Weekly/monthly summary anchors
  -- ============================================
  CREATE TABLE rollups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    period_type TEXT NOT NULL CHECK (period_type IN ('weekly', 'monthly')),
    period_start DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, period_type, period_start)
  );

  CREATE INDEX idx_rollups_user_period ON rollups(user_id, period_type, period_start);

  -- ============================================
  -- ROLLUP_BULLETS: Aggregated bullet points
  -- ============================================
  CREATE TABLE rollup_bullets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    rollup_id UUID REFERENCES rollups(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('accomplishment', 'task', 'highlight')),
    content TEXT NOT NULL,
    position INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );

  CREATE INDEX idx_rollup_bullets_rollup ON rollup_bullets(rollup_id);
  CREATE INDEX idx_rollup_bullets_rollup_type_pos ON rollup_bullets(rollup_id, type, position);

  -- ============================================
  -- ROW LEVEL SECURITY
  -- ============================================

  -- Enable RLS on all tables
  ALTER TABLE entries ENABLE ROW LEVEL SECURITY;
  ALTER TABLE bullets ENABLE ROW LEVEL SECURITY;
  ALTER TABLE transcripts ENABLE ROW LEVEL SECURITY;
  ALTER TABLE rollups ENABLE ROW LEVEL SECURITY;
  ALTER TABLE rollup_bullets ENABLE ROW LEVEL SECURITY;

  -- ENTRIES policies
  CREATE POLICY "Users can view own entries" ON entries
    FOR SELECT USING (auth.uid() = user_id);
  CREATE POLICY "Users can insert own entries" ON entries
    FOR INSERT WITH CHECK (auth.uid() = user_id);
  CREATE POLICY "Users can update own entries" ON entries
    FOR UPDATE USING (auth.uid() = user_id);
  CREATE POLICY "Users can delete own entries" ON entries
    FOR DELETE USING (auth.uid() = user_id);

  -- BULLETS policies (via entry ownership)
  CREATE POLICY "Users can view own bullets" ON bullets
    FOR SELECT USING (
      EXISTS (SELECT 1 FROM entries WHERE entries.id = bullets.entry_id AND entries.user_id = auth.uid())
    );
  CREATE POLICY "Users can insert own bullets" ON bullets
    FOR INSERT WITH CHECK (
      EXISTS (SELECT 1 FROM entries WHERE entries.id = bullets.entry_id AND entries.user_id = auth.uid())
    );
  CREATE POLICY "Users can update own bullets" ON bullets
    FOR UPDATE USING (
      EXISTS (SELECT 1 FROM entries WHERE entries.id = bullets.entry_id AND entries.user_id = auth.uid())
    );
  CREATE POLICY "Users can delete own bullets" ON bullets
    FOR DELETE USING (
      EXISTS (SELECT 1 FROM entries WHERE entries.id = bullets.entry_id AND entries.user_id = auth.uid())
    );

  -- TRANSCRIPTS policies (via entry ownership)
  CREATE POLICY "Users can view own transcripts" ON transcripts
    FOR SELECT USING (
      EXISTS (SELECT 1 FROM entries WHERE entries.id = transcripts.entry_id AND entries.user_id = auth.uid())
    );
  CREATE POLICY "Users can insert own transcripts" ON transcripts
    FOR INSERT WITH CHECK (
      EXISTS (SELECT 1 FROM entries WHERE entries.id = transcripts.entry_id AND entries.user_id = auth.uid())
    );
  CREATE POLICY "Users can update own transcripts" ON transcripts
    FOR UPDATE USING (
      EXISTS (SELECT 1 FROM entries WHERE entries.id = transcripts.entry_id AND entries.user_id = auth.uid())
    );

  -- ROLLUPS policies
  CREATE POLICY "Users can view own rollups" ON rollups
    FOR SELECT USING (auth.uid() = user_id);
  CREATE POLICY "Users can insert own rollups" ON rollups
    FOR INSERT WITH CHECK (auth.uid() = user_id);
  CREATE POLICY "Users can update own rollups" ON rollups
    FOR UPDATE USING (auth.uid() = user_id);
  CREATE POLICY "Users can delete own rollups" ON rollups
    FOR DELETE USING (auth.uid() = user_id);

  -- ROLLUP_BULLETS policies (via rollup ownership)
  CREATE POLICY "Users can view own rollup_bullets" ON rollup_bullets
    FOR SELECT USING (
      EXISTS (SELECT 1 FROM rollups WHERE rollups.id = rollup_bullets.rollup_id AND rollups.user_id = auth.uid())
    );
  CREATE POLICY "Users can insert own rollup_bullets" ON rollup_bullets
    FOR INSERT WITH CHECK (
      EXISTS (SELECT 1 FROM rollups WHERE rollups.id = rollup_bullets.rollup_id AND rollups.user_id = auth.uid())
    );
  CREATE POLICY "Users can update own rollup_bullets" ON rollup_bullets
    FOR UPDATE USING (
      EXISTS (SELECT 1 FROM rollups WHERE rollups.id = rollup_bullets.rollup_id AND rollups.user_id = auth.uid())
    );
  CREATE POLICY "Users can delete own rollup_bullets" ON rollup_bullets
    FOR DELETE USING (
      EXISTS (SELECT 1 FROM rollups WHERE rollups.id = rollup_bullets.rollup_id AND rollups.user_id = auth.uid())
    );

  -- ============================================
  -- HELPER FUNCTION: Update timestamp trigger
  -- ============================================
  CREATE OR REPLACE FUNCTION update_updated_at()
  RETURNS TRIGGER AS $$
  BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
  END;
  $$ LANGUAGE plpgsql;

  CREATE TRIGGER entries_updated_at BEFORE UPDATE ON entries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  CREATE TRIGGER bullets_updated_at BEFORE UPDATE ON bullets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  CREATE TRIGGER rollups_updated_at BEFORE UPDATE ON rollups
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  CREATE TRIGGER rollup_bullets_updated_at BEFORE UPDATE ON rollup_bullets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  ```
- **GOTCHA**: Run this in Supabase SQL Editor, not locally
- **VALIDATE**: Check Supabase Table Editor shows `entries`, `bullets`, `transcripts`, `rollups`, and `rollup_bullets` tables

---

## Phase 1 Completion Checklist

- [ ] Backend directory structure created
- [ ] Backend dependencies defined
- [ ] Backend environment template created
- [ ] Frontend Next.js project initialized
- [ ] Frontend dependencies installed
- [ ] Frontend environment template created
- [ ] Supabase tables and RLS policies configured

**Next**: Proceed to `phase2_backend.md`
