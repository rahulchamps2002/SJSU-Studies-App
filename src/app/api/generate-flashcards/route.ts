import { NextResponse } from "next/server";
import OpenAI from "openai"; // ✅ default import (not { OpenAI })
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

const useGroq = !!process.env.GROQ_API_KEY;
const apiKey = useGroq ? process.env.GROQ_API_KEY : process.env.OPENAI_API_KEY;

if (!apiKey) {
  // Early warn in server logs so you notice immediately
  console.error(
    "[generate-flashcards] Missing API key. " +
      (useGroq
        ? "Set GROQ_API_KEY in .env.local."
        : "Set OPENAI_API_KEY in .env.local, or use GROQ_API_KEY and GROQ_API_BASE_URL.")
  );
}

const openai = new OpenAI({
  apiKey,
  // If using Groq, point to its OpenAI-compatible endpoint. Otherwise default OpenAI base.
  baseURL: useGroq ? (process.env.GROQ_API_BASE_URL ?? "https://api.groq.com/openai/v1") : undefined,
});

export async function POST(req: Request) {
  try {
    // --- Auth ---
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // --- Input ---
    const body = await req.json().catch(() => ({}));
    const {
      notes,
      deckTitle = "Untitled Deck", // ✅ fallback
      deckDescription = "",
      isPublic = false,
    } = body ?? {};

    if (!notes || typeof notes !== "string" || !notes.trim()) {
      return NextResponse.json({ error: "Notes and deckTitle are required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // --- LLM call ---
    if (!apiKey) {
      return NextResponse.json(
        { error: "LLM API key not configured on server" },
        { status: 500 }
      );
    }

    const prompt = `
You are a helpful assistant that creates study flashcards. Based on the following notes, generate concise question and answer pairs.

Notes:
${notes}

Format EXACTLY as:
Q: <question>
A: <answer>
(Repeat for each card)
`.trim();

    const model = process.env.GROQ_MODEL ?? (useGroq ? "llama3-70b-8192" : "gpt-4o-mini");

    const completion = await openai.chat.completions.create({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
    });

    const output = completion.choices?.[0]?.message?.content ?? "";
    if (!output) {
      console.error("[generate-flashcards] Empty model output", completion);
      return NextResponse.json(
        { error: "The model returned no content. Try with more notes or try again." },
        { status: 502 }
      );
    }

    // --- Robust parsing (supports multi-line answers) ---
    const lines = output.split("\n");
    const cards: { question: string; answer: string }[] = [];
    let currentQ: string | null = null;
    let currentA: string[] = [];

    const pushIfComplete = () => {
      if (currentQ && currentA.length) {
        const q = currentQ.trim().replace(/^[-•\d.)\s]+/, "");
        const a = currentA.join(" ").trim();
        if (q && a) cards.push({ question: q, answer: a });
      }
      currentQ = null;
      currentA = [];
    };

    for (const raw of lines) {
      const line = raw.trim();
      if (line.startsWith("Q:")) {
        pushIfComplete();
        currentQ = line.slice(2).trim();
      } else if (line.startsWith("A:")) {
        currentA.push(line.slice(2).trim());
      } else if (currentA.length) {
        currentA.push(line);
      }
    }
    pushIfComplete();

    const flashcards = cards.filter(c => c.question && c.answer).slice(0, 50);
    if (flashcards.length === 0) {
      console.warn("[generate-flashcards] Parsed 0 cards from output:", output);
      return NextResponse.json(
        { error: "Could not parse any flashcards from the model output." },
        { status: 422 }
      );
    }

    // --- Persist ---
    const deck = await prisma.deck.create({
      data: {
        userId: user.id,
        title: deckTitle,
        description: deckDescription,
        isPublic: !!isPublic,
        flashcards: { create: flashcards },
      },
      include: { flashcards: true },
    });

    return NextResponse.json({ deck, flashcards }, { status: 201 });
  } catch (err: any) {
    // Log full server-side error, return sanitized message to client
    console.error("[generate-flashcards] Error:", err?.response?.data ?? err?.message ?? err);
    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV === "development"
            ? `Failed to generate: ${err?.message ?? "Unknown error"}`
            : "Failed to generate and save flashcards",
      },
      { status: 500 }
    );
  }
}
