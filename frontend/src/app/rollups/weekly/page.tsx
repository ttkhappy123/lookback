'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format, getISOWeek, getYear } from 'date-fns';
import WeekPicker from '@/components/WeekPicker';
import RollupCard from '@/components/RollupCard';
import ExportButton from '@/components/ExportButton';
import TabBar from '@/components/TabBar';
import {
  generateWeeklyRollup,
  getWeeklyRollup,
  saveWeeklyRollup,
  exportRollup,
  RollupBullet,
  RollupBulletCreate,
} from '@/lib/api';

export default function WeeklyRollupPage() {
  const router = useRouter();
  const today = new Date();
  const currentWeek = `${getYear(today)}-W${getISOWeek(today).toString().padStart(2, '0')}`;

  const [selectedWeek, setSelectedWeek] = useState(currentWeek);
  const [rollup, setRollup] = useState<{
    id?: string;
    period_type: string;
    period_start: string;
    bullets: RollupBullet[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editable, setEditable] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    loadRollup();
  }, [selectedWeek]);

  const loadRollup = async () => {
    setLoading(true);
    setRollup(null);
    setHasChanges(false);
    try {
      const data = await getWeeklyRollup(selectedWeek);
      if (data) {
        setRollup(data);
      }
    } catch (err) {
      console.error('Failed to load rollup:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const data = await generateWeeklyRollup(selectedWeek);
      setRollup({
        period_type: 'weekly',
        period_start: data.period_start,
        bullets: data.bullets.map((b, idx) => ({
          id: `temp-${idx}`,
          ...b,
        })) as RollupBullet[],
      });
      setEditable(true);
      setHasChanges(true);
    } catch (err) {
      if (err instanceof Error && err.message.includes('404')) {
        alert('No entries found for this week');
      } else {
        console.error('Failed to generate:', err);
        alert('Failed to generate rollup');
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!rollup) return;
    setSaving(true);
    try {
      const bullets: RollupBulletCreate[] = rollup.bullets.map((b) => ({
        type: b.type,
        content: b.content,
        position: b.position,
      }));
      const saved = await saveWeeklyRollup(selectedWeek, bullets);
      setRollup(saved);
      setHasChanges(false);
      setEditable(false);
    } catch (err) {
      console.error('Failed to save:', err);
      alert('Failed to save rollup');
    } finally {
      setSaving(false);
    }
  };

  const handleBulletsChange = (bullets: RollupBullet[]) => {
    if (!rollup) return;
    setRollup({ ...rollup, bullets });
    setHasChanges(true);
  };

  const handleExport = async (format: 'clipboard' | 'download') => {
    return exportRollup('weekly', selectedWeek, format === 'download' ? 'markdown' : 'text');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 pb-24">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.push('/rollups')}
            className="text-black hover:text-gray-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-xl font-bold text-black">Weekly Summary</h1>
          <div className="w-6" />
        </div>

        {/* Week picker */}
        <div className="mb-6">
          <WeekPicker selectedWeek={selectedWeek} onChange={setSelectedWeek} />
        </div>

        {/* Content */}
        {loading ? (
          <div className="bg-white rounded-lg shadow p-8">
            <div className="animate-pulse space-y-4">
              <div className="h-6 bg-gray-200 rounded w-1/2" />
              <div className="h-4 bg-gray-100 rounded" />
              <div className="h-4 bg-gray-100 rounded" />
              <div className="h-4 bg-gray-100 rounded w-2/3" />
            </div>
          </div>
        ) : rollup ? (
          <>
            <RollupCard
              rollup={rollup}
              editable={editable}
              onBulletsChange={handleBulletsChange}
            />

            <div className="mt-6 flex flex-col gap-4">
              <div className="flex gap-3">
                <button
                  onClick={() => setEditable(!editable)}
                  className="flex-1 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  {editable ? 'Cancel Edit' : 'Edit'}
                </button>
                {hasChanges && (
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex-1 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                )}
              </div>

              {rollup.id && (
                <ExportButton onExport={handleExport} />
              )}
            </div>
          </>
        ) : (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500 mb-4">No summary for this week yet</p>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
            >
              {generating ? 'Generating...' : 'Generate Summary'}
            </button>
          </div>
        )}
      </div>

      <TabBar />
    </div>
  );
}
