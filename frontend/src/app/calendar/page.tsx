'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import CalendarGrid from '@/components/CalendarGrid';
import TabBar from '@/components/TabBar';
import { getEntries } from '@/lib/api';

export default function CalendarPage() {
  const [month, setMonth] = useState(new Date());
  const [entriesSet, setEntriesSet] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    loadEntries();
  }, [month]);

  const loadEntries = async () => {
    setLoading(true);
    try {
      const monthStr = format(month, 'yyyy-MM');
      const entries = await getEntries(monthStr);
      const dates = new Set(entries.map((e) => e.date));
      setEntriesSet(dates);
    } catch (err) {
      console.error('Failed to load entries:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDateClick = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    router.push(`/entry/${dateStr}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 pb-24">
      <div className="max-w-lg mx-auto">
        {/* Title and Add Button Row */}
        <div className="flex items-center justify-between mb-4">
          <div className="w-12" /> {/* Spacer for centering */}
          <h1 className="text-2xl font-bold text-black">Lookback</h1>
          <button
            onClick={() => router.push('/record')}
            className="w-12 h-12 bg-blue-500 text-white rounded-full hover:bg-blue-600 flex items-center justify-center shadow-lg"
            title="New Entry"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>

        {/* Calendar */}
        {loading ? (
          <div className="bg-white rounded-lg shadow p-8">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded mb-4" />
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 35 }).map((_, i) => (
                  <div key={i} className="aspect-square bg-gray-100 rounded" />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <CalendarGrid
            month={month}
            entriesSet={entriesSet}
            onDateClick={handleDateClick}
            onMonthChange={setMonth}
          />
        )}

        {/* Quick stats */}
        <div className="mt-4 text-center">
          <p className="text-gray-500 text-sm">
            {entriesSet.size} {entriesSet.size === 1 ? 'entry' : 'entries'} in {format(month, 'MMMM yyyy')}
          </p>
        </div>
      </div>

      <TabBar />
    </div>
  );
}
