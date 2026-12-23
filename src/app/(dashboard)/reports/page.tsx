'use client';

import React, { useState } from 'react';
import { Download, Printer, ShieldAlert } from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage } from '@/lib/i18n';
import { computeEffectiveSlaStatus } from '@/lib/sla';

export default function ReportsPage() {
  const { state, currentUser } = usePrototype();
  const { t } = useLanguage();
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  if (!currentUser) return null;

  if (currentUser.Account_Type !== 'IT_STAFF') {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center max-w-md mx-auto mt-10">
        <ShieldAlert className="w-7 h-7 text-amber-600 mx-auto mb-2" />
        <h2 className="text-sm font-semibold text-[#0A1A3C]">{t('itStaffOnly')}</h2>
        <p className="text-xs text-slate-500 mt-1">
          KPI reports and exports are restricted to IT_STAFF accounts.
        </p>
      </div>
    );
  }

  const filtered = state.complaints.filter(
    (c) => categoryFilter === 'ALL' || String(c.Category_ID) === categoryFilter
  );

  const total = filtered.length;
  const resolvedOrClosed = filtered.filter(
    (c) => c.Current_Status === 'Completed' || c.Current_Status === 'Closed'
  ).length;
  const overdueCount = filtered.filter((c) => {
    const mon = state.monitoring.find((m) => m.Complaint_ID === c.Complaint_ID);
    return mon
      ? computeEffectiveSlaStatus(mon.SLA_Status, mon.Deadline, c.Current_Status) === 'Overdue'
      : false;
  }).length;
  const slaCompliance = total > 0 ? Math.round(((total - overdueCount) / total) * 100) : 100;

  const categoryBreakdown = state.categories.map((cat) => {
    const items = filtered.filter((c) => c.Category_ID === cat.Category_ID);
    const done = items.filter(
      (c) => c.Current_Status === 'Completed' || c.Current_Status === 'Closed'
    ).length;
    return {
      category: cat.Category_Name,
      total: items.length,
      resolved: done,
      active: items.length - done,
    };
  });

  const handleExportCsv = () => {
    const headers = [
      'Reference_No',
      'Date',
      'Complainant',
      'Category',
      'Location',
      'Status',
      'SLA_Status',
    ];
    const rows = filtered.map((c) => {
      const user = state.users.find((u) => u.User_ID === c.User_ID)?.Name ?? '';
      const cat = state.categories.find((x) => x.Category_ID === c.Category_ID)?.Category_Name ?? '';
      const mon = state.monitoring.find((m) => m.Complaint_ID === c.Complaint_ID);
      const sla = mon
        ? computeEffectiveSlaStatus(mon.SLA_Status, mon.Deadline, c.Current_Status)
        : 'Within SLA';
      return [
        c.Reference_No,
        c.Complaint_Date.slice(0, 10),
        `"${user}"`,
        `"${cat}"`,
        `"${c.Complaint_Location}"`,
        c.Current_Status,
        sla,
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `IRAMS_HSgB_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#0A1A3C] tracking-tight">{t('kpiReports')}</h1>
          <p className="text-xs text-slate-500 mt-0.5">{t('reportsSub')}</p>
        </div>

        <div className="no-print flex items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
          >
            <option value="ALL">{t('allCategories')}</option>
            {state.categories.map((cat) => (
              <option key={cat.Category_ID} value={String(cat.Category_ID)}>
                {cat.Category_Name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1857D6] hover:bg-[#0F2E7A] text-white text-xs font-medium transition"
          >
            <Download className="w-3.5 h-3.5" />
            {t('exportCsv')}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition"
          >
            <Printer className="w-3.5 h-3.5" />
            {t('print')}
          </button>
        </div>
      </div>

      {/* Segmented Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            {t('totalComplaints')}
          </div>
          <div className="text-2xl font-semibold text-[#0A1A3C] tabular-nums mt-1">{total}</div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            {t('resolvedClosed')}
          </div>
          <div className="text-2xl font-semibold text-[#15803D] tabular-nums mt-1">
            {resolvedOrClosed}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            {t('kpiOverdue')}
          </div>
          <div className="text-2xl font-semibold text-red-600 tabular-nums mt-1">
            {overdueCount}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            {t('slaCompliance')}
          </div>
          <div className="text-2xl font-semibold text-[#1857D6] tabular-nums mt-1">
            {slaCompliance}%
          </div>
        </div>
      </div>

      {/* Category Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            {t('breakdownByCat')}
          </h2>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#E0F2FF]/40 border-b border-slate-200 text-[11px] font-medium text-[#0F2E7A] uppercase tracking-wider">
              <th className="py-2.5 px-4">Category</th>
              <th className="py-2.5 px-4">{t('kpiTotal')}</th>
              <th className="py-2.5 px-4">{t('kpiActive')}</th>
              <th className="py-2.5 px-4">{t('resolvedClosed')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs tabular-nums">
            {categoryBreakdown.map((row) => (
              <tr key={row.category} className="hover:bg-[#E0F2FF]/25 transition">
                <td className="py-2.5 px-4 font-medium text-[#0A1A3C]">{row.category}</td>
                <td className="py-2.5 px-4 font-semibold text-[#0A1A3C]">{row.total}</td>
                <td className="py-2.5 px-4 text-[#3B82F6] font-medium">{row.active}</td>
                <td className="py-2.5 px-4 text-[#15803D] font-medium">{row.resolved}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
