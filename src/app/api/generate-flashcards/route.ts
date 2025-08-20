import { NextResponse } from "next/server";
import { OpenAI } from "openai";
import { prisma } from "@/lib/prisma";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { notes, userId, deckTitle, deckDescription, isPublic } = body;

    if (!notes || !userId || !deckTitle) {
      return NextResponse.json(
        { error: "Notes, userId, and deckTitle are required" },
        { status: 400 }
      );
    }

    const prompt = `
You are a helpful assistant that creates study flashcards. Based on the following notes, generate question and answer pairs:

Notes:
${notes}

Format your response as:
Q: <question>
A: <answer>
    `;

    const completion = await openai.chat.completions.create({
      model: "llama3-70b-8192",
      messages: [{ role: "user", content: prompt }],
    });

    const output = completion.choices[0].message?.content || "";

    const flashcards = output
      .split("\n")
      .map((line) => line.trim())
      .reduce(
        (acc: { question: string; answer: string }[], line) => {
          if (line.startsWith("Q:"))
            acc.push({ question: line.slice(2).trim(), answer: "" });
          else if (line.startsWith("A:") && acc.length > 0)
            acc[acc.length - 1].answer = line.slice(2).trim();
          return acc;
        },
        []
      )
      .filter((f) => f.question && f.answer);

    const deck = await prisma.deck.create({
      data: {
        userId,
        title: deckTitle,
        description: deckDescription || "",
        isPublic: !!isPublic,
        flashcards: {
          create: flashcards,
        },
      },
      include: { flashcards: true },
    });

    return NextResponse.json({ deck });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Failed to generate and save flashcards" },
      { status: 500 }
    );
  }
}
