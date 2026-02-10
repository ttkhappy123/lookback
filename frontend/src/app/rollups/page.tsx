'use client';

import { useRouter } from 'next/navigation';
import TabBar from '@/components/TabBar';

export default function RollupsPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gray-50 p-4 pb-24">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-black text-center">Summaries</h1>
        </div>

        {/* Description */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <p className="text-black">
            Generate summaries from your daily entries. Choose weekly or monthly
            views to see aggregated accomplishments, tasks, and highlights.
          </p>
        </div>

        {/* Options */}
        <div className="space-y-4">
          <button
            onClick={() => router.push('/rollups/weekly')}
            className="w-full bg-white rounded-lg shadow p-6 text-left hover:bg-gray-50 transition"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h2 className="text-lg font-bold text-black">Weekly Summary</h2>
                <p className="text-gray-600 text-sm">View and generate weekly rollups</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => router.push('/rollups/monthly')}
            className="w-full bg-white rounded-lg shadow p-6 text-left hover:bg-gray-50 transition"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h2 className="text-lg font-bold text-black">Monthly Summary</h2>
                <p className="text-gray-600 text-sm">View and generate monthly rollups</p>
              </div>
            </div>
          </button>
        </div>
      </div>

      <TabBar />
    </div>
  );
}
