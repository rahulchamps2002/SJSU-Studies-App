import { prisma } from "@/lib/prisma";

export default async function PublicDeckPage({ params }: { params: { slug: string } }) {
  const link = await prisma.sharedDeckLink.findUnique({
    where: { slug: params.slug },
    include: {
      deck: {
        select: {
          title: true,
          description: true,
          flashcards: { select: { id: true, question: true, answer: true }, orderBy: { createdAt: "asc" } },
        },
      },
    },
  });

  if (!link?.deck) {
    return <main className="p-6">Deck not found.</main>;
  }

  const { deck } = link;

  return (
    <main className="max-w-3xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-semibold">{deck.title}</h1>
      {deck.description && <p className="opacity-80">{deck.description}</p>}
      <ul className="space-y-2">
        {deck.flashcards.map((c) => (
          <li key={c.id} className="bg-gray-900 rounded p-3">
            <div><strong>Q:</strong> {c.question}</div>
            <div><strong>A:</strong> {c.answer}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}
