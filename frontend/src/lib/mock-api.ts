// Mock API for demo mode - no backend required

import type { Entry, Bullet, Rollup, RollupBullet, BulletCreate, RollupBulletCreate } from './api';

// Simulated delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// In-memory storage
let mockEntries: Map<string, Entry> = new Map();
let mockRollups: Map<string, Rollup> = new Map();
let bulletIdCounter = 1;

// Initialize with some sample data
const today = new Date().toISOString().split('T')[0];
const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

mockEntries.set(yesterday, {
  id: 'entry-1',
  date: yesterday,
  bullets: [
    { id: 'b1', type: 'walkthrough', content: 'Completed the API integration for user authentication', position: 0 },
    { id: 'b2', type: 'walkthrough', content: 'Fixed bug in the payment processing flow', position: 1 },
    { id: 'b3', type: 'walkthrough', content: 'Attended sprint planning and code review sessions', position: 2 },
    { id: 'b4', type: 'todo', content: 'Review pull requests from the team', position: 0 },
    { id: 'b5', type: 'todo', content: 'Update documentation for new endpoints', position: 1 },
    { id: 'b6', type: 'shoutout', content: 'Thanks to Sarah for helping debug the auth issue', position: 0 },
  ],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

// Demo mode flag
export const DEMO_MODE = !process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_URL === '';

// === Auth (mock) ===
export async function mockLogin(email: string, password: string): Promise<string> {
  await delay(500);
  localStorage.setItem('auth_token', 'demo-token-12345');
  localStorage.setItem('demo_user', email);
  return 'demo-token-12345';
}

export async function mockRegister(email: string, password: string): Promise<void> {
  await delay(500);
}

// === Voice (mock) ===
export async function mockTranscribeAudio(audioBlob: Blob): Promise<string> {
  await delay(1500); // Simulate processing time

  const mockTranscripts = [
    "Today I worked on the new feature implementation. Had a good meeting with the design team about the upcoming changes. Also fixed a couple of bugs that were reported yesterday.",
    "I need to follow up on the code review comments. Also should schedule a meeting with the backend team about the API changes. Don't forget to update the test cases.",
    "Big shoutout to the team for shipping the release on time. Really appreciated everyone's help during the crunch time.",
  ];

  return mockTranscripts[Math.floor(Math.random() * mockTranscripts.length)];
}

export async function mockProcessTranscript(transcript: string, questionType: string): Promise<string[]> {
  await delay(1000);

  const mockBullets: Record<string, string[]> = {
    walkthrough: [
      'Worked on new feature implementation',
      'Met with design team about upcoming changes',
      'Fixed bugs reported yesterday',
    ],
    todo: [
      'Follow up on code review comments',
      'Schedule meeting with backend team',
      'Update test cases',
    ],
    shoutout: [
      'Team shipped release on time',
      'Appreciated everyone\'s help during crunch',
    ],
  };

  return mockBullets[questionType] || ['Sample bullet point'];
}

// === Entries (mock) ===
export async function mockSaveEntry(
  date: string,
  bullets: BulletCreate[],
  transcripts?: { type: string; content: string }[]
): Promise<Entry> {
  await delay(300);

  const entry: Entry = {
    id: `entry-${Date.now()}`,
    date,
    bullets: bullets.map((b, idx) => ({
      id: `b${bulletIdCounter++}`,
      type: b.type as 'walkthrough' | 'todo' | 'shoutout',
      content: b.content,
      position: b.position ?? idx,
    })),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  mockEntries.set(date, entry);
  return entry;
}

export async function mockGetEntries(month: string): Promise<Entry[]> {
  await delay(200);

  const [year, monthNum] = month.split('-').map(Number);
  const entries: Entry[] = [];

  mockEntries.forEach((entry) => {
    const entryDate = new Date(entry.date);
    if (entryDate.getFullYear() === year && entryDate.getMonth() + 1 === monthNum) {
      entries.push(entry);
    }
  });

  return entries;
}

export async function mockGetEntry(date: string): Promise<Entry> {
  await delay(200);

  const entry = mockEntries.get(date);
  if (!entry) {
    throw new Error('404: Entry not found');
  }
  return entry;
}

export async function mockUpdateEntry(date: string, bullets: BulletCreate[]): Promise<Entry> {
  await delay(300);

  const existing = mockEntries.get(date);
  if (!existing) {
    throw new Error('404: Entry not found');
  }

  const updated: Entry = {
    ...existing,
    bullets: bullets.map((b, idx) => ({
      id: `b${bulletIdCounter++}`,
      type: b.type as 'walkthrough' | 'todo' | 'shoutout',
      content: b.content,
      position: b.position ?? idx,
    })),
    updated_at: new Date().toISOString(),
  };

  mockEntries.set(date, updated);
  return updated;
}

export async function mockAddBullet(date: string, bullet: BulletCreate): Promise<Bullet> {
  await delay(200);

  const entry = mockEntries.get(date);
  if (!entry) throw new Error('404: Entry not found');

  const newBullet: Bullet = {
    id: `b${bulletIdCounter++}`,
    type: bullet.type as 'walkthrough' | 'todo' | 'shoutout',
    content: bullet.content,
    position: bullet.position ?? entry.bullets.length,
  };

  entry.bullets.push(newBullet);
  return newBullet;
}

export async function mockUpdateBullet(date: string, bulletId: string, content: string): Promise<Bullet> {
  await delay(200);

  const entry = mockEntries.get(date);
  if (!entry) throw new Error('404: Entry not found');

  const bullet = entry.bullets.find(b => b.id === bulletId);
  if (!bullet) throw new Error('404: Bullet not found');

  bullet.content = content;
  return bullet;
}

export async function mockDeleteBullet(date: string, bulletId: string): Promise<void> {
  await delay(200);

  const entry = mockEntries.get(date);
  if (!entry) throw new Error('404: Entry not found');

  entry.bullets = entry.bullets.filter(b => b.id !== bulletId);
}

// === Rollups (mock) ===
export async function mockGenerateWeeklyRollup(week: string): Promise<{ bullets: RollupBulletCreate[]; period_start: string }> {
  await delay(1500);

  return {
    period_start: week,
    bullets: [
      { type: 'accomplishment', content: 'Completed API integration project', position: 0 },
      { type: 'accomplishment', content: 'Fixed 5 critical bugs', position: 1 },
      { type: 'accomplishment', content: 'Onboarded 2 new team members', position: 2 },
      { type: 'task', content: 'Completed: User authentication flow', position: 0 },
      { type: 'task', content: 'In progress: Database optimization', position: 1 },
      { type: 'task', content: 'Upcoming: API documentation update', position: 2 },
      { type: 'highlight', content: 'Shipped major release ahead of schedule', position: 0 },
      { type: 'highlight', content: 'Received positive feedback from stakeholders', position: 1 },
    ],
  };
}

export async function mockGenerateMonthlyRollup(month: string): Promise<{ bullets: RollupBulletCreate[]; period_start: string }> {
  await delay(1500);

  return {
    period_start: month,
    bullets: [
      { type: 'accomplishment', content: 'Delivered 3 major features', position: 0 },
      { type: 'accomplishment', content: 'Reduced bug count by 40%', position: 1 },
      { type: 'accomplishment', content: 'Improved test coverage to 85%', position: 2 },
      { type: 'task', content: 'Completed all Q1 OKRs', position: 0 },
      { type: 'task', content: 'Set up CI/CD pipeline', position: 1 },
      { type: 'highlight', content: 'Team velocity increased by 25%', position: 0 },
      { type: 'highlight', content: 'Zero production incidents', position: 1 },
    ],
  };
}

export async function mockGetWeeklyRollup(week: string): Promise<Rollup | null> {
  await delay(200);
  return mockRollups.get(`weekly-${week}`) || null;
}

export async function mockGetMonthlyRollup(month: string): Promise<Rollup | null> {
  await delay(200);
  return mockRollups.get(`monthly-${month}`) || null;
}

export async function mockSaveWeeklyRollup(week: string, bullets: RollupBulletCreate[]): Promise<Rollup> {
  await delay(300);

  const rollup: Rollup = {
    id: `rollup-${Date.now()}`,
    period_type: 'weekly',
    period_start: week,
    bullets: bullets.map((b, idx) => ({
      id: `rb${bulletIdCounter++}`,
      type: b.type as 'accomplishment' | 'task' | 'highlight',
      content: b.content,
      position: b.position ?? idx,
    })),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  mockRollups.set(`weekly-${week}`, rollup);
  return rollup;
}

export async function mockSaveMonthlyRollup(month: string, bullets: RollupBulletCreate[]): Promise<Rollup> {
  await delay(300);

  const rollup: Rollup = {
    id: `rollup-${Date.now()}`,
    period_type: 'monthly',
    period_start: month,
    bullets: bullets.map((b, idx) => ({
      id: `rb${bulletIdCounter++}`,
      type: b.type as 'accomplishment' | 'task' | 'highlight',
      content: b.content,
      position: b.position ?? idx,
    })),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  mockRollups.set(`monthly-${month}`, rollup);
  return rollup;
}

export async function mockExportRollup(
  type: 'weekly' | 'monthly',
  period: string,
  format: 'text' | 'markdown'
): Promise<string> {
  const rollup = type === 'weekly'
    ? await mockGetWeeklyRollup(period)
    : await mockGetMonthlyRollup(period);

  if (!rollup) throw new Error('404: Rollup not found');

  const accomplishments = rollup.bullets.filter(b => b.type === 'accomplishment');
  const tasks = rollup.bullets.filter(b => b.type === 'task');
  const highlights = rollup.bullets.filter(b => b.type === 'highlight');

  if (format === 'markdown') {
    return `# ${type === 'weekly' ? 'Weekly' : 'Monthly'} Summary - ${period}

## Key Accomplishments
${accomplishments.map(a => `- ${a.content}`).join('\n')}

## Tasks Summary
${tasks.map(t => `- ${t.content}`).join('\n')}

## Highlights
${highlights.map(h => `- ${h.content}`).join('\n')}`;
  }

  return `${type === 'weekly' ? 'Weekly' : 'Monthly'} Summary - ${period}

KEY ACCOMPLISHMENTS:
${accomplishments.map(a => `• ${a.content}`).join('\n')}

TASKS SUMMARY:
${tasks.map(t => `• ${t.content}`).join('\n')}

HIGHLIGHTS:
${highlights.map(h => `• ${h.content}`).join('\n')}`;
}
