'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AudioRecorder from '@/components/AudioRecorder';
import QuestionPrompt from '@/components/QuestionPrompt';
import BulletList from '@/components/BulletList';
import { transcribeAudio, processTranscript } from '@/lib/api';

type QuestionNumber = 1 | 2 | 3;
type InputMode = 'voice' | 'text';

interface RecordingData {
  transcript: string;
  bullets: { content: string; position: number }[];
}

const QUESTION_TYPES: Record<QuestionNumber, string> = {
  1: 'walkthrough',
  2: 'todo',
  3: 'shoutout',
};

export default function RecordPage() {
  const [currentQuestion, setCurrentQuestion] = useState<QuestionNumber>(1);
  const [recordings, setRecordings] = useState<Record<number, RecordingData>>({});
  const [processing, setProcessing] = useState(false);
  const [showBullets, setShowBullets] = useState(false);
  const [inputMode, setInputMode] = useState<InputMode>('voice');
  const [textInput, setTextInput] = useState('');
  const router = useRouter();

  const handleRecordingComplete = async (audioBlob: Blob) => {
    setProcessing(true);
    try {
      // Transcribe audio
      const transcript = await transcribeAudio(audioBlob);

      // Process transcript into bullets
      const questionType = QUESTION_TYPES[currentQuestion];
      const bullets = await processTranscript(transcript, questionType);

      // Store recording data
      setRecordings((prev) => ({
        ...prev,
        [currentQuestion]: {
          transcript,
          bullets: bullets.map((content, idx) => ({ content, position: idx })),
        },
      }));

      setShowBullets(true);
    } catch (err) {
      console.error('Processing failed:', err);
      alert('Failed to process recording. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleTextSubmit = async () => {
    if (!textInput.trim()) return;

    setProcessing(true);
    try {
      // Process text input into bullets
      const questionType = QUESTION_TYPES[currentQuestion];
      const bullets = await processTranscript(textInput, questionType);

      // Store data
      setRecordings((prev) => ({
        ...prev,
        [currentQuestion]: {
          transcript: textInput,
          bullets: bullets.map((content, idx) => ({ content, position: idx })),
        },
      }));

      setShowBullets(true);
      setTextInput('');
    } catch (err) {
      console.error('Processing failed:', err);
      alert('Failed to process text. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleNext = () => {
    setShowBullets(false);
    setTextInput('');
    if (currentQuestion < 3) {
      setCurrentQuestion((prev) => (prev + 1) as QuestionNumber);
    } else {
      // Store recordings in sessionStorage for review page
      sessionStorage.setItem('recordings', JSON.stringify(recordings));
      router.push('/review');
    }
  };

  const handleBulletsChange = (updatedBullets: { content: string; position: number }[]) => {
    setRecordings((prev) => ({
      ...prev,
      [currentQuestion]: {
        ...prev[currentQuestion],
        bullets: updatedBullets,
      },
    }));
  };

  const handleReset = () => {
    setShowBullets(false);
    setTextInput('');
  };

  const currentRecording = recordings[currentQuestion];

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-xl font-semibold text-black">Daily Summary</h1>
          <button
            onClick={() => router.push('/calendar')}
            className="text-black hover:text-gray-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </button>
        </div>

        {/* Question */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <QuestionPrompt questionNumber={currentQuestion} />

          <div className="mt-8">
            {processing ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4" />
                <p className="text-gray-500">Processing...</p>
              </div>
            ) : showBullets && currentRecording ? (
              <div>
                <div className="mb-4 p-3 bg-gray-50 rounded text-sm text-gray-600">
                  <strong>Input:</strong> {currentRecording.transcript}
                </div>

                <BulletList
                  title="Generated Bullets"
                  bullets={currentRecording.bullets}
                  editable
                  onChange={handleBulletsChange}
                />

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={handleReset}
                    className="flex-1 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Try Again
                  </button>
                  <button
                    onClick={handleNext}
                    className="flex-1 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                  >
                    {currentQuestion < 3 ? 'Next Question' : 'Review & Save'}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {/* Input Mode Toggle */}
                <div className="flex justify-center mb-6">
                  <div className="inline-flex rounded-lg border border-gray-200 p-1">
                    <button
                      onClick={() => setInputMode('voice')}
                      className={`px-4 py-2 rounded-md text-sm font-medium transition ${
                        inputMode === 'voice'
                          ? 'bg-blue-500 text-white'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        </svg>
                        Voice
                      </span>
                    </button>
                    <button
                      onClick={() => setInputMode('text')}
                      className={`px-4 py-2 rounded-md text-sm font-medium transition ${
                        inputMode === 'text'
                          ? 'bg-blue-500 text-white'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Type
                      </span>
                    </button>
                  </div>
                </div>

                {/* Voice Input */}
                {inputMode === 'voice' && (
                  <AudioRecorder onRecordingComplete={handleRecordingComplete} />
                )}

                {/* Text Input */}
                {inputMode === 'text' && (
                  <div className="space-y-4">
                    <textarea
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Type what you did today..."
                      rows={5}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                    <button
                      onClick={handleTextSubmit}
                      disabled={!textInput.trim()}
                      className="w-full py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Process with AI
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Skip option */}
        {!showBullets && !processing && (
          <button
            onClick={handleNext}
            className="w-full text-gray-500 hover:text-gray-700 py-2"
          >
            Skip this question
          </button>
        )}
      </div>
    </div>
  );
}
