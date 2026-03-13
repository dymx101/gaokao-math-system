import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const questions = await prisma.question.findMany({ take: 5 });
    
    if (questions.length === 0) {
      return NextResponse.json({ error: 'No questions in database. Please ingest a PDF first.' }, { status: 400 });
    }

    const test = await prisma.test.create({ data: {} });

    for (const q of questions) {
      await prisma.testItem.create({
        data: {
          test: { connect: { id: test.id } },
          question: { connect: { id: q.id } }
        }
      });
    }

    return NextResponse.redirect(new URL(`/test/${test.id}`, req.url));
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
