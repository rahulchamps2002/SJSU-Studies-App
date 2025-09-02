'use client';

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type DeckRow = {
  id: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  createdAt: string;
  _count: { flashcards: number };
  sharedLink?: { slug: string | null } | null;
};

export default function DecksPage() {
  const [decks, setDecks] = useState<DeckRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/decks", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load decks");
        setDecks(data.decks ?? []);
      } catch (e: any) {
        setError(e.message || "Unexpected error");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <main className="p-6">Loading…</main>;
  if (error) return <main className="p-6 text-red-400">{error}</main>;

  return (
    <main className="max-w-3xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-semibold">My Decks</h1>

      {decks.length === 0 ? (
        <p className="opacity-80">No decks yet. Generate some on the <a className="underline" href="/flashcards">Flashcards</a> page.</p>
      ) : (
        <ul className="space-y-3">
          {decks.map((d) => (
            <li key={d.id} className="bg-gray-900 rounded p-4 flex items-center justify-between">
              <div>
                <div className="font-semibold">{d.title}</div>
                <div className="text-sm opacity-80">{d._count.flashcards} cards • {new Date(d.createdAt).toLocaleString()}</div>
                {d.sharedLink?.slug ? (
                  <div className="text-xs opacity-70">Public link: <a className="underline" href={`/d/${d.sharedLink.slug}`}>/d/{d.sharedLink.slug}</a></div>
                ) : null}
              </div>
              <div className="flex gap-2">
                <button className="px-3 py-2 bg-blue-600 rounded hover:bg-blue-700" onClick={() => router.push(`/decks/${d.id}`)}>
                  Open
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
