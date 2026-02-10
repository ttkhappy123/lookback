'use client';

import { format, parse, addMonths, subMonths } from 'date-fns';

interface MonthPickerProps {
  selectedMonth: string; // YYYY-MM format
  onChange: (month: string) => void;
}

export default function MonthPicker({ selectedMonth, onChange }: MonthPickerProps) {
  const date = parse(selectedMonth, 'yyyy-MM', new Date());

  const handlePrevMonth = () => {
    const prevMonth = subMonths(date, 1);
    onChange(format(prevMonth, 'yyyy-MM'));
  };

  const handleNextMonth = () => {
    const nextMonth = addMonths(date, 1);
    onChange(format(nextMonth, 'yyyy-MM'));
  };

  return (
    <div className="flex items-center justify-between bg-white rounded-lg shadow px-4 py-3">
      <button
        onClick={handlePrevMonth}
        className="p-2 hover:bg-gray-100 rounded"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <div className="text-lg font-semibold">
        {format(date, 'MMMM yyyy')}
      </div>

      <button
        onClick={handleNextMonth}
        className="p-2 hover:bg-gray-100 rounded"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}
