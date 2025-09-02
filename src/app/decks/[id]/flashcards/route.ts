import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

type Params = { params: { id: string } };

// POST /api/decks/:id/flashcards  -> add flashcards [{question, answer}]
export async function POST(req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const deck = await prisma.deck.findFirst({
      where: { id: params.id, user: { email: session.user.email } },
      select: { id: true },
    });
    if (!deck) return NextResponse.json({ error: "Deck not found" }, { status: 404 });

    const { flashcards } = await req.json();
    if (!Array.isArray(flashcards) || flashcards.length === 0) {
      return NextResponse.json({ error: "flashcards array required" }, { status: 400 });
    }

    const created = await prisma.flashcard.createMany({
      data: flashcards.map((f: { question: string; answer: string }) => ({
        deckId: params.id,
        question: f.question,
        answer: f.answer,
      })),
    });

    return NextResponse.json({ created: created.count });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to add flashcards" }, { status: 500 });
  }
}

// DELETE /api/decks/:id/flashcards  -> remove by ids { ids: string[] }
export async function DELETE(req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const deck = await prisma.deck.findFirst({
      where: { id: params.id, user: { email: session.user.email } },
      select: { id: true },
    });
    if (!deck) return NextResponse.json({ error: "Deck not found" }, { status: 404 });

    const { ids } = await req.json();
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: "ids array required" }, { status: 400 });
    }

    await prisma.flashcard.deleteMany({
      where: { id: { in: ids }, deckId: params.id },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to delete flashcards" }, { status: 500 });
  }
}
