import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const decks = await prisma.deck.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        description: true,
        isPublic: true,
        createdAt: true,
        _count: { select: { flashcards: true } },
        sharedLink: { select: { slug: true } },
      },
    });

    return NextResponse.json({ decks });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to list decks" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { title, description, flashcards } = await req.json();
    if (!title || !flashcards?.length) {
      return NextResponse.json({ error: "Missing deck title or flashcards" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const deck = await prisma.deck.create({
      data: {
        title,
        description,
        userId: user.id,
        flashcards: {
          create: flashcards.map((f: { question: string; answer: string }) => ({
            question: f.question,
            answer: f.answer,
          })),
        },
      },
      include: { flashcards: true },
    });

    return NextResponse.json(deck, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to save deck" }, { status: 500 });
  }
}
