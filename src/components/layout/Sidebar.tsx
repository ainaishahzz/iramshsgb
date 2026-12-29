'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  MonitorSmartphone,
  BarChart3,
  Users,
  UserCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage, TranslationKey } from '@/lib/i18n';
import { AccountType } from '@/types/irams';

interface NavItem {
  href: string;
  labelKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
  roles: AccountType[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: '/dashboard',
    labelKey: 'navOverview',
    icon: LayoutDashboard,
    roles: ['USER', 'CONTRACTOR', 'IT_STAFF'],
  },
  {
    href: '/complaints',
    labelKey: 'navComplaints',
    icon: ClipboardList,
    roles: ['USER', 'CONTRACTOR', 'IT_STAFF'],
  },
  {
    href: '/complaints/new',
    labelKey: 'navNewComplaint',
    icon: PlusCircle,
    roles: ['USER', 'CONTRACTOR', 'IT_STAFF'],
  },
  {
    href: '/assets',
    labelKey: 'navAssets',
    icon: MonitorSmartphone,
    roles: ['CONTRACTOR', 'IT_STAFF'],
  },
  {
    href: '/reports',
    labelKey: 'navReports',
    icon: BarChart3,
    roles: ['IT_STAFF'],
  },
  {
    href: '/users',
    labelKey: 'navUsers',
    icon: Users,
    roles: ['IT_STAFF', 'CONTRACTOR'],
  },
  {
    href: '/profile',
    labelKey: 'navProfile',
    icon: UserCircle,
    roles: ['USER', 'CONTRACTOR', 'IT_STAFF'],
  },
];

const ROLE_MICRO: Record<AccountType, { en: string; bm: string }> = {
  USER: { en: 'HOSPITAL STAFF', bm: 'STAF HOSPITAL' },
  CONTRACTOR: { en: 'IT CONTRACTOR • L1', bm: 'KONTRAKTOR IT • L1' },
  IT_STAFF: { en: 'IT DEPARTMENT • ADMIN', bm: 'JABATAN IT • ADMIN' },
};

function getInitials(name: string): string {
  const cleaned = name.replace(/^(Dr\.|SN|Encik|Puan)\s+/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase() || 'IR';
}

export function Sidebar() {
  const pathname = usePathname();
  const { currentUser, state } = usePrototype();
  const { lang, t } = useLanguage();
  const [collapsed, setCollapsed] = useState(false);

  if (!currentUser) return null;

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(currentUser.Account_Type));
  const openCount =
    currentUser.Account_Type === 'USER'
      ? state.complaints.filter(
          (c) => c.User_ID === currentUser.User_ID && c.Current_Status === 'Open'
        ).length
      : state.complaints.filter((c) => c.Current_Status === 'Open').length;

  const isActiveRoute = (href: string) => {
    if (href === '/complaints') {
      return (
        pathname === '/complaints' ||
        (pathname.startsWith('/complaints/') && pathname !== '/complaints/new')
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside
      className={`no-print sticky top-3 h-[calc(100vh-1.5rem)] self-start rounded-2xl bg-[#003135] text-[#AFDDE5] border border-[#024950] shadow-lg flex flex-col shrink-0 transition-[width] duration-200 z-40 ${
        collapsed ? 'w-[72px]' : 'w-[248px]'
      }`}
    >
      {/* Collapse / Expand Toggle */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="absolute -right-3 top-[60px] w-6 h-6 rounded-full bg-[#024950] border border-[#0FA4AF]/50 text-[#AFDDE5] hover:bg-[#0FA4AF] hover:text-white flex items-center justify-center shadow-md transition z-50"
      >
        {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>

      {/* User Profile Header */}
      <div className="h-[72px] px-3 border-b border-white/10 flex items-center shrink-0">
        <Link
          href="/profile"
          title={currentUser.Name}
          className={`w-full flex items-center gap-3 rounded-xl px-1.5 py-1.5 hover:bg-[#024950]/70 transition ${
            collapsed ? 'justify-center px-0' : ''
          }`}
        >
          <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-[#0FA4AF] to-[#024950] text-white font-semibold text-xs flex items-center justify-center shrink-0 ring-2 ring-[#AFDDE5]/35">
            {getInitials(currentUser.Name)}
            <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] border-2 border-[#003135] absolute -bottom-0.5 -right-0.5" />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#AFDDE5]/70 truncate leading-tight">
                {ROLE_MICRO[currentUser.Account_Type][lang]}
              </div>
              <div className="text-[13px] font-semibold text-white truncate leading-snug mt-0.5">
                {currentUser.Name}
              </div>
            </div>
          )}
        </Link>
      </div>

      {/* Simple Flat Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = isActiveRoute(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? t(item.labelKey) : undefined}
              className={`h-10 flex items-center rounded-xl text-[13px] transition ${
                collapsed ? 'w-10 mx-auto justify-center' : 'w-full justify-between px-3 gap-2'
              } ${
                active
                  ? 'bg-[#0FA4AF] text-white font-medium shadow-sm'
                  : 'text-[#AFDDE5]/85 hover:bg-[#024950]/70 hover:text-white'
              }`}
            >
              <span className={`flex items-center min-w-0 ${collapsed ? 'justify-center' : 'gap-3'}`}>
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!collapsed && <span className="truncate">{t(item.labelKey)}</span>}
              </span>
              {!collapsed && item.href === '/complaints' && openCount > 0 && (
                <span
                  className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] tabular-nums font-semibold flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-[#003135]/40 text-white'
                      : 'bg-[#024950] text-[#AFDDE5]'
                  }`}
                >
                  {openCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
