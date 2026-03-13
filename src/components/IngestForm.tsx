'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function IngestForm() {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [result, setResult] = useState<{ 
    success: boolean; 
    count?: number; 
    questions?: any[]; 
    error?: string;
    debug?: {
      method: string;
      imageCount: number;
      prompt: string;
      rawResponse: string;
      error?: string;
    }
  } | null>(null);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setSelectedIds([]);

    const formData = new FormData(e.currentTarget);
    
    try {
      const res = await fetch('/api/ingest', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      setResult(data);
      if (data.success && data.questions) {
        setSelectedIds(data.questions.map((q: any) => q.id));
      }
    } catch (err) {
      setResult({ success: false, error: 'Failed to upload' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSelected = async () => {
    if (!result?.questions) return;
    setSaving(true);
    
    const questionsToSave = result.questions.filter(q => selectedIds.includes(q.id));
    
    try {
      const res = await fetch('/api/questions/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions: questionsToSave }),
      });
      const data = await res.json();
      if (data.success) {
        alert(`Successfully saved ${data.count} questions!`);
        router.refresh();
        setResult(null);
        setSelectedIds([]);
      }
    } catch (err) {
      alert('Failed to save questions');
    } finally {
      setSaving(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleClearDB = async () => {
    if (!confirm('Are you sure you want to clear ALL questions from the database?')) return;
    try {
      await fetch('/api/questions/clear', { method: 'POST' });
      router.refresh();
    } catch (err) {
      alert('Failed to clear database');
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white shadow rounded-lg p-6 border">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Ingest PDF</h2>
          <button 
            onClick={handleClearDB}
            className="text-xs text-red-600 hover:text-red-800 border border-red-200 px-2 py-1 rounded"
          >
            Clear Database
          </button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex gap-4 items-center">
            <input 
              type="file" 
              name="file" 
              accept="application/pdf" 
              required 
              className="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" 
            />
            <button 
              type="submit" 
              disabled={loading}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-300 transition-colors"
            >
              {loading ? 'Converting & Analyzing...' : 'Upload & Parse'}
            </button>
          </div>
          
          {result && !result.success && (
            <div className="p-3 rounded-md bg-red-50 text-red-800 border border-red-100">
              Error: {result.error}
            </div>
          )}
        </form>
      </div>

      {result && result.success && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {result.questions && result.questions.length > 0 ? (
            <div className="bg-white shadow rounded-lg p-6 border">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Review & Select Questions</h3>
                <button 
                  onClick={handleSaveSelected}
                  disabled={saving || selectedIds.length === 0}
                  className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 disabled:bg-gray-300 transition-colors shadow-sm"
                >
                  {saving ? 'Saving...' : `Save Selected (${selectedIds.length})`}
                </button>
              </div>
              <div className="space-y-4">
                {result.questions.map((q, i) => (
                  <div 
                    key={q.id || i} 
                    className={`p-4 border rounded-lg shadow-sm transition-all cursor-pointer ${
                      selectedIds.includes(q.id) ? 'bg-blue-50 border-blue-300 ring-1 ring-blue-300' : 'bg-gray-50 border-gray-200 opacity-70 hover:opacity-100'
                    }`}
                    onClick={() => toggleSelect(q.id)}
                  >
                    <div className="flex items-start gap-3">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(q.id)}
                        onChange={() => {}} // Handled by div click
                        className="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-2">
                          <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded uppercase">{q.category}</span>
                          <span className={`text-xs font-bold px-2 py-1 rounded uppercase ${
                            q.difficulty === 'hard' ? 'bg-red-100 text-red-800' : 
                            q.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                          }`}>{q.difficulty}</span>
                        </div>
                        <p className="text-gray-800 whitespace-pre-wrap mb-3 font-medium">{q.content}</p>
                        <details className="text-sm" onClick={(e) => e.stopPropagation()}>
                          <summary className="cursor-pointer text-blue-600 hover:underline font-medium">View Solution</summary>
                          <div className="mt-2 p-3 bg-white border border-blue-100 rounded text-gray-700 whitespace-pre-wrap italic">
                            {q.answer}
                          </div>
                        </details>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 shadow rounded-lg p-6 text-amber-800">
              <h3 className="text-lg font-bold mb-2">No Questions Detected</h3>
              <p>The AI didn't find any content matching math questions in the provided images.</p>
            </div>
          )}

          <div className="bg-white shadow rounded-lg p-6 border overflow-hidden">
            <h3 className="text-lg font-semibold mb-4 text-gray-800 border-b pb-2">Technical Logs</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 text-xs">
              <div className="bg-gray-50 p-2 rounded border">
                <span className="text-gray-500 uppercase">Method</span>
                <p className="font-mono font-bold uppercase">{result.debug?.method}</p>
              </div>
              <div className="bg-gray-50 p-2 rounded border">
                <span className="text-gray-500 uppercase">Pages Converted</span>
                <p className="font-mono font-bold">{result.debug?.imageCount}</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">AI Response (JSON Preview)</p>
                <div className="bg-gray-900 text-blue-300 p-4 rounded-md text-xs font-mono overflow-x-auto whitespace-pre-wrap max-h-40 border border-gray-700">
                  {result.debug?.rawResponse || '(No response received)'}
                </div>
              </div>
              {result.debug?.error && (
                <div>
                  <p className="text-[10px] font-bold text-red-400 uppercase mb-1">Worker Error</p>
                  <div className="bg-red-900/10 text-red-600 p-3 rounded-md text-xs font-mono border border-red-200">
                    {result.debug.error}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
