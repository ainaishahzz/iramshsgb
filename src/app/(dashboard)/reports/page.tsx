'use client';

import React, { useState } from 'react';
import { CheckCircle2, Download, Printer, Save, ShieldAlert } from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage } from '@/lib/i18n';
import { computeEffectiveSlaStatus } from '@/lib/sla';

export default function ReportsPage() {
  const { state, currentUser, saveReportRecord } = usePrototype();
  const { t } = useLanguage();

  const todayStr = new Date().toISOString().slice(0, 10);
  const firstOfMonth = `${todayStr.slice(0, 7)}-01`;

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [teamFilter, setTeamFilter] = useState('ALL');
  const [periodStart, setPeriodStart] = useState(firstOfMonth);
  const [periodEnd, setPeriodEnd] = useState(todayStr);
  const [reportToast, setReportToast] = useState('');
  const [reportError, setReportError] = useState('');
  const [savingReport, setSavingReport] = useState(false);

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

  const distinctTeams = Array.from(
    new Set(state.allocations.map((a) => a.Allocated_Team).filter(Boolean))
  );

  const filtered = state.complaints.filter((c) => {
    if (categoryFilter !== 'ALL' && String(c.Category_ID) !== categoryFilter) return false;
    if (statusFilter !== 'ALL' && c.Current_Status !== statusFilter) return false;
    const dateOnly = c.Complaint_Date.slice(0, 10);
    if (periodStart && dateOnly < periodStart) return false;
    if (periodEnd && dateOnly > periodEnd) return false;
    if (teamFilter !== 'ALL') {
      const hasTeam = state.allocations.some(
        (a) => a.Complaint_ID === c.Complaint_ID && a.Allocated_Team === teamFilter
      );
      if (!hasTeam) return false;
    }
    return true;
  });

  const total = filtered.length;
  const completedCount = filtered.filter((c) => c.Current_Status === 'Completed').length;
  const closedCount = filtered.filter((c) => c.Current_Status === 'Closed').length;
  const monitoringCount = filtered.filter((c) => c.Current_Status === 'In Monitoring').length;
  const cancelledCount = filtered.filter((c) => c.Current_Status === 'Cancelled').length;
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

  const handleSaveReport = async () => {
    if (savingReport) return;
    setSavingReport(true);
    setReportError('');
    setReportToast('');
    const { error } = await saveReportRecord({
      reportType: `Monthly KPI (${categoryFilter === 'ALL' ? 'All Categories' : categoryFilter})`,
      periodStart,
      periodEnd,
    });
    setSavingReport(false);
    if (error) {
      setReportError(error);
      return;
    }
    setReportToast('Report record saved to Supabase.');
    setTimeout(() => setReportToast(''), 4000);
  };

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
        : 'Pending Triage';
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
    a.download = `IRAMS_HSgB_Report_${periodStart}_to_${periodEnd}.csv`;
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

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveReport}
            disabled={savingReport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#024950] text-[#024950] hover:bg-[#AFDDE5]/30 text-xs font-medium transition"
          >
            <Save className="w-3.5 h-3.5" />
            {savingReport ? 'Saving...' : 'Save Report Record'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#024950] hover:bg-[#003135] text-white text-xs font-medium transition"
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

      {reportToast && (
        <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{reportToast}</span>
        </div>
      )}
      {reportError && (
        <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
          {reportError}
        </div>
      )}

      {/* Reporting Period & Criteria Filters */}
      <div className="no-print bg-white border border-slate-200 rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <div>
          <label className="block text-[11px] text-slate-500 mb-1">Period Start</label>
          <input
            type="date"
            value={periodStart}
            onChange={(e) => setPeriodStart(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-500 mb-1">Period End</label>
          <input
            type="date"
            value={periodEnd}
            onChange={(e) => setPeriodEnd(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-500 mb-1">Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
          >
            <option value="ALL">{t('allCategories')}</option>
            {state.categories.map((cat) => (
              <option key={cat.Category_ID} value={String(cat.Category_ID)}>
                {cat.Category_Name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-slate-500 mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
          >
            <option value="ALL">{t('allStatuses')}</option>
            <option value="Open">Open</option>
            <option value="Assigned to Contractor">Assigned to Contractor</option>
            <option value="In Progress">In Progress</option>
            <option value="In Monitoring">In Monitoring (KIV - 30 Days)</option>
            <option value="Completed">Completed</option>
            <option value="Closed">Closed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-slate-500 mb-1">Assigned Team</label>
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
          >
            <option value="ALL">All Teams</option>
            {distinctTeams.map((team) => (
              <option key={team} value={team}>
                {team}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Segmented Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            {t('totalComplaints')}
          </div>
          <div className="text-2xl font-semibold text-[#0A1A3C] tabular-nums mt-1">{total}</div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            In Monitoring
          </div>
          <div className="text-2xl font-semibold text-[#A855F7] tabular-nums mt-1">
            {monitoringCount}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Completed
          </div>
          <div className="text-2xl font-semibold text-[#22C55E] tabular-nums mt-1">
            {completedCount}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Closed
          </div>
          <div className="text-2xl font-semibold text-[#6B7280] tabular-nums mt-1">
            {closedCount}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Cancelled
          </div>
          <div className="text-2xl font-semibold text-rose-600 tabular-nums mt-1">
            {cancelledCount}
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
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            {t('breakdownByCat')}
          </h2>
          <span className="text-[11px] text-slate-400 tabular-nums">
            {periodStart} → {periodEnd}
          </span>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#AFDDE5]/25 border-b border-slate-200 text-[11px] font-medium text-[#024950] uppercase tracking-wider">
              <th className="py-2.5 px-4">Category</th>
              <th className="py-2.5 px-4">{t('kpiTotal')}</th>
              <th className="py-2.5 px-4">{t('kpiActive')}</th>
              <th className="py-2.5 px-4">{t('resolvedClosed')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs tabular-nums">
            {categoryBreakdown.map((row) => (
              <tr key={row.category} className="hover:bg-[#AFDDE5]/15 transition">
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
