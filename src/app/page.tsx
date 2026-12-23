'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  FilePlus2,
  Headphones,
  HelpCircle,
  Info,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  UserCircle,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { usePrototype } from '@/lib/prototype-store';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { RevealOnScroll } from '@/components/ui/RevealOnScroll';

export default function HomePage() {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const { currentUser } = usePrototype();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const navigateProtected = (targetPath: string) => {
    if (currentUser) {
      router.push(targetPath);
    } else {
      router.push(`/login?redirect=${encodeURIComponent(targetPath)}`);
    }
  };

  const services = [
    {
      title: t('svcSubmitTitle'),
      desc: t('svcSubmitDesc'),
      icon: FilePlus2,
      action: () => navigateProtected('/complaints/new'),
      accent: 'bg-[#AFDDE5]/45 text-[#024950] group-hover:bg-[#024950] group-hover:text-white',
    },
    {
      title: t('svcTrackTitle'),
      desc: t('svcTrackDesc'),
      icon: Search,
      action: () => navigateProtected('/complaints'),
      accent: 'bg-[#AFDDE5]/45 text-[#0FA4AF] group-hover:bg-[#0FA4AF] group-hover:text-white',
    },
    {
      title: t('svcSupportTitle'),
      desc: t('svcSupportDesc'),
      icon: Headphones,
      action: () => {
        document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
      },
      accent: 'bg-[#964734]/10 text-[#964734] group-hover:bg-[#964734] group-hover:text-white',
    },
    {
      title: t('svcFaqTitle'),
      desc: t('svcFaqDesc'),
      icon: HelpCircle,
      action: () => {
        document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' });
      },
      accent: 'bg-[#AFDDE5]/45 text-[#003135] group-hover:bg-[#003135] group-hover:text-white',
    },
  ];

  const steps = [
    { num: '01', title: t('step1Title'), desc: t('step1Desc'), icon: FilePlus2 },
    { num: '02', title: t('step2Title'), desc: t('step2Desc'), icon: ClipboardCheck },
    { num: '03', title: t('step3Title'), desc: t('step3Desc'), icon: Wrench },
    { num: '04', title: t('step4Title'), desc: t('step4Desc'), icon: CheckCircle2 },
  ];

  const benefits = [
    { title: t('ben1Title'), desc: t('ben1Desc'), icon: Layers },
    { title: t('ben2Title'), desc: t('ben2Desc'), icon: Search },
    { title: t('ben3Title'), desc: t('ben3Desc'), icon: ShieldCheck },
    { title: t('ben4Title'), desc: t('ben4Desc'), icon: Sparkles },
  ];

  const faqs = [
    { q: t('faq1Q'), a: t('faq1A'), icon: Info },
    { q: t('faq2Q'), a: t('faq2A'), icon: Users },
    { q: t('faq3Q'), a: t('faq3A'), icon: FilePlus2 },
    { q: t('faq4Q'), a: t('faq4A'), icon: Clock },
    { q: t('faq5Q'), a: t('faq5A'), icon: Search },
    { q: t('faq6Q'), a: t('faq6A'), icon: AlertCircle },
    { q: t('faq7Q'), a: t('faq7A'), icon: XCircle },
    { q: t('faq8Q'), a: t('faq8A'), icon: CheckCircle2 },
    { q: t('faq9Q'), a: t('faq9A'), icon: LifeBuoy },
  ];

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#f4f8f9] text-[#003135]">
      {/* Sticky Clean White Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <img
              src="/images/kkm-logo.png"
              alt="KKM Hospital Sungai Buloh Logo"
              className="h-9 w-auto object-contain"
            />
            <img
              src="/images/irams-logo.png"
              alt="IRAMS Logo"
              className="h-8 w-auto object-contain"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#003135]">
            <a href="#top" className="text-[#0FA4AF] font-semibold transition">
              {t('navHome')}
            </a>
            <a href="#how-it-works" className="hover:text-[#0FA4AF] transition">
              {t('navAbout')}
            </a>
            <a href="#services" className="hover:text-[#0FA4AF] transition">
              {t('navServices')}
            </a>
            <a href="#faq" className="hover:text-[#0FA4AF] transition">
              {t('navFaq')}
            </a>
            <a href="#contact" className="hover:text-[#0FA4AF] transition">
              {t('navContact')}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <LanguageToggle variant="light" />
            {currentUser ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#AFDDE5] bg-[#AFDDE5]/20 hover:bg-[#AFDDE5]/40 text-xs font-medium text-[#003135] transition"
                >
                  <UserCircle className="w-3.5 h-3.5 text-[#024950]" />
                  <span className="max-w-[120px] truncate">{currentUser.Name}</span>
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#024950] hover:bg-[#003135] text-white text-xs font-semibold shadow-sm transition"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  Dashboard
                </Link>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#024950] hover:bg-[#003135] text-white text-xs font-semibold shadow-sm transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                {t('signIn')}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* 1. Centered Hero Section (Matching Reference Layout + Theme Palette) */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200/70">
        {/* Flowing soft wave / ambient backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 15% 20%, rgba(175, 221, 229, 0.42), transparent 60%), radial-gradient(ellipse 70% 55% at 88% 75%, rgba(15, 164, 175, 0.14), transparent 60%), radial-gradient(ellipse 50% 45% at 80% 15%, rgba(150, 71, 52, 0.06), transparent 60%)',
          }}
        />
        {/* Subtle decorative SVG wave lines */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 left-0 w-full h-36 opacity-30"
        >
          <path
            fill="#AFDDE5"
            d="M0,224L80,213.3C160,203,320,181,480,186.7C640,192,800,224,960,229.3C1120,235,1280,213,1360,202.7L1440,192L1440,320L1360,320C1280,320,1120,320,960,320C800,320,640,320,480,320C320,320,160,320,80,320L0,320Z"
          />
        </svg>

        <div className="relative z-10 max-w-5xl mx-auto px-6 py-16 lg:py-20 text-center">
          {/* Top Centered Question Headline */}
          <h1 className="animate-fade-slide-up text-xl sm:text-3xl font-medium text-[#003135] tracking-tight max-w-3xl mx-auto">
            {lang === 'bm'
              ? 'Anda mengalami masalah atau ingin membuat permohonan berkaitan IT ?'
              : 'Experiencing an IT issue or need to submit a request?'}
          </h1>

          {/* Center Brand Showcase with Flanking Healthcare-IT Illustrations */}
          <div className="animate-fade-slide-up-delay-1 mt-10 mb-8 flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10">
            {/* Left Illustration: Hospital Staff & Mobile/Workstation Ticket */}
            <div className="hidden sm:block w-36 md:w-44 animate-float-slow shrink-0">
              <svg
                viewBox="0 0 180 150"
                className="w-full h-auto"
                role="img"
                aria-label="Hospital Staff IT Request Illustration"
              >
                <rect x="28" y="14" width="84" height="122" rx="12" fill="#FFFFFF" stroke="#003135" strokeWidth="2.5" />
                <rect x="36" y="24" width="68" height="100" rx="6" fill="#AFDDE5" opacity="0.35" />
                {/* Staff figure */}
                <circle cx="64" cy="56" r="14" fill="#FFFFFF" stroke="#003135" strokeWidth="2" />
                <path d="M56 54c2-4 14-4 16 0" stroke="#003135" strokeWidth="2" strokeLinecap="round" fill="none" />
                <path d="M44 106c0-14 9-24 20-24s20 10 20 24" fill="#FFFFFF" stroke="#003135" strokeWidth="2" />
                {/* Floating Ticket Cards */}
                <rect x="92" y="28" width="64" height="24" rx="6" fill="#964734" />
                <rect x="100" y="36" width="38" height="4" rx="2" fill="#FFFFFF" />
                <rect x="100" y="43" width="24" height="3" rx="1.5" fill="#AFDDE5" />
                <rect x="98" y="60" width="58" height="22" rx="6" fill="#0FA4AF" />
                <rect x="106" y="68" width="36" height="4" rx="2" fill="#FFFFFF" />
                <rect x="98" y="90" width="58" height="22" rx="6" fill="#024950" />
                <rect x="106" y="98" width="32" height="4" rx="2" fill="#AFDDE5" />
              </svg>
            </div>

            {/* Center IRAMS Official Logo & Title */}
            <div className="flex flex-col items-center">
              <img
                src="/images/irams-logo.png"
                alt="IRAMS Official Logo"
                className="h-20 sm:h-24 w-auto object-contain drop-shadow-sm"
              />
              <div className="text-[11px] sm:text-xs font-semibold tracking-[0.22em] text-[#003135] uppercase mt-2">
                {t('systemFull')}
              </div>
              <div className="text-xs sm:text-sm font-bold tracking-[0.38em] text-[#024950] uppercase mt-3">
                HOSPITAL SUNGAI BULOH
              </div>
            </div>

            {/* Right Illustration: IT Support & Monitoring Dashboard */}
            <div className="hidden sm:block w-36 md:w-44 animate-float-slow shrink-0">
              <svg
                viewBox="0 0 180 150"
                className="w-full h-auto"
                role="img"
                aria-label="IT Support Desk Illustration"
              >
                {/* Dashboard Screen */}
                <rect x="18" y="18" width="92" height="68" rx="8" fill="#003135" />
                <rect x="26" y="28" width="44" height="6" rx="3" fill="#0FA4AF" />
                <rect x="26" y="40" width="76" height="8" rx="3" fill="#024950" />
                <rect x="26" y="54" width="60" height="8" rx="3" fill="#024950" />
                {/* Alert Card */}
                <rect x="10" y="64" width="48" height="48" rx="8" fill="#024950" stroke="#AFDDE5" strokeWidth="1.5" />
                <circle cx="34" cy="82" r="9" fill="#964734" />
                <path d="M30 82l3 3 5-5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <rect x="20" y="98" width="28" height="4" rx="2" fill="#AFDDE5" />
                {/* Technician figure */}
                <circle cx="128" cy="54" r="14" fill="#0FA4AF" />
                <path d="M106 112c0-16 10-26 22-26s22 10 22 26" fill="#024950" />
                <path d="M96 118c18 14 48 14 66-2" stroke="#964734" strokeWidth="3" strokeLinecap="round" fill="none" />
              </svg>
            </div>
          </div>

          {/* Sub-prompt & Two Pill CTA Buttons */}
          <p className="animate-fade-slide-up-delay-2 text-sm text-slate-600 mb-5">
            {lang === 'bm' ? 'Lapor atau mohon sekarang!' : 'Report or request now!'}
          </p>

          <div className="animate-fade-slide-up-delay-3 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigateProtected('/complaints/new')}
              className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-[#024950] hover:bg-[#003135] text-white text-sm font-semibold shadow-sm hover:shadow transition"
            >
              <FilePlus2 className="w-4 h-4" />
              {lang === 'bm' ? 'Mulakan' : t('heroCtaSubmit')}
            </button>

            <button
              type="button"
              onClick={() => navigateProtected('/complaints')}
              className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-[#0FA4AF] hover:bg-[#024950] text-white text-sm font-semibold shadow-sm hover:shadow transition"
            >
              <Search className="w-4 h-4" />
              {lang === 'bm' ? 'Semak' : t('heroCtaTrack')}
            </button>
          </div>
        </div>
      </section>

      {/* 3. Quick Access / Services Section */}
      <section id="services" className="max-w-6xl mx-auto px-6 py-16 w-full">
        <RevealOnScroll>
          <div className="mb-9">
            <h2 className="text-2xl font-bold text-[#003135] tracking-tight">
              {t('servicesTitle')}
            </h2>
            <p className="text-sm text-slate-600 mt-1">{t('servicesSub')}</p>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {services.map((svc, idx) => {
            const Icon = svc.icon;
            return (
              <RevealOnScroll key={svc.title} delayMs={idx * 70}>
                <button
                  type="button"
                  onClick={svc.action}
                  className="group w-full h-full text-left bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:-translate-y-1 hover:border-[#0FA4AF] transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 transition-colors duration-200 ${svc.accent}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-semibold text-[#003135] group-hover:text-[#024950] transition">
                      {svc.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{svc.desc}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center text-xs font-semibold text-[#024950]">
                    <span className="group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              </RevealOnScroll>
            );
          })}
        </div>
      </section>

      {/* 4. How It Works Section */}
      <section id="how-it-works" className="bg-white border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <RevealOnScroll>
            <div className="mb-10">
              <h2 className="text-2xl font-bold text-[#003135] tracking-tight">
                {t('howTitle')}
              </h2>
              <p className="text-sm text-slate-600 mt-1">{t('howSub')}</p>
            </div>
          </RevealOnScroll>

          <div className="relative grid grid-cols-1 md:grid-cols-4 gap-6">
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-9 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-[#AFDDE5] via-[#0FA4AF] to-[#AFDDE5]"
            />

            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <RevealOnScroll key={step.num} delayMs={idx * 90}>
                  <div className="relative bg-[#f4f8f9] border border-slate-200 rounded-2xl p-5 hover:border-[#0FA4AF] hover:bg-white transition">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 rounded-xl bg-[#024950] text-white flex items-center justify-center shadow-sm relative z-10">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#024950] bg-[#AFDDE5]/50 border border-[#0FA4AF]/30 px-2 py-0.5 rounded-md">
                        {step.num}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#003135]">{step.title}</h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{step.desc}</p>
                  </div>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. System Highlights / Benefits */}
      <section className="max-w-6xl mx-auto px-6 py-16 w-full">
        <RevealOnScroll>
          <div className="mb-9">
            <h2 className="text-2xl font-bold text-[#003135] tracking-tight">
              {t('benefitsTitle')}
            </h2>
            <p className="text-sm text-slate-600 mt-1">{t('benefitsSub')}</p>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {benefits.map((ben, idx) => {
            const Icon = ben.icon;
            return (
              <RevealOnScroll key={ben.title} delayMs={idx * 70}>
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-[#0FA4AF] transition flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#AFDDE5]/40 border border-[#0FA4AF]/30 text-[#024950] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#003135]">{ben.title}</h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{ben.desc}</p>
                  </div>
                </div>
              </RevealOnScroll>
            );
          })}
        </div>
      </section>

      {/* 6. Interactive FAQ Accordion */}
      <section id="faq" className="bg-white border-t border-slate-200/80">
        <div className="max-w-4xl mx-auto px-6 py-16">
          <RevealOnScroll>
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-[#003135] tracking-tight">
                {t('faqTitle')}
              </h2>
              <p className="text-sm text-slate-600 mt-1">{t('faqSub')}</p>
            </div>
          </RevealOnScroll>

          <div className="space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              const Icon = item.icon;
              return (
                <div
                  key={item.q}
                  className={`border rounded-xl overflow-hidden transition-all duration-200 ${
                    isOpen
                      ? 'border-[#0FA4AF] bg-[#AFDDE5]/20 shadow-sm'
                      : 'border-slate-200 bg-slate-50/50 hover:border-[#0FA4AF]/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 transition"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isOpen
                            ? 'bg-[#024950] text-white'
                            : 'bg-white border border-slate-200 text-[#024950]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span
                        className={`text-sm font-semibold ${
                          isOpen ? 'text-[#003135]' : 'text-[#003135]'
                        }`}
                      >
                        {item.q}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#024950] shrink-0 transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-all duration-300 ease-in-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-5 pb-4 pt-3 text-xs text-slate-600 leading-relaxed border-t border-[#AFDDE5]/60 bg-white">
                        {item.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Still Need Help? CTA */}
          <RevealOnScroll delayMs={100}>
            <div className="mt-8 rounded-2xl bg-gradient-to-r from-[#AFDDE5]/35 via-white to-[#AFDDE5]/25 border border-[#0FA4AF]/40 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#964734] text-white flex items-center justify-center shrink-0">
                  <Headphones className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#003135]">{t('stillNeedHelpTitle')}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{t('stillNeedHelpDesc')}</p>
                </div>
              </div>
              <a
                href="#contact"
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#024950] hover:bg-[#003135] text-white text-xs font-semibold shadow-sm shrink-0 transition"
              >
                {t('stillNeedHelpCta')}
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 7. Contact / IT Support Directory */}
      <section id="contact" className="max-w-6xl mx-auto px-6 py-16 w-full">
        <RevealOnScroll>
          <div className="mb-9">
            <h2 className="text-2xl font-bold text-[#003135] tracking-tight">
              {t('contactTitle')}
            </h2>
            <p className="text-sm text-slate-600 mt-1">{t('contactSub')}</p>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          {/* Location Card */}
          <RevealOnScroll delayMs={0}>
            <div className="h-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-[#0FA4AF] transition">
              <div className="w-11 h-11 rounded-xl bg-[#AFDDE5]/45 text-[#024950] flex items-center justify-center mb-4">
                <MapPin className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-[#003135]">{t('contactLocTitle')}</h3>
              <p className="text-xs font-medium text-[#024950] mt-2">{t('contactDeptName')}</p>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t('contactAddress')}</p>
            </div>
          </RevealOnScroll>

          {/* Telephone Card */}
          <RevealOnScroll delayMs={80}>
            <div className="h-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-[#0FA4AF] transition">
              <div className="w-11 h-11 rounded-xl bg-[#AFDDE5]/45 text-[#024950] flex items-center justify-center mb-4">
                <Phone className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-[#003135]">{t('contactTelTitle')}</h3>
              <a
                href="tel:0361454333"
                className="inline-block text-base font-bold text-[#024950] hover:text-[#0FA4AF] hover:underline mt-2 tabular-nums"
              >
                03-61454333
              </a>
              <p className="text-xs text-slate-600 mt-1 tabular-nums">{t('contactExtLabel')}</p>
              <p className="text-xs font-medium text-[#964734] mt-1.5">
                {t('contactServiceHours')}
              </p>
            </div>
          </RevealOnScroll>

          {/* Email Card */}
          <RevealOnScroll delayMs={160}>
            <div className="h-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-[#0FA4AF] transition">
              <div className="w-11 h-11 rounded-xl bg-[#AFDDE5]/45 text-[#024950] flex items-center justify-center mb-4">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-[#003135]">{t('contactEmailTitle')}</h3>
              <a
                href="mailto:btmhsgb@moh.gov.my"
                className="inline-block text-sm font-bold text-[#024950] hover:text-[#0FA4AF] hover:underline mt-2 break-all"
              >
                btmhsgb@moh.gov.my
              </a>
              <p className="text-xs text-slate-600 mt-1.5">{t('contactEmailDesc')}</p>
            </div>
          </RevealOnScroll>
        </div>

        {/* Responsive Embedded Google Map */}
        <RevealOnScroll delayMs={120}>
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between bg-[#AFDDE5]/20">
              <span className="text-xs font-semibold text-[#003135] flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#0FA4AF]" />
                {t('contactDeptName')}
              </span>
              <span className="text-[11px] text-slate-600 hidden sm:inline">
                {t('contactAddress')}
              </span>
            </div>
            <div className="w-full h-72 sm:h-80">
              <iframe
                title="Hospital Sungai Buloh Map"
                src="https://www.google.com/maps?q=Hospital+Sungai+Buloh,+Jalan+Hospital,+47000+Sungai+Buloh,+Selangor&output=embed"
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </RevealOnScroll>
      </section>

      {/* 8. Professional Footer */}
      <footer className="mt-auto bg-[#003135] text-slate-300 border-t border-[#024950]">
        <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 text-xs">
          {/* IRAMS Branding */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="bg-white px-3 py-1.5 rounded-lg inline-flex items-center gap-2.5 shadow-sm">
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
              </div>
              <div className="text-[11px] text-[#AFDDE5] font-medium">{t('systemFull')}</div>
            </div>
            <p className="text-slate-300/80 leading-relaxed max-w-sm">{t('footerDesc')}</p>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0FA4AF]">
              {t('footerQuickLinks')}
            </div>
            <ul className="space-y-1.5 text-slate-300">
              <li>
                <a href="#top" className="hover:text-[#AFDDE5] transition">
                  {t('navHome')}
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-[#AFDDE5] transition">
                  {t('navAbout')}
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-[#AFDDE5] transition">
                  {t('navServices')}
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-[#AFDDE5] transition">
                  {t('navFaq')}
                </a>
              </li>
              <li>
                <a href="#contact" className="hover:text-[#AFDDE5] transition">
                  {t('navContact')}
                </a>
              </li>
            </ul>
          </div>

          {/* IT Support Contact */}
          <div className="md:col-span-4 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0FA4AF]">
              {t('footerContact')}
            </div>
            <div className="space-y-2 text-slate-300">
              <div className="font-medium text-white">{t('contactDeptName')}</div>
              <div className="flex items-start gap-2">
                <Phone className="w-3.5 h-3.5 text-[#0FA4AF] shrink-0 mt-0.5" />
                <span>
                  <a href="tel:0361454333" className="hover:text-[#AFDDE5] transition">
                    03-61454333
                  </a>{' '}
                  ({t('contactExtLabel')})
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Mail className="w-3.5 h-3.5 text-[#0FA4AF] shrink-0 mt-0.5" />
                <a
                  href="mailto:btmhsgb@moh.gov.my"
                  className="hover:text-[#AFDDE5] transition break-all"
                >
                  btmhsgb@moh.gov.my
                </a>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#0FA4AF] shrink-0 mt-0.5" />
                <span>{t('footerLocation')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 py-4 px-6">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#AFDDE5]/75">
            <span>{t('footerCopyright')}</span>
            <span className="font-mono text-[#AFDDE5]/50">{t('formRef')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
