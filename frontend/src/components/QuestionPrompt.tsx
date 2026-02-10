'use client';

interface QuestionPromptProps {
  questionNumber: 1 | 2 | 3;
}

const QUESTIONS = {
  1: 'Walk me through your day',
  2: 'To-do list for the future',
  3: 'Any shoutout or highlight of the day?',
};

export default function QuestionPrompt({ questionNumber }: QuestionPromptProps) {
  return (
    <div className="text-center">
      <div className="flex justify-center gap-2 mb-4">
        {[1, 2, 3].map((num) => (
          <div
            key={num}
            className={`w-3 h-3 rounded-full ${
              num === questionNumber
                ? 'bg-blue-500'
                : num < questionNumber
                ? 'bg-green-500'
                : 'bg-gray-300'
            }`}
          />
        ))}
      </div>

      <p className="text-sm text-gray-500 mb-2">
        Question {questionNumber} of 3
      </p>

      <h2 className="text-2xl font-semibold text-gray-800">
        {QUESTIONS[questionNumber]}
      </h2>
    </div>
  );
}
