'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Plus, X } from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage } from '@/lib/i18n';
import { computeEffectiveSlaStatus, formatDeadlineCountdown } from '@/lib/sla';
import { ComplaintStatusBadge, SlaStatusBadge, getComplaintStatusDotClass } from '@/components/ui/StatusBadge';
import { ComplaintStatus } from '@/types/irams';

export default function DashboardPage() {
  const { state, currentUser, submitFeedback } = usePrototype();
  const { t } = useLanguage();
  const [selectedComplaintId, setSelectedComplaintId] = useState<number | null>(null);
  const [isResolvedConfirmed, setIsResolvedConfirmed] = useState(true);
  const [feedbackDetails, setFeedbackDetails] = useState('');
  const [drawerError, setDrawerError] = useState('');
  const [drawerBusy, setDrawerBusy] = useState(false);

  if (!currentUser) return null;

  const isUserRole = currentUser.Account_Type === 'USER';
  const visibleComplaints = isUserRole
    ? state.complaints.filter((c) => c.User_ID === currentUser.User_ID)
    : state.complaints;

  const countByStatus = (statuses: ComplaintStatus[]) =>
    visibleComplaints.filter((c) => statuses.includes(c.Current_Status)).length;

  const totalCount = visibleComplaints.length;
  const openCount = countByStatus(['Open']);
  const inProgressCount = countByStatus(['Assigned to Contractor', 'In Progress']);
  const kivCount = countByStatus(['In Monitoring']);
  const completedCount = countByStatus(['Completed']);
  const closedCount = countByStatus(['Closed']);
  const activeCount = totalCount - closedCount - countByStatus(['Cancelled']);

  // ============================================================================
  // 1. SIMPLIFIED HOSPITAL STAFF (USER) DASHBOARD (NO SLA INFORMATION)
  // ============================================================================
  if (isUserRole) {
    const userInProgress = countByStatus([
      'Open',
      'Assigned to Contractor',
      'In Progress',
      'In Monitoring',
    ]);
    const userResolved = countByStatus(['Completed', 'Closed']);

    const drawerComplaint = selectedComplaintId
      ? visibleComplaints.find((c) => c.Complaint_ID === selectedComplaintId) ?? null
      : null;
    const drawerCategory = drawerComplaint
      ? state.categories.find((cat) => cat.Category_ID === drawerComplaint.Category_ID)
      : null;
    const drawerResolutions = drawerComplaint
      ? state.resolutions.filter((r) => r.Complaint_ID === drawerComplaint.Complaint_ID)
      : [];
    const drawerResolution = drawerResolutions[drawerResolutions.length - 1] ?? null;
    const drawerProgress = drawerComplaint
      ? state.progress
          .filter((p) => p.Complaint_ID === drawerComplaint.Complaint_ID)
          .slice()
          .reverse()
      : [];

    const handleDrawerFeedback = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!drawerComplaint || drawerBusy) return;
      if (!feedbackDetails.trim()) {
        setDrawerError(
          isResolvedConfirmed
            ? 'Please enter your verification comment.'
            : 'An escalation reason is required when reporting an unresolved issue.'
        );
        return;
      }
      setDrawerBusy(true);
      setDrawerError('');
      const { error } = await submitFeedback({
        complaintId: drawerComplaint.Complaint_ID,
        isResolvedConfirmed,
        feedbackDetails,
      });
      setDrawerBusy(false);
      if (error) {
        setDrawerError(error);
        return;
      }
      setFeedbackDetails('');
    };

    return (
      <div className="space-y-6">
        {/* Header with prominent zero-friction CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-[#0A1A3C] tracking-tight">
              {t('myRequests')}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {currentUser.Name} • {currentUser.Department}
            </p>
          </div>
          <Link
            href="/complaints/new"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#1857D6] hover:bg-[#0F2E7A] text-white text-xs sm:text-sm font-semibold shadow-sm transition"
          >
            {t('submitNewComplaintBtn')}
          </Link>
        </div>

        {/* 3 Simple At-a-Glance KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              {t('userTotalComplaints')}
            </div>
            <div className="text-3xl font-semibold text-[#0A1A3C] tabular-nums mt-1.5">
              {totalCount}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              {t('userInProgress')}
            </div>
            <div className="text-3xl font-semibold text-[#3B82F6] tabular-nums mt-1.5">
              {userInProgress}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              {t('userResolved')}
            </div>
            <div className="text-3xl font-semibold text-[#15803D] tabular-nums mt-1.5">
              {userResolved}
            </div>
          </div>
        </div>

        {/* Streamlined Recent Complaints List (No SLA Columns) */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              {t('userRecentComplaints')}
            </h2>
            <Link
              href="/complaints"
              className="text-xs font-medium text-[#1857D6] hover:text-[#0F2E7A]"
            >
              {t('viewAll')} ({totalCount}) →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#E0F2FF]/40 border-b border-slate-200 text-[11px] font-medium text-[#0F2E7A] uppercase tracking-wider">
                  <th className="py-2.5 px-4">{t('colRef')}</th>
                  <th className="py-2.5 px-4">{t('submissionDate')}</th>
                  <th className="py-2.5 px-4">{t('colCatSummary')}</th>
                  <th className="py-2.5 px-4">{t('colStatus')}</th>
                  <th className="py-2.5 px-4 text-right">{t('colDetails')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {visibleComplaints.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      {t('noMatchComplaints')}
                    </td>
                  </tr>
                ) : (
                  visibleComplaints.map((c) => {
                    const cat = state.categories.find((x) => x.Category_ID === c.Category_ID);
                    return (
                      <tr key={c.Complaint_ID} className="hover:bg-[#E0F2FF]/25 transition">
                        <td className="py-3 px-4 font-mono font-semibold text-[#1857D6] whitespace-nowrap tabular-nums">
                          {c.Reference_No}
                        </td>
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap tabular-nums">
                          {new Date(c.Complaint_Date).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 max-w-sm">
                          <div className="font-medium text-[#0A1A3C]">{cat?.Category_Name}</div>
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                            {c.Problem_Description}
                          </p>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <ComplaintStatusBadge status={c.Current_Status} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedComplaintId(c.Complaint_ID)}
                            className="inline-flex items-center px-2.5 py-1 rounded-md border border-[#93C5FD] bg-[#E0F2FF]/50 hover:bg-[#1857D6] hover:text-white hover:border-[#1857D6] text-[#0F2E7A] text-[11px] font-medium transition"
                          >
                            {t('viewDetailsConfirm')}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Single-Click Details & Confirm Resolution Drawer */}
        {drawerComplaint && (
          <div className="fixed inset-0 z-50 flex justify-end bg-[#0A1A3C]/40 backdrop-blur-[1px]">
            <div className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-[#E0F2FF]/35">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-[#0A1A3C]">
                      {drawerComplaint.Reference_No}
                    </span>
                    <ComplaintStatusBadge status={drawerComplaint.Current_Status} />
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {drawerCategory?.Category_Name} •{' '}
                    {new Date(drawerComplaint.Complaint_Date).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedComplaintId(null)}
                  className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200/70"
                  aria-label="Close drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    {t('problemDesc')}
                  </div>
                  <p className="text-sm text-[#0A1A3C] bg-[#f4f7fb] p-3 rounded-md border border-slate-200">
                    {drawerComplaint.Problem_Description}
                  </p>
                  <div className="mt-2 text-slate-600">
                    <span className="text-slate-400">{t('location')}: </span>
                    <span className="font-medium text-[#0A1A3C]">
                      {drawerComplaint.Complaint_Location}
                    </span>
                  </div>
                </div>

                {drawerResolution && (
                  <div className="bg-emerald-50/50 border border-emerald-200 rounded-md p-3.5 space-y-1.5">
                    <div className="font-semibold text-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t('resolutionRecord')}
                    </div>
                    <p className="text-slate-800">{drawerResolution.Resolution_Details}</p>
                  </div>
                )}

                {drawerComplaint.Current_Status === 'Completed' && (
                  <form
                    onSubmit={handleDrawerFeedback}
                    className="border border-[#1857D6] rounded-md p-4 space-y-3 bg-[#E0F2FF]/20"
                  >
                    <div className="font-semibold text-[#1857D6] uppercase tracking-wider text-[11px]">
                      {t('userVerificationReq')}
                    </div>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          checked={isResolvedConfirmed}
                          onChange={() => setIsResolvedConfirmed(true)}
                        />
                        <span className="font-medium text-[#0A1A3C]">
                          {t('confirmResolvedClose')}
                        </span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          checked={!isResolvedConfirmed}
                          onChange={() => setIsResolvedConfirmed(false)}
                        />
                        <span className="font-medium text-amber-700">
                          {t('issuePersistsReopen')}
                        </span>
                      </label>
                    </div>
                    {drawerError && (
                      <div className="p-2 rounded bg-red-50 border border-red-200 text-red-700 text-[11px]">
                        {drawerError}
                      </div>
                    )}
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        {isResolvedConfirmed
                          ? 'Verification Comment (Required)'
                          : 'Escalation Reason (Required)'}{' '}
                        <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        rows={2}
                        value={feedbackDetails}
                        onChange={(e) => {
                          setFeedbackDetails(e.target.value);
                          setDrawerError('');
                        }}
                        placeholder={
                          isResolvedConfirmed
                            ? 'Confirm the issue is resolved...'
                            : 'Explain why the issue persists...'
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={drawerBusy}
                      className="px-3.5 py-2 rounded-md bg-[#1857D6] hover:bg-[#0F2E7A] disabled:opacity-60 text-white font-medium transition"
                    >
                      {drawerBusy ? 'Submitting...' : t('submitVerification')}
                    </button>
                  </form>
                )}

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
                    {t('activityLog')}
                  </div>
                  <div className="space-y-3 border-l border-[#93C5FD] ml-1.5 pl-4">
                    {drawerProgress.map((p) => (
                      <div key={p.Progress_ID} className="relative">
                        <span
                          className={`w-2 h-2 rounded-full ${getComplaintStatusDotClass(p.Status)} absolute -left-[20.5px] top-1 ring-4 ring-white`}
                        />
                        <div className="flex justify-between">
                          <span className="font-semibold text-[#0A1A3C]">{p.Status}</span>
                          <span className="text-[10px] text-slate-400 tabular-nums">
                            {new Date(p.Updated_Date).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-slate-600 mt-0.5">{p.Update_Details}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-between items-center">
                <Link
                  href={`/complaints/${drawerComplaint.Complaint_ID}`}
                  className="text-xs font-medium text-[#1857D6] hover:underline"
                >
                  Open Full Ticket Page →
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedComplaintId(null)}
                  className="px-3 py-1.5 rounded-md border border-slate-300 text-xs font-medium text-slate-700 bg-white"
                >
                  {t('back')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // 2. IT STAFF & CONTRACTOR OPERATIONS DASHBOARD (WITH SLA MONITORING)
  // ============================================================================
  const getMonitoring = (complaintId: number) =>
    state.monitoring.find((m) => m.Complaint_ID === complaintId);

  const overdueComplaints = visibleComplaints.filter((c) => {
    const mon = getMonitoring(c.Complaint_ID);
    if (!mon) return false;
    return computeEffectiveSlaStatus(mon.SLA_Status, mon.Deadline, c.Current_Status) === 'Overdue';
  });

  const kivComplaints = visibleComplaints.filter((c) => c.Current_Status === 'In Monitoring');

  const kpiStrip = [
    { label: t('kpiTotal'), value: totalCount, accent: 'text-[#0A1A3C]' },
    { label: t('kpiActive'), value: activeCount, accent: 'text-[#1857D6]' },
    { label: t('kpiOpen'), value: openCount, accent: 'text-[#EF4444]' },
    { label: t('kpiInProgress'), value: inProgressCount, accent: 'text-[#3B82F6]' },
    { label: t('kpiKiv'), value: kivCount, accent: 'text-[#A855F7]' },
    { label: 'Completed', value: completedCount, accent: 'text-[#22C55E]' },
    { label: 'Closed', value: closedCount, accent: 'text-[#6B7280]' },
    {
      label: t('kpiOverdue'),
      value: overdueComplaints.length,
      accent: overdueComplaints.length > 0 ? 'text-[#EF4444]' : 'text-[#0A1A3C]',
    },
  ];

  const statusDistribution = [
    { label: 'Open', count: openCount, color: 'bg-[#EF4444]' },
    { label: 'Assigned / In Progress', count: inProgressCount, color: 'bg-[#3B82F6]' },
    { label: 'In Monitoring (KIV)', count: kivCount, color: 'bg-[#A855F7]' },
    { label: 'Completed', count: completedCount, color: 'bg-[#22C55E]' },
    { label: 'Closed', count: closedCount, color: 'bg-[#6B7280]' },
  ];

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#0A1A3C] tracking-tight">
            {t('opsOverview')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('dashSubtitle')} • {currentUser.Name}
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

      {/* SLA Overdue Strip */}
      {overdueComplaints.length > 0 && (
        <div className="bg-white border border-slate-200 border-l-4 border-l-red-600 rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <div className="text-xs">
              <span className="font-semibold text-[#0A1A3C]">
                {overdueComplaints.length} {t('overdueAlert')}
              </span>{' '}
              <span className="font-mono text-red-700 font-medium">
                {overdueComplaints.map((c) => c.Reference_No).join(', ')}
              </span>{' '}
              <span className="text-slate-500">{t('overdueSuffix')}</span>
            </div>
          </div>
          <Link
            href={`/complaints/${overdueComplaints[0].Complaint_ID}`}
            className="text-xs font-medium text-red-700 hover:text-red-800 whitespace-nowrap"
          >
            {t('openTicket')}
          </Link>
        </div>
      )}

      {/* Segmented Metric Strip */}
      <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        {kpiStrip.map((item) => (
          <div key={item.label} className="px-4 py-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              {item.label}
            </div>
            <div className={`text-2xl font-semibold tabular-nums mt-1 ${item.accent}`}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* Main Operations Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Queue Table (8 cols) */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              {t('activeQueue')}
            </h2>
            <Link
              href="/complaints"
              className="text-xs font-medium text-[#1857D6] hover:text-[#0F2E7A]"
            >
              {t('viewAll')} ({totalCount}) →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#E0F2FF]/40 border-b border-slate-200 text-[11px] font-medium text-[#0F2E7A] uppercase tracking-wider">
                  <th className="py-2.5 px-4">{t('colRef')}</th>
                  <th className="py-2.5 px-4">{t('colCatLoc')}</th>
                  <th className="py-2.5 px-4">{t('colStatus')}</th>
                  <th className="py-2.5 px-4">{t('colSla')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {visibleComplaints.slice(0, 7).map((c) => {
                  const cat = state.categories.find((x) => x.Category_ID === c.Category_ID);
                  const mon = getMonitoring(c.Complaint_ID);
                  const slaStatus = mon
                    ? computeEffectiveSlaStatus(mon.SLA_Status, mon.Deadline, c.Current_Status)
                    : 'Pending Triage';
                  return (
                    <tr key={c.Complaint_ID} className="hover:bg-[#E0F2FF]/25 transition">
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <Link
                          href={`/complaints/${c.Complaint_ID}`}
                          className="font-mono font-semibold text-[#1857D6] hover:underline tabular-nums"
                        >
                          {c.Reference_No}
                        </Link>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-[#0A1A3C]">{cat?.Category_Name}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[240px]">
                          {c.Complaint_Location}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <ComplaintStatusBadge status={c.Current_Status} />
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <SlaStatusBadge status={slaStatus} />
                          {mon && (
                            <span className="text-[11px] text-slate-400 tabular-nums hidden xl:inline">
                              {formatDeadlineCountdown(mon.Deadline, c.Current_Status)}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side: Breakdown + KIV Watchlist (4 cols) */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-3">
              {t('statusBreakdown')}
            </h2>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden flex mb-4">
              {statusDistribution.map((item) => {
                const pct = totalCount > 0 ? (item.count / totalCount) * 100 : 0;
                if (pct === 0) return null;
                return (
                  <div
                    key={item.label}
                    className={item.color}
                    style={{ width: `${pct}%` }}
                    title={`${item.label}: ${item.count}`}
                  />
                );
              })}
            </div>
            <div className="space-y-2 text-xs">
              {statusDistribution.map((item) => {
                const pct = totalCount > 0 ? Math.round((item.count / totalCount) * 100) : 0;
                return (
                  <div key={item.label} className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-slate-600">
                      <span className={`w-2 h-2 rounded-full ${item.color}`} />
                      <span>{item.label}</span>
                    </div>
                    <span className="font-medium text-[#0A1A3C] tabular-nums">
                      {item.count}{' '}
                      <span className="text-slate-400 font-normal">({pct}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-3">
              Category Summary
            </h2>
            <div className="space-y-2 text-xs">
              {state.categories.map((cat) => {
                const count = visibleComplaints.filter((c) => c.Category_ID === cat.Category_ID).length;
                return (
                  <div key={cat.Category_ID} className="flex items-center justify-between">
                    <span className="text-slate-600 truncate">{cat.Category_Name}</span>
                    <span className="font-semibold text-[#0A1A3C] tabular-nums">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                {t('kivWatchlist')}
              </h2>
              <span className="text-[11px] font-medium text-[#A855F7] tabular-nums">
                {kivComplaints.length}
              </span>
            </div>
            {kivComplaints.length === 0 ? (
              <p className="text-xs text-slate-500">{t('noKiv')}</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {kivComplaints.map((c) => {
                  const mon = getMonitoring(c.Complaint_ID);
                  return (
                    <Link
                      key={c.Complaint_ID}
                      href={`/complaints/${c.Complaint_ID}`}
                      className="block py-2 first:pt-0 last:pb-0 hover:bg-[#E0F2FF]/30 -mx-2 px-2 rounded transition"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-[#1857D6]">
                          {c.Reference_No}
                        </span>
                        {mon && (
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {formatDeadlineCountdown(mon.Deadline, c.Current_Status)}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-600 truncate mt-0.5">
                        {c.Complaint_Location}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
