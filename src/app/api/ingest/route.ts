import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { fromBuffer } from 'pdf2pic';
import { writeFile, mkdir, rm } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('GEMINI_API_KEY is not defined in environment variables');
}
const genAI = new GoogleGenerativeAI(apiKey || '');

export async function POST(req: NextRequest) {
  const tempDir = join(process.cwd(), 'temp_pdf_images');
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    let questions = [];
    let debugInfo: any = {
      method: 'visual',
      imageCount: 0,
      prompt: '',
      rawResponse: '',
      error: null
    };

    console.log("Starting visual/image-based extraction with pdf2pic...");
    
    // Ensure temp directory exists
    if (!existsSync(tempDir)) {
      await mkdir(tempDir, { recursive: true });
    }

    try {
      const options = {
        density: 150,
        saveFilename: "page",
        savePath: tempDir,
        format: "jpeg",
        width: 800,
      };

      const convert = fromBuffer(buffer, options);
      const results = await convert.bulk(-1); // Convert all pages
      
      debugInfo.imageCount = results.length;
      console.log(`Converted PDF to ${results.length} images.`);
      
      if (results.length === 0) {
        throw new Error("PDF converter returned 0 images.");
      }

      const imageParts = results.map((res: any) => ({
        inlineData: {
          data: res.base64,
          mimeType: "image/jpeg"
        }
      }));

      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      
      const prompt = `You are a math question extractor. I have provided images of a document. 
      Extract ALL math questions, including their content, formulas, and multiple choice options if present.
      Return a STRICT JSON array of objects. Do not wrap in markdown blocks, just the raw JSON array.
      If no questions are found, return an empty array [].
      Each object must have:
      - "id": string (temporary unique id, e.g. "q1", "q2")
      - "content": string (the full question text)
      - "answer": string (the correct answer or a detailed explanation/solution)
      - "category": string (e.g. algebra, geometry, calculus, etc.)
      - "difficulty": string ("easy", "medium", or "hard")`;

      debugInfo.prompt = prompt;

      const result = await model.generateContent([prompt, ...imageParts]);
      const response = await result.response;
      const outputText = response.text();
      debugInfo.rawResponse = outputText;
      
      const jsonString = outputText.replace(/```json\n?|\n?```/g, '').trim();
      questions = JSON.parse(jsonString);
    } catch (visualError: any) {
      console.error("Visual extraction failed:", visualError);
      debugInfo.error = visualError.message;
      return NextResponse.json({ success: false, error: visualError.message, debug: debugInfo });
    }

    return NextResponse.json({ success: true, count: questions.length, questions, debug: debugInfo });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  } finally {
    // Clean up temp directory
    try {
      if (existsSync(tempDir)) {
        await rm(tempDir, { recursive: true, force: true });
      }
    } catch (cleanupError) {
      console.error("Failed to clean up temp directory:", cleanupError);
    }
  }
}
