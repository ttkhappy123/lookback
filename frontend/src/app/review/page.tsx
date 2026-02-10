'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import BulletList from '@/components/BulletList';
import { saveEntry, BulletCreate } from '@/lib/api';

interface RecordingData {
  transcript: string;
  bullets: { content: string; position: number }[];
}

export default function ReviewPage() {
  const [recordings, setRecordings] = useState<Record<number, RecordingData>>({});
  const [saving, setSaving] = useState(false);
  const [showTranscripts, setShowTranscripts] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const stored = sessionStorage.getItem('recordings');
    if (stored) {
      setRecordings(JSON.parse(stored));
    } else {
      router.push('/record');
    }
  }, [router]);

  const handleBulletsChange = (questionNum: number) => (
    updatedBullets: { content: string; position: number }[]
  ) => {
    setRecordings((prev) => ({
      ...prev,
      [questionNum]: {
        ...prev[questionNum],
        bullets: updatedBullets,
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const today = format(new Date(), 'yyyy-MM-dd');

      // Convert recordings to bullets
      const bullets: BulletCreate[] = [];
      const transcripts: { type: string; content: string }[] = [];

      const typeMap: Record<number, string> = {
        1: 'walkthrough',
        2: 'todo',
        3: 'shoutout',
      };

      for (const [questionNum, data] of Object.entries(recordings)) {
        const type = typeMap[parseInt(questionNum)];
        if (data.bullets) {
          data.bullets.forEach((bullet, idx) => {
            bullets.push({
              type,
              content: bullet.content,
              position: idx,
            });
          });
        }
        if (data.transcript) {
          transcripts.push({
            type,
            content: data.transcript,
          });
        }
      }

      await saveEntry(today, bullets, transcripts);

      // Clear session storage
      sessionStorage.removeItem('recordings');

      router.push('/calendar');
    } catch (err) {
      console.error('Failed to save:', err);
      alert('Failed to save entry. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const getTitleForQuestion = (num: number) => {
    switch (num) {
      case 1:
        return 'What I did';
      case 2:
        return 'To-dos';
      case 3:
        return 'Highlights';
      default:
        return '';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.push('/record')}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-xl font-semibold">Review Entry</h1>
          <div className="w-6" />
        </div>

        <p className="text-gray-500 mb-6 text-center">
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>

        {/* Bullet sections */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          {[1, 2, 3].map((questionNum) => (
            <BulletList
              key={questionNum}
              title={getTitleForQuestion(questionNum)}
              bullets={recordings[questionNum]?.bullets || []}
              editable
              onChange={handleBulletsChange(questionNum)}
            />
          ))}
        </div>

        {/* Transcripts toggle */}
        <button
          onClick={() => setShowTranscripts(!showTranscripts)}
          className="w-full text-left text-gray-500 mb-4 flex items-center gap-2"
        >
          <svg
            className={`w-4 h-4 transition-transform ${showTranscripts ? 'rotate-90' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          Raw Transcripts
        </button>

        {showTranscripts && (
          <div className="bg-gray-100 rounded-lg p-4 mb-6 space-y-4">
            {[1, 2, 3].map((questionNum) => (
              recordings[questionNum]?.transcript && (
                <div key={questionNum}>
                  <p className="text-sm font-medium text-gray-700 mb-1">
                    {getTitleForQuestion(questionNum)}:
                  </p>
                  <p className="text-sm text-gray-600">
                    {recordings[questionNum].transcript}
                  </p>
                </div>
              )
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={() => router.push('/record')}
            className="flex-1 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Back
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Entry'}
          </button>
        </div>
      </div>
    </div>
  );
}
