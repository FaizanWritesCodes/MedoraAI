'use client';

import { BookOpen } from 'lucide-react';
import { Card } from '@/components/ui/card';

export default function KnowledgeBasePage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-cyan-600" />
          Offline Medical Knowledge Base (RAG)
        </h1>
        <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
          Local FAISS vector search across verified medical clinical guidelines, with exact page and document source attribution.
        </p>
      </div>

      <Card className="p-8 text-center text-gray-500 dark:text-slate-400">
        <BookOpen className="w-10 h-10 mx-auto mb-2 text-cyan-500" />
        <h3 className="font-semibold text-gray-800 dark:text-slate-200">Offline Medical RAG Index</h3>
        <p className="text-xs mt-1">Local FAISS + SentenceTransformers document indexing arrives in Phase 5.</p>
      </Card>
    </div>
  );
}
