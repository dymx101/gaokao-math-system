import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const category = formData.get('category') as string;
    const difficulty = formData.get('difficulty') as string;
    const count = parseInt(formData.get('count') as string) || 5;

    // Fetch questions matching criteria
    const questions = await prisma.question.findMany({
      where: {
        category,
        difficulty
      },
      take: count
    });

    if (questions.length === 0) {
      return NextResponse.json({ error: 'No questions found' }, { status: 404 });
    }

    // Create a new test
    const test = await prisma.test.create({
      data: {
        items: {
          create: questions.map(q => ({
            questionId: q.id
          }))
        }
      }
    });

    return NextResponse.redirect(new URL(`/test/${test.id}`, req.url));
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to generate test' }, { status: 500 });
  }
}
