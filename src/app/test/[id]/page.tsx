import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';

export default async function TestPage({ params }: { params: { id: string } }) {
  const testId = parseInt(params.id, 10);
  if (isNaN(testId)) return notFound();

  const test = await prisma.test.findUnique({
    where: { id: testId },
    include: {
      items: { include: { question: true } }
    }
  });

  if (!test) return notFound();

  return (
    <div className="p-8 font-sans max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Test #{test.id}</h1>
      
      <div className="space-y-8">
        {test.items.map((item: any, index: number) => (
          <div key={item.id} className="bg-white shadow rounded-lg p-6 border">
            <h3 className="text-lg font-medium mb-2">Question {index + 1}</h3>
            <p className="mb-4 text-gray-800">{item.question.content}</p>
            
            <form action={`/api/test/${test.id}/submit`} method="POST" encType="multipart/form-data" className="mt-4 border-t pt-4">
              <input type="hidden" name="itemId" value={item.id} />
              <div className="flex gap-4 items-center">
                <input type="file" name="answerImage" accept="image/*" className="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-gray-50 file:text-gray-700" />
                <button type="submit" name="action" value="upload" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Upload Answer</button>
                <button type="submit" name="action" value="skip" className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300">Skip</button>
              </div>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
