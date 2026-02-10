'use client';

import { format, startOfWeek, endOfWeek, addWeeks, subWeeks, getISOWeek, getYear } from 'date-fns';

interface WeekPickerProps {
  selectedWeek: string; // ISO week format: 2026-W05
  onChange: (week: string) => void;
}

export default function WeekPicker({ selectedWeek, onChange }: WeekPickerProps) {
  // Parse the ISO week string
  const [yearStr, weekStr] = selectedWeek.split('-W');
  const year = parseInt(yearStr);
  const week = parseInt(weekStr);

  // Get the date of the first day of this week
  const jan1 = new Date(year, 0, 1);
  const daysToMonday = (8 - jan1.getDay()) % 7;
  const firstMonday = new Date(year, 0, 1 + daysToMonday);
  const weekStart = addWeeks(firstMonday, week - 1);
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });

  const handlePrevWeek = () => {
    const prevWeekStart = subWeeks(weekStart, 1);
    const prevYear = getYear(prevWeekStart);
    const prevWeek = getISOWeek(prevWeekStart);
    onChange(`${prevYear}-W${prevWeek.toString().padStart(2, '0')}`);
  };

  const handleNextWeek = () => {
    const nextWeekStart = addWeeks(weekStart, 1);
    const nextYear = getYear(nextWeekStart);
    const nextWeek = getISOWeek(nextWeekStart);
    onChange(`${nextYear}-W${nextWeek.toString().padStart(2, '0')}`);
  };

  return (
    <div className="flex items-center justify-between bg-white rounded-lg shadow px-4 py-3">
      <button
        onClick={handlePrevWeek}
        className="p-2 hover:bg-gray-100 rounded"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <div className="text-center">
        <div className="text-lg font-semibold">
          Week {week}, {year}
        </div>
        <div className="text-sm text-gray-500">
          {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d')}
        </div>
      </div>

      <button
        onClick={handleNextWeek}
        className="p-2 hover:bg-gray-100 rounded"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}
