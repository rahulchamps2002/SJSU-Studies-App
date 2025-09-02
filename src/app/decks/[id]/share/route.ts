import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { slugify, randomSuffix } from "@/lib/slug";

type Params = { params: { id: string } };

// POST /api/decks/:id/share -> { slug }
export async function POST(_req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const deck = await prisma.deck.findFirst({
      where: { id: params.id, user: { email: session.user.email } },
      select: { id: true, title: true, sharedLink: { select: { slug: true } } },
    });
    if (!deck) return NextResponse.json({ error: "Deck not found" }, { status: 404 });

    if (deck.sharedLink) {
      return NextResponse.json({ slug: deck.sharedLink.slug }); // already exists
    }

    const slugBase = slugify(deck.title || "deck");
    const slug = `${slugBase}-${randomSuffix()}`;

    const link = await prisma.sharedDeckLink.create({
      data: { deckId: deck.id, slug },
      select: { slug: true },
    });

    return NextResponse.json({ slug: link.slug });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create share link" }, { status: 500 });
  }
}
