import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const now = new Date();

  // Get cards due or never reviewed
  const due = await prisma.flashcard.findMany({
    where: {
      OR: [
        { reviews: { some: { userId: user.id, nextReviewDue: { lte: now } } } },
        { reviews: { none: { userId: user.id } } },
      ],
    },
    select: {
      id: true,
      question: true,
      answer: true,
      deckId: true,
      reviews: {
        where: { userId: user.id },
        select: { id: true, intervalDays: true, repetitions: true, easeFactor: true, nextReviewDue: true },
        take: 1,
      },
    },
    take: 50,
  });

  return NextResponse.json({ due });
}
