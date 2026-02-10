-- Lookback Database Schema
-- Run this in Supabase SQL Editor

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

CREATE INDEX idx_bullets_entry ON bullets(entry_id);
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
-- HELPER: Auto-update timestamp trigger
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
