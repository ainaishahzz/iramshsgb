'use client';

import React from 'react';
import { useLanguage } from '@/lib/i18n';

export function LanguageToggle({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const { lang, setLang } = useLanguage();

  const wrapperClass =
    variant === 'dark'
      ? 'bg-[#024950] border-[#0FA4AF]/40 text-[#AFDDE5]'
      : 'bg-[#AFDDE5]/35 border-[#0FA4AF]/40 text-[#024950]';

  const activeClass = 'bg-[#0FA4AF] text-white shadow-sm';

  const inactiveClass =
    variant === 'dark'
      ? 'text-[#AFDDE5] hover:text-white'
      : 'text-[#024950]/80 hover:text-[#003135]';

  return (
    <div
      className={`inline-flex items-center p-0.5 rounded-full border text-[11px] font-semibold ${wrapperClass}`}
      role="group"
      aria-label="Language switcher"
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2.5 py-1 rounded-full transition ${lang === 'en' ? activeClass : inactiveClass}`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('bm')}
        className={`px-2.5 py-1 rounded-full transition ${lang === 'bm' ? activeClass : inactiveClass}`}
      >
        BM
      </button>
    </div>
  );
}
