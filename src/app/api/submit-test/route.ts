import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import fs from 'fs/promises';
import path from 'path';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const testId = formData.get('testId') as string;

    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: { items: true }
    });

    if (!test) return NextResponse.json({ error: 'Test not found' }, { status: 404 });

    for (const item of test.items) {
      const skip = formData.get(`skip_${item.id}`) === 'true';
      const file = formData.get(`file_${item.id}`) as File | null;

      let fileUrl = null;
      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        const fileName = `${Date.now()}-${file.name}`;
        const filePath = path.join(process.cwd(), 'public', 'uploads', fileName);
        
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, buffer);
        fileUrl = `/uploads/${fileName}`;
      }

      await prisma.testItem.update({
        where: { id: item.id },
        data: {
          skipped: skip,
          userAnswer: fileUrl
        }
      });
    }

    return NextResponse.json({ message: 'Test submitted successfully' });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to submit test' }, { status: 500 });
  }
}
