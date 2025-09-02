import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sm2Update } from "@/lib/sm2";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { flashcardId, quality } = await req.json();
  if (!flashcardId || typeof quality !== "number" || quality < 0 || quality > 5) {
    return NextResponse.json({ error: "flashcardId and quality (0-5) required" }, { status: 400 });
  }

  // Get or create review row
  const existing = await prisma.review.findFirst({
    where: { userId: user.id, flashcardId },
  });

  const prevInterval = existing?.intervalDays ?? 1;
  const prevReps = existing?.repetitions ?? 0;
  const prevEF = existing?.easeFactor ?? 2.5;

  const { intervalDays, repetitions, easeFactor, nextReviewDue } =
    sm2Update(quality, prevInterval, prevReps, prevEF);

  const updated = await prisma.review.upsert({
    where: { id: existing?.id ?? "___nonexistent___" }, // force create if none
    create: {
      userId: user.id,
      flashcardId,
      lastReviewed: new Date(),
      nextReviewDue,
      intervalDays,
      easeFactor,
      repetitions,
    },
    update: {
      lastReviewed: new Date(),
      nextReviewDue,
      intervalDays,
      easeFactor,
      repetitions,
    },
  });

  return NextResponse.json({ review: updated });
}
