'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import EntryCard from '@/components/EntryCard';
import { getEntry, updateEntry, addBullet, updateBullet, deleteBullet, BulletCreate, Entry, Bullet } from '@/lib/api';

interface PageProps {
  params: Promise<{ date: string }>;
}

export default function EntryPage({ params }: PageProps) {
  const { date } = use(params);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editable, setEditable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    loadEntry();
  }, [date]);

  const loadEntry = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEntry(date);
      setEntry(data);
    } catch (err) {
      if (err instanceof Error && err.message.includes('404')) {
        setError('No entry for this date');
      } else {
        setError('Failed to load entry');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBulletAdd = async (type: string, content: string) => {
    if (!entry) return;
    try {
      const newBullet = await addBullet(date, { type, content });
      setEntry({
        ...entry,
        bullets: [...entry.bullets, newBullet],
      });
    } catch (err) {
      console.error('Failed to add bullet:', err);
    }
  };

  const handleBulletUpdate = async (bulletId: string, content: string) => {
    if (!entry) return;
    try {
      const updated = await updateBullet(date, bulletId, content);
      setEntry({
        ...entry,
        bullets: entry.bullets.map((b) => (b.id === bulletId ? updated : b)),
      });
    } catch (err) {
      console.error('Failed to update bullet:', err);
    }
  };

  const handleBulletDelete = async (bulletId: string) => {
    if (!entry) return;
    try {
      await deleteBullet(date, bulletId);
      setEntry({
        ...entry,
        bullets: entry.bullets.filter((b) => b.id !== bulletId),
      });
    } catch (err) {
      console.error('Failed to delete bullet:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-lg mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded mb-4 w-1/3" />
            <div className="bg-white rounded-lg shadow p-6">
              <div className="h-6 bg-gray-200 rounded mb-4" />
              <div className="space-y-2">
                <div className="h-4 bg-gray-100 rounded" />
                <div className="h-4 bg-gray-100 rounded" />
                <div className="h-4 bg-gray-100 rounded w-2/3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.push('/calendar')}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-xl font-semibold">Entry</h1>
          {entry && (
            <button
              onClick={() => setEditable(!editable)}
              className={`px-3 py-1 rounded ${
                editable ? 'bg-gray-200' : 'bg-blue-500 text-white'
              }`}
            >
              {editable ? 'Done' : 'Edit'}
            </button>
          )}
          {!entry && <div className="w-16" />}
        </div>

        {error ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500 mb-4">{error}</p>
            <button
              onClick={() => router.push('/record')}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
            >
              Create Entry
            </button>
          </div>
        ) : entry ? (
          <EntryCard
            entry={entry}
            editable={editable}
            onBulletAdd={handleBulletAdd}
            onBulletUpdate={handleBulletUpdate}
            onBulletDelete={handleBulletDelete}
          />
        ) : null}
      </div>
    </div>
  );
}
