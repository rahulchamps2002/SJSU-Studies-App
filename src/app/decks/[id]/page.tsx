import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";

type RouteParams = { id: string };

export default async function DeckDetailPage({
  params,
}: {
  params: Promise<RouteParams>; // 👈 params is a Promise now
}) {
  const { id } = await params;   // 👈 must await
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect(`/signin?callbackUrl=${encodeURIComponent(`/decks/${id}`)}`);
  }

  const deck = await prisma.deck.findFirst({
    where: { id, user: { email: session.user.email! } },
    include: {
      flashcards: { orderBy: { createdAt: "asc" } },
      sharedLink: true,
    },
  });

  if (!deck) notFound();

  return (
    <main className="max-w-3xl mx-auto p-6 space-y-6">
      <Link className="text-sm underline opacity-80" href="/decks">← Back</Link>

      <div className="bg-gray-900 p-4 rounded space-y-2">
        <h1 className="text-2xl font-semibold">{deck.title}</h1>
        {deck.description && <p className="opacity-80">{deck.description}</p>}
        {deck.sharedLink?.slug && (
          <div className="text-sm opacity-80">
            Public: <Link className="underline" href={`/d/${deck.sharedLink.slug}`}>/d/{deck.sharedLink.slug}</Link>
          </div>
        )}
        <Link
          className="inline-block mt-2 px-3 py-2 bg-green-600 rounded hover:bg-green-700"
          href={`/study?deckId=${deck.id}`}
        >
          Study this deck
        </Link>
      </div>

      <section>
        <h2 className="text-xl font-semibold mb-3">Cards ({deck.flashcards.length})</h2>
        {deck.flashcards.length === 0 ? (
          <p className="opacity-80">No cards yet.</p>
        ) : (
          <ul className="space-y-2">
            {deck.flashcards.map((c) => (
              <li key={c.id} className="bg-gray-900 rounded p-3">
                <div><strong>Q:</strong> {c.question}</div>
                <div><strong>A:</strong> {c.answer}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
