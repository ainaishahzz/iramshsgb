'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage } from '@/lib/i18n';
import { LanguageToggle } from '@/components/ui/LanguageToggle';

function getSafeRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/dashboard';
  }
  return raw;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signInWithSupabase } = usePrototype();
  const { lang, t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTarget = getSafeRedirect(searchParams.get('redirect'));
  const hasCustomRedirect = searchParams.get('redirect') !== null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmed = email.trim();
    if (!trimmed || !password) {
      setError(
        lang === 'bm'
          ? 'Sila masukkan e-mel dan kata laluan anda.'
          : 'Please enter your email and password.'
      );
      return;
    }

    if (!trimmed.includes('@')) {
      setError(
        lang === 'bm'
          ? 'Sila masukkan alamat e-mel yang sah.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const { error: authError } = await signInWithSupabase(trimmed, password);
      if (authError) {
        setError(authError);
        setSubmitting(false);
        return;
      }

      setSuccess(
        lang === 'bm'
          ? 'Log masuk berjaya! Mengalihkan...'
          : 'Login successful! Redirecting...'
      );
      router.refresh();
      router.push(redirectTarget);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected login error.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Institutional Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-[#003135] text-[#AFDDE5] p-10 flex-col justify-between border-r border-[#024950]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 w-[380px] h-[380px] rounded-full opacity-35 blur-3xl"
          style={{
            background: 'radial-gradient(circle, #0FA4AF 0%, #024950 55%, transparent 75%)',
          }}
        />
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="bg-white px-3 py-1.5 rounded-lg inline-flex items-center gap-2.5 shadow-sm"
            >
              <img
                src="/images/kkm-logo.png"
                alt="KKM Hospital Sungai Buloh Logo"
                className="h-7 w-auto object-contain"
              />
              <img
                src="/images/irams-logo.png"
                alt="IRAMS Logo"
                className="h-6 w-auto object-contain"
              />
            </Link>
            <LanguageToggle variant="dark" />
          </div>
          <h1 className="text-2xl font-semibold text-white mt-10 leading-snug">
            {t('systemFull')}
          </h1>
          <p className="text-sm text-[#AFDDE5]/90 mt-3 leading-relaxed">{t('loginSubtitle')}</p>
        </div>

        <div className="relative z-10 space-y-4 border-t border-[#024950] pt-6 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-[#AFDDE5]/60 uppercase tracking-wider text-[10px]">
                Form Reference
              </div>
              <div className="font-mono text-white mt-1">{t('formRef')}</div>
            </div>
            <div>
              <div className="text-[#AFDDE5]/60 uppercase tracking-wider text-[10px]">
                Helpdesk Service
              </div>
              <div className="text-white mt-1">24 Hours</div>
            </div>
          </div>
          <div className="text-[11px] text-[#AFDDE5]/70">
            {t('itDept')} • {t('hospitalName')}
          </div>
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center p-6 sm:p-10 bg-[#f4f8f9]">
        <div className="w-full max-w-sm mb-3 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#024950] hover:text-[#0FA4AF]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t('back')}
          </Link>
          <div className="lg:hidden">
            <LanguageToggle variant="light" />
          </div>
        </div>

        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-lg p-6 sm:p-7 shadow-sm">
          <div className="mb-5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#0FA4AF] font-semibold">
              {t('hospitalName')}
            </div>
            <h2 className="text-lg font-semibold text-[#003135] mt-1">{t('loginHeading')}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t('loginPrompt')}</p>
          </div>

          {hasCustomRedirect && (
            <div className="mb-4 p-2.5 rounded-md bg-[#AFDDE5]/30 border border-[#0FA4AF]/40 text-xs text-[#024950]">
              {lang === 'bm'
                ? 'Sila log masuk untuk meneruskan ke halaman yang diminta.'
                : 'Please sign in to continue to your requested page.'}
            </div>
          )}

          {error && (
            <div className="mb-4 p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email / E-mel
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="name@hospital.gov.my"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0FA4AF] focus:border-[#0FA4AF]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('loginPasswordLabel')}
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0FA4AF] focus:border-[#0FA4AF]"
                  required
                />
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-[#024950] hover:bg-[#003135] disabled:opacity-60 text-white text-sm font-medium rounded-md transition flex items-center justify-center gap-2"
            >
              {submitting ? 'Signing in...' : t('loginContinue')}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f4f8f9] text-xs text-slate-500">
          Loading...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
