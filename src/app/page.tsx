'use client'

import { useState } from 'react'

export default function GenerateFlashcards() {
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [flashcards, setFlashcards] = useState<{ question: string; answer: string }[]>([])

  const handleGenerate = async () => {
    setLoading(true)
    const res = await fetch('/api/generate-flashcards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes })
    })

    const data = await res.json()
    setFlashcards(data.flashcards)
    setLoading(false)
  }
  return (
    <main className="max-w-3xl mx-auto p-6">
      <h1 className='text-2xl font-semibold mb-4'>AI Flashcard Generator</h1>
      <textarea
        className='w-full h-48 p-4 border rounded mb-4'
        placeholder='Paste your notes here...'
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <button
        onClick={handleGenerate}
        className='bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700'
        disabled={loading}
      >
        {loading ? 'Generating...' : 'Generate Flashcards'}
      </button>

      {flashcards.length > 0 && (
        <div className='mt-6 space-y-4'>
          <h2 className='text-xl font-medium'>Generate Flashcards:</h2>
          {flashcards.map((card, index) => (
            <div key={index} className='border p-4 rounded shadow'>
              <p><strong>Q:</strong> {card.question}</p>
              <p><strong>A:</strong> {card.answer}</p>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}

