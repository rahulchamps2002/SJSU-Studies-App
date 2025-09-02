'use client';

import { useEffect, useState } from 'react';

type DueCard = {
  id: string;
  question: string;
  answer: string;
  deckId: string;
  reviews: { id: string; intervalDays: number; repetitions: number; easeFactor: number }[];
};

export default function StudyPage() {
  const [queue, setQueue] = useState<DueCard[]>([]);
  const [showAnswer, setShowAnswer] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const res = await fetch("/api/review/due");
      const data = await res.json();
      setQueue(data.due ?? []);
      setLoading(false);
    })();
  }, []);

  const grade = async (flashcardId: string, quality: number) => {
    await fetch("/api/review/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flashcardId, quality }),
    });
    setShowAnswer(false);
    setQueue(prev => prev.slice(1));
  };

  if (loading) return <main className="p-6">Loading…</main>;
  if (queue.length === 0) return <main className="p-6">No cards due 🎉</main>;

  const card = queue[0];

  return (
    <main className="max-w-xl mx-auto p-6 space-y-4">
      <div className="bg-gray-900 p-6 rounded-xl">
        <h2 className="text-lg font-semibold mb-2">Question</h2>
        <p>{card.question}</p>
      </div>

      {showAnswer ? (
        <div className="bg-gray-800 p-6 rounded-xl">
          <h2 className="text-lg font-semibold mb-2">Answer</h2>
          <p>{card.answer}</p>
        </div>
      ) : null}

      <div className="flex gap-2">
        {!showAnswer ? (
          <button onClick={() => setShowAnswer(true)} className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-700">
            Show Answer
          </button>
        ) : (
          <>
            {[0,1,2,3,4,5].map(q => (
              <button
                key={q}
                onClick={() => grade(card.id, q)}
                className="px-3 py-2 bg-green-600 rounded hover:bg-green-700"
                title={`Grade ${q}`}
              >
                {q}
              </button>
            ))}
          </>
        )}
      </div>
    </main>
  );
}
