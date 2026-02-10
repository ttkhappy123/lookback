import * as mockApi from './mock-api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '';
const DEMO_MODE = !API_URL || API_URL === '';

// === Types ===

export interface Bullet {
  id: string;
  type: 'walkthrough' | 'todo' | 'shoutout';
  content: string;
  position: number;
}

export interface Transcript {
  id: string;
  type: string;
  content: string;
}

export interface Entry {
  id: string;
  date: string;
  bullets: Bullet[];
  transcripts?: Transcript[];
  created_at: string;
  updated_at: string;
}

export interface RollupBullet {
  id: string;
  type: 'accomplishment' | 'task' | 'highlight';
  content: string;
  position: number;
}

export interface Rollup {
  id: string;
  period_type: 'weekly' | 'monthly';
  period_start: string;
  bullets: RollupBullet[];
  created_at: string;
  updated_at: string;
}

export interface BulletCreate {
  type: string;
  content: string;
  position?: number;
}

export interface RollupBulletCreate {
  type: string;
  content: string;
  position?: number;
}

// === Token Management ===

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('auth_token');
}

export function setToken(token: string): void {
  localStorage.setItem('auth_token', token);
}

export function clearToken(): void {
  localStorage.removeItem('auth_token');
}

// === API Helpers ===

async function fetchAPI<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || 'Request failed');
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

// === Auth ===

export async function login(email: string, password: string): Promise<string> {
  if (DEMO_MODE) return mockApi.mockLogin(email, password);

  const data = await fetchAPI<{ access_token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setToken(data.access_token);
  return data.access_token;
}

export async function register(email: string, password: string): Promise<void> {
  if (DEMO_MODE) return mockApi.mockRegister(email, password);

  await fetchAPI('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function logout(): void {
  clearToken();
}

export function isDemoMode(): boolean {
  return DEMO_MODE;
}

// === Voice ===

export async function transcribeAudio(audioBlob: Blob): Promise<string> {
  if (DEMO_MODE) return mockApi.mockTranscribeAudio(audioBlob);

  const token = getToken();
  const formData = new FormData();
  formData.append('file', audioBlob, 'recording.webm');

  const response = await fetch(`${API_URL}/voice/transcribe`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Transcription failed');
  }

  const data = await response.json();
  return data.transcript;
}

export async function processTranscript(
  transcript: string,
  questionType: string
): Promise<string[]> {
  if (DEMO_MODE) return mockApi.mockProcessTranscript(transcript, questionType);

  const data = await fetchAPI<{ bullets: string[] }>('/entries/process', {
    method: 'POST',
    body: JSON.stringify({ transcript, question_type: questionType }),
  });
  return data.bullets;
}

// === Entries ===

export async function saveEntry(
  date: string,
  bullets: BulletCreate[],
  transcripts?: { type: string; content: string }[]
): Promise<Entry> {
  if (DEMO_MODE) return mockApi.mockSaveEntry(date, bullets, transcripts);

  return fetchAPI<Entry>('/entries', {
    method: 'POST',
    body: JSON.stringify({ date, bullets, transcripts }),
  });
}

export async function getEntries(month: string): Promise<Entry[]> {
  if (DEMO_MODE) return mockApi.mockGetEntries(month);

  return fetchAPI<Entry[]>(`/entries?month=${month}`);
}

export async function getEntry(date: string): Promise<Entry> {
  if (DEMO_MODE) return mockApi.mockGetEntry(date);

  return fetchAPI<Entry>(`/entries/${date}`);
}

export async function updateEntry(date: string, bullets: BulletCreate[]): Promise<Entry> {
  if (DEMO_MODE) return mockApi.mockUpdateEntry(date, bullets);

  return fetchAPI<Entry>(`/entries/${date}`, {
    method: 'PUT',
    body: JSON.stringify({ bullets }),
  });
}

export async function deleteEntry(date: string): Promise<void> {
  if (DEMO_MODE) return;

  await fetchAPI(`/entries/${date}`, { method: 'DELETE' });
}

// === Individual Bullet Operations ===

export async function addBullet(
  date: string,
  bullet: BulletCreate
): Promise<Bullet> {
  if (DEMO_MODE) return mockApi.mockAddBullet(date, bullet);

  return fetchAPI<Bullet>(`/entries/${date}/bullets`, {
    method: 'POST',
    body: JSON.stringify(bullet),
  });
}

export async function updateBullet(
  date: string,
  bulletId: string,
  content: string
): Promise<Bullet> {
  if (DEMO_MODE) return mockApi.mockUpdateBullet(date, bulletId, content);

  return fetchAPI<Bullet>(`/entries/${date}/bullets/${bulletId}`, {
    method: 'PUT',
    body: JSON.stringify({ content }),
  });
}

export async function deleteBullet(date: string, bulletId: string): Promise<void> {
  if (DEMO_MODE) return mockApi.mockDeleteBullet(date, bulletId);

  await fetchAPI(`/entries/${date}/bullets/${bulletId}`, { method: 'DELETE' });
}

// === Rollups ===

export async function generateWeeklyRollup(
  week: string
): Promise<{ bullets: RollupBulletCreate[]; period_start: string }> {
  if (DEMO_MODE) return mockApi.mockGenerateWeeklyRollup(week);

  return fetchAPI(`/rollups/weekly/generate?week=${week}`, { method: 'POST' });
}

export async function generateMonthlyRollup(
  month: string
): Promise<{ bullets: RollupBulletCreate[]; period_start: string }> {
  if (DEMO_MODE) return mockApi.mockGenerateMonthlyRollup(month);

  return fetchAPI(`/rollups/monthly/generate?month=${month}`, { method: 'POST' });
}

export async function getWeeklyRollup(week: string): Promise<Rollup | null> {
  if (DEMO_MODE) return mockApi.mockGetWeeklyRollup(week);

  return fetchAPI<Rollup | null>(`/rollups/weekly?week=${week}`);
}

export async function getMonthlyRollup(month: string): Promise<Rollup | null> {
  if (DEMO_MODE) return mockApi.mockGetMonthlyRollup(month);

  return fetchAPI<Rollup | null>(`/rollups/monthly?month=${month}`);
}

export async function saveWeeklyRollup(
  week: string,
  bullets: RollupBulletCreate[]
): Promise<Rollup> {
  if (DEMO_MODE) return mockApi.mockSaveWeeklyRollup(week, bullets);

  return fetchAPI<Rollup>(`/rollups/weekly/${week}`, {
    method: 'PUT',
    body: JSON.stringify({
      period_type: 'weekly',
      period_start: week,
      bullets,
    }),
  });
}

export async function saveMonthlyRollup(
  month: string,
  bullets: RollupBulletCreate[]
): Promise<Rollup> {
  if (DEMO_MODE) return mockApi.mockSaveMonthlyRollup(month, bullets);

  return fetchAPI<Rollup>(`/rollups/monthly/${month}`, {
    method: 'PUT',
    body: JSON.stringify({
      period_type: 'monthly',
      period_start: month,
      bullets,
    }),
  });
}

export async function exportRollup(
  type: 'weekly' | 'monthly',
  period: string,
  format: 'text' | 'markdown' = 'text'
): Promise<string> {
  if (DEMO_MODE) return mockApi.mockExportRollup(type, period, format);

  const data = await fetchAPI<{ content: string }>(
    `/rollups/export?type=${type}&period=${period}&format=${format}`
  );
  return data.content;
}
