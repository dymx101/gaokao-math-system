import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const { questions } = await req.json();

    if (!questions || !Array.isArray(questions)) {
      return NextResponse.json({ error: 'Invalid questions data' }, { status: 400 });
    }

    const created = [];
    for (const q of questions) {
      const newQuestion = await prisma.question.create({
        data: {
          content: q.content,
          answer: q.answer,
          category: q.category || 'general',
          difficulty: q.difficulty || 'medium',
        }
      });
      created.push(newQuestion);
    }

    return NextResponse.json({ success: true, count: created.length });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
