import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import IngestForm from '@/components/IngestForm';

export default async function Dashboard() {
  const tests = await prisma.test.findMany();
  const questionsCount = await prisma.question.count();

  return (
    <div className="p-8 font-sans max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Gaokao Math AI System</h1>
      
      <IngestForm />

      <div className="bg-white shadow rounded-lg p-6 mb-8 border">
        <h2 className="text-xl font-semibold mb-4">Database Stats</h2>
        <p className="text-gray-700">Total Questions Ingested: <span className="font-bold">{questionsCount}</span></p>
      </div>

      <div className="bg-white shadow rounded-lg p-6 mb-8 border">
        <h2 className="text-xl font-semibold mb-4">Generate Test</h2>
        <form action="/api/test/generate" method="POST">
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">Generate New Test</button>
        </form>
      </div>

      <div className="bg-white shadow rounded-lg p-6 border">
        <h2 className="text-xl font-semibold mb-4">Past Tests</h2>
        {tests.length === 0 ? (
          <p className="text-gray-500">No tests generated yet.</p>
        ) : (
          <ul className="space-y-3">
            {tests.map((test: any) => (
              <li key={test.id} className="border-b pb-2">
                <Link href={`/test/${test.id}`} className="text-blue-600 hover:underline">
                  Test #{test.id}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
