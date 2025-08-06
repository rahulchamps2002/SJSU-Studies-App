import type { NextApiRequest, NextApiResponse } from 'next';
import { OpenAI } from 'openai';

const openai = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const { notes } = req.body;
  if (!notes) return res.status(400).json({ error: 'Notes are required' });

  try {
    const prompt = `
You are a helpful assistant that creates study flashcards. Based on the following notes, generate a comprehensive list of question and answer pairs:

Notes:
${notes}

Format your response as:
Q: <question>
A: <answer>
    `;

    const completion = await openai.chat.completions.create({
      model: 'llama3-70b-8192',
      messages: [{ role: 'user', content: prompt }],
    });

    const output = completion.choices[0].message.content || '';

    const flashcards = output.split('\n').reduce((acc, line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('Q:')) {
        acc.push({ question: trimmed.slice(2).trim(), answer: '' });
      } else if (trimmed.startsWith('A:') && acc.length > 0) {
        acc[acc.length - 1].answer = trimmed.slice(2).trim();
      }
      return acc;
    }, [] as { question: string; answer: string }[]);

    res.status(200).json({ flashcards });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate flashcards' });
  }
}
