'use client';

import { usePathname, useRouter } from 'next/navigation';

export default function TabBar() {
  const pathname = usePathname();
  const router = useRouter();

  const isCalendarActive = pathname === '/calendar' || pathname.startsWith('/entry');
  const isSummaryActive = pathname.startsWith('/rollups');

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 safe-area-pb">
      <div className="max-w-lg mx-auto flex">
        <button
          onClick={() => router.push('/calendar')}
          className={`flex-1 py-4 flex flex-col items-center gap-1 transition ${
            isCalendarActive ? 'text-blue-500' : 'text-gray-400'
          }`}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <span className="text-xs font-medium">Calendar</span>
        </button>

        <button
          onClick={() => router.push('/rollups')}
          className={`flex-1 py-4 flex flex-col items-center gap-1 transition ${
            isSummaryActive ? 'text-blue-500' : 'text-gray-400'
          }`}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <span className="text-xs font-medium">Summaries</span>
        </button>
      </div>
    </div>
  );
}
