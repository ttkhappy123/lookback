'use client';

import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from 'date-fns';

interface CalendarGridProps {
  month: Date;
  entriesSet: Set<string>; // Set of date strings (YYYY-MM-DD) that have entries
  onDateClick: (date: Date) => void;
  onMonthChange: (date: Date) => void;
}

export default function CalendarGrid({
  month,
  entriesSet,
  onDateClick,
  onMonthChange,
}: CalendarGridProps) {
  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  const today = new Date();

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => onMonthChange(subMonths(month, 1))}
          className="p-3 hover:bg-gray-100 rounded-lg"
        >
          <svg className="w-6 h-6 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <h2 className="text-2xl font-bold text-black">
          {format(month, 'MMMM yyyy')}
        </h2>

        <button
          onClick={() => onMonthChange(addMonths(month, 1))}
          className="p-3 hover:bg-gray-100 rounded-lg"
        >
          <svg className="w-6 h-6 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-2 mb-3">
        {weekDays.map((day) => (
          <div key={day} className="text-center text-base font-semibold text-black py-2">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar days */}
      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const hasEntry = entriesSet.has(dateStr);
          const isCurrentMonth = isSameMonth(day, month);
          const isToday = isSameDay(day, today);

          return (
            <button
              key={dateStr}
              onClick={() => onDateClick(day)}
              className={`
                aspect-square p-3 rounded-xl text-center relative transition-all
                ${isCurrentMonth ? 'text-black' : 'text-gray-300'}
                ${isToday ? 'ring-2 ring-blue-500' : ''}
                ${hasEntry ? 'bg-blue-100 hover:bg-blue-200' : 'hover:bg-gray-100'}
              `}
            >
              <span className="text-lg font-medium">{format(day, 'd')}</span>
              {hasEntry && (
                <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
