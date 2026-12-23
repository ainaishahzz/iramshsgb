'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('IRAMS Client Error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f8f9] p-6">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="text-xs font-mono uppercase tracking-wider text-red-600 font-semibold">
          IRAMS Runtime Error
        </div>
        <h2 className="text-lg font-semibold text-[#003135]">Something went wrong</h2>
        <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-md border border-slate-200 break-words">
          {error.message || 'An unexpected client-side error occurred.'}
        </p>
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={reset}
            className="px-4 py-2 rounded-md bg-[#024950] hover:bg-[#003135] text-white text-xs font-medium transition"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="px-4 py-2 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
