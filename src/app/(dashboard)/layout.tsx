'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { usePrototype } from '@/lib/prototype-store';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { currentUser, isHydrated } = usePrototype();

  useEffect(() => {
    if (isHydrated && !currentUser) {
      router.replace('/login');
    }
  }, [currentUser, isHydrated, router]);

  if (!isHydrated || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f7fb]">
        <div className="text-sm text-slate-500">Loading workspace...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex gap-3 p-3 bg-[#f4f7fb]">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 gap-3">
        <Topbar />
        <main className="flex-1 px-3 py-2 sm:px-4 sm:py-3 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
