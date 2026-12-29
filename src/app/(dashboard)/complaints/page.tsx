'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage } from '@/lib/i18n';
import { computeEffectiveSlaStatus, formatDeadlineCountdown } from '@/lib/sla';
import { ComplaintStatusBadge, SlaStatusBadge } from '@/components/ui/StatusBadge';
import { ComplaintStatus } from '@/types/irams';

const ALL_STATUSES: ComplaintStatus[] = [
  'Open',
  'Assigned to Contractor',
  'In Progress',
  'In Monitoring',
  'Completed',
  'Closed',
  'Cancelled',
];

export default function ComplaintsListPage() {
  const { state, currentUser } = usePrototype();
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  if (!currentUser) return null;

  const isUserRole = currentUser.Account_Type === 'USER';

  const filtered = state.complaints.filter((c) => {
    if (isUserRole && c.User_ID !== currentUser.User_ID) return false;
    if (statusFilter !== 'ALL' && c.Current_Status !== statusFilter) return false;
    if (categoryFilter !== 'ALL' && String(c.Category_ID) !== categoryFilter) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      const complainant = state.users.find((u) => u.User_ID === c.User_ID);
      const asset = c.Asset_ID ? state.assets.find((a) => a.Asset_ID === c.Asset_ID) : null;
      const hay = [
        c.Reference_No,
        c.Problem_Description,
        c.Complaint_Location,
        c.Application_Name ?? '',
        complainant?.Name ?? '',
        asset?.Asset_Code ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#0A1A3C] tracking-tight">
            {isUserRole ? t('myComplaints') : t('complaintRegister')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {filtered.length} {t('showingComplaints')}
          </p>
        </div>
        <Link
          href="/complaints/new"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1857D6] hover:bg-[#0F2E7A] text-white text-xs font-medium transition"
        >
          <Plus className="w-3.5 h-3.5" />
          {t('newComplaintBtn')}
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col md:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('filterPlaceholder')}
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6] focus:border-[#1857D6]"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          >
            <option value="ALL">{t('allStatuses')}</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === 'In Monitoring' ? 'In Monitoring (KIV - 30 Days)' : s}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          >
            <option value="ALL">{t('allCategories')}</option>
            {state.categories.map((cat) => (
              <option key={cat.Category_ID} value={String(cat.Category_ID)}>
                {cat.Category_Name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dense Register Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#E0F2FF]/40 border-b border-slate-200 text-[11px] font-medium text-[#0F2E7A] uppercase tracking-wider">
                <th className="py-2.5 px-4">{t('colRef')}</th>
                <th className="py-2.5 px-4">{t('colComplainantLoc')}</th>
                <th className="py-2.5 px-4">{t('colCatSummary')}</th>
                <th className="py-2.5 px-4">{t('colStatus')}</th>
                {!isUserRole && <th className="py-2.5 px-4">{t('colSla')}</th>}
                <th className="py-2.5 px-4 text-right">{t('colDetails')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={isUserRole ? 5 : 6} className="py-10 text-center text-slate-500">
                    {t('noMatchComplaints')}
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const complainant = state.users.find((u) => u.User_ID === c.User_ID);
                  const cat = state.categories.find((x) => x.Category_ID === c.Category_ID);
                  const asset = c.Asset_ID
                    ? state.assets.find((a) => a.Asset_ID === c.Asset_ID)
                    : null;
                  const mon = state.monitoring.find((m) => m.Complaint_ID === c.Complaint_ID);
                  const slaStatus = mon
                    ? computeEffectiveSlaStatus(mon.SLA_Status, mon.Deadline, c.Current_Status)
                    : 'Pending Triage';

                  return (
                    <tr key={c.Complaint_ID} className="hover:bg-[#E0F2FF]/25 transition">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Link
                          href={`/complaints/${c.Complaint_ID}`}
                          className="font-mono font-semibold text-[#1857D6] hover:underline tabular-nums"
                        >
                          {c.Reference_No}
                        </Link>
                        <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                          {new Date(c.Complaint_Date).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#0A1A3C]">{complainant?.Name}</div>
                        <div className="text-[11px] text-slate-500">{c.Complaint_Location}</div>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-medium text-slate-800">
                          {cat?.Category_Name}
                          {asset && (
                            <span className="ml-1.5 text-[11px] font-mono text-slate-400">
                              {asset.Asset_Code}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                          {c.Problem_Description}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <ComplaintStatusBadge status={c.Current_Status} />
                      </td>
                      {!isUserRole && (
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-0.5">
                            <SlaStatusBadge status={slaStatus} />
                            {mon && (
                              <span className="text-[10px] text-slate-400 tabular-nums">
                                {mon.Severity_Level ?? 'Pending'} •{' '}
                                {formatDeadlineCountdown(mon.Deadline, c.Current_Status)}
                              </span>
                            )}
                          </div>
                        </td>
                      )}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <Link
                          href={`/complaints/${c.Complaint_ID}`}
                          className="text-xs font-medium text-[#1857D6] hover:text-[#0F2E7A]"
                        >
                          Open →
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
