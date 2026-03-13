import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const formData = await req.formData();
    const itemId = parseInt(formData.get('itemId') as string, 10);
    const action = formData.get('action') as string;
    
    if (isNaN(itemId)) throw new Error("Invalid item ID");

    // In a full implementation, you'd save the image to a storage bucket and run grading via Gemini Vision.
    // For now, we simulate marking it skipped or uploaded.
    
    if (action === 'skip') {
      console.log(`Item ${itemId} skipped`);
    } else {
      const file = formData.get('answerImage') as File;
      if (file && file.size > 0) {
        console.log(`Image received for item ${itemId}`);
      }
    }

    return NextResponse.redirect(new URL(`/test/${params.id}`, req.url));
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
