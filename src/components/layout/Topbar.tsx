'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, LogOut, CheckCheck } from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage } from '@/lib/i18n';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { AccountType } from '@/types/irams';

export function Topbar() {
  const router = useRouter();
  const {
    state,
    currentUser,
    logout,
    markNotificationRead,
    markAllNotificationsRead,
  } = usePrototype();
  const { t } = useLanguage();
  const [notifOpen, setNotifOpen] = useState(false);

  if (!currentUser) return null;

  const ROLE_BADGES: Record<AccountType, string> = {
    USER: t('roleStaffShort'),
    CONTRACTOR: t('roleContractorShort'),
    IT_STAFF: t('roleItShort'),
  };

  const userNotifications = state.monitoring.filter(
    (m) => currentUser.Account_Type === 'IT_STAFF' || m.Recipient_ID === currentUser.User_ID
  );
  const unreadCount = userNotifications.filter((m) => m.Notification_Status === 'Unread').length;

  return (
    <header className="no-print h-[72px] bg-white rounded-2xl border border-slate-200/80 shadow-sm px-5 sm:px-6 flex items-center justify-between gap-4 sticky top-3 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-xs font-medium text-[#0A1A3C] truncate">
          {currentUser.Department}
        </span>
        <span className="hidden md:inline text-slate-300">/</span>
        <span className="hidden md:inline text-xs text-slate-500 truncate">
          {currentUser.Work_Location} • Ext. {currentUser.Extension_Number ?? '-'}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <LanguageToggle variant="light" />

        {/* Read-Only Role Badge */}
        <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-md bg-[#AFDDE5]/35 border border-[#0FA4AF]/35 text-[11px] font-semibold text-[#024950]">
          {ROLE_BADGES[currentUser.Account_Type]}
        </span>

        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className="relative p-1.5 rounded-md text-slate-500 hover:text-[#024950] hover:bg-[#AFDDE5]/40 transition"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#964734] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-lg border border-slate-200 shadow-lg z-40 overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between bg-[#E0F2FF]/40">
                <span className="text-xs font-semibold text-[#0A1A3C]">
                  Alerts ({unreadCount})
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-[11px] text-[#024950] hover:text-[#0FA4AF] font-medium"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {userNotifications.length === 0 ? (
                  <div className="p-4 text-xs text-slate-500 text-center">No notifications.</div>
                ) : (
                  userNotifications.slice(0, 8).map((n) => (
                    <Link
                      key={n.Monitoring_ID}
                      href={`/complaints/${n.Complaint_ID}`}
                      onClick={() => {
                        markNotificationRead(n.Monitoring_ID);
                        setNotifOpen(false);
                      }}
                      className={`block px-3.5 py-2.5 hover:bg-slate-50 transition ${
                        n.Notification_Status === 'Unread' ? 'bg-[#AFDDE5]/20' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0A1A3C]">
                          {n.Notification_Type}
                        </span>
                        {n.Notification_Status === 'Unread' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0FA4AF] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                        {n.Notification_Details}
                      </p>
                      <div className="text-[10px] text-slate-400 mt-1 tabular-nums">
                        {n.Notification_Date} • {n.Notification_Time}
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Info & Sign Out */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="hidden md:block text-right">
            <div className="text-xs font-medium text-[#0A1A3C] leading-tight">
              {currentUser.Name}
            </div>
            <div className="text-[10px] font-mono text-slate-400 leading-tight">
              {currentUser.Login_ID}
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push('/login');
            }}
            title={t('signOut')}
            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
