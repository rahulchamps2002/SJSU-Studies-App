'use client';

import { useState } from 'react';

type Card = { question: string; answer: string };

export default function GenerateFlashcards() {
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [flashcards, setFlashcards] = useState<Card[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setFlashcards([]);
    try {
      const res = await fetch('/api/generate-flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes, deckTitle: 'New Deck' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate');
      setFlashcards(data.flashcards ?? data.deck?.flashcards ?? []);
    } catch (e: any) {
      setError(e.message || 'Unexpected error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">AI Flashcard Generator</h1>

      <label htmlFor="notes" className="sr-only">Notes</label>
      <textarea
        id="notes"
        className="w-full h-48 p-4 border rounded mb-4 bg-gray-800 text-white"
        placeholder="Paste your notes here..."
        value={notes}
        onChange={e => setNotes(e.target.value)}
      />

      <button
        onClick={handleGenerate}
        className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-60"
        disabled={loading || !notes.trim()}
      >
        {loading ? 'Generating...' : 'Generate Flashcards'}
      </button>

      {error && <p className="mt-4 text-red-400">{error}</p>}

      {flashcards.length > 0 && (
        <div className="mt-6 space-y-4">
          {flashcards.map((card, index) => (
            <div key={index} className="border p-4 rounded shadow bg-gray-900">
              <p><strong>Q:</strong> {card.question}</p>
              <p><strong>A:</strong> {card.answer}</p>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
