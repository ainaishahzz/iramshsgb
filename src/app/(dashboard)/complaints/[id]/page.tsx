'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage } from '@/lib/i18n';
import { computeEffectiveSlaStatus, formatDeadlineCountdown, SLA_PRESETS } from '@/lib/sla';
import {
  ComplaintStatusBadge,
  ContractBadge,
  SlaStatusBadge,
  getComplaintStatusDotClass,
} from '@/components/ui/StatusBadge';
import { ComplaintStatus, SupportLevel } from '@/types/irams';

export default function ComplaintDetailPage() {
  const params = useParams<{ id: string }>();
  const complaintId = Number(params.id);
  const {
    state,
    currentUser,
    allocateComplaint,
    updateComplaintStatus,
    resolveComplaint,
    submitFeedback,
  } = usePrototype();
  const { t } = useLanguage();

  const [assigneeId, setAssigneeId] = useState<number>(0);
  const [supportLevel, setSupportLevel] = useState<SupportLevel>('Level 1');
  const [allocatedTeam, setAllocatedTeam] = useState('Level 1 Contractor Team');
  const [allocRemarks, setAllocRemarks] = useState('');
  const [escalationReason, setEscalationReason] = useState('');
  const [slaPresetIndex, setSlaPresetIndex] = useState<number>(1);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('In Progress');
  const [statusNote, setStatusNote] = useState('');

  const [troubleshootingActions, setTroubleshootingActions] = useState('');
  const [troubleshootingMethod, setTroubleshootingMethod] = useState('On-site Troubleshooting');
  const [resolutionDetails, setResolutionDetails] = useState('');
  const [resRemarks, setResRemarks] = useState('');
  const [equipmentReplacement, setEquipmentReplacement] = useState('');

  const [isResolvedConfirmed, setIsResolvedConfirmed] = useState<boolean>(true);
  const [feedbackDetails, setFeedbackDetails] = useState('');

  const techUsers = state.users.filter((u) => u.Account_Type !== 'USER');

  useEffect(() => {
    if (techUsers.length > 0 && !techUsers.some((u) => u.User_ID === assigneeId)) {
      const defaultContractor = techUsers.find((u) => u.Account_Type === 'CONTRACTOR');
      setAssigneeId((defaultContractor ?? techUsers[0]).User_ID);
    }
  }, [techUsers, assigneeId]);

  if (!currentUser) return null;

  const complaint = state.complaints.find((c) => c.Complaint_ID === complaintId);
  if (!complaint) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
        <p className="text-xs text-slate-600 mb-3">Complaint record not found.</p>
        <Link href="/complaints" className="text-xs text-[#1857D6] font-medium hover:underline">
          ← {t('backToRegister')}
        </Link>
      </div>
    );
  }

  const complainant = state.users.find((u) => u.User_ID === complaint.User_ID);
  const category = state.categories.find((c) => c.Category_ID === complaint.Category_ID);
  const asset = complaint.Asset_ID
    ? state.assets.find((a) => a.Asset_ID === complaint.Asset_ID)
    : null;
  const monitoring = state.monitoring.find((m) => m.Complaint_ID === complaint.Complaint_ID);
  const allocations = state.allocations.filter((a) => a.Complaint_ID === complaint.Complaint_ID);
  const progressList = state.progress
    .filter((p) => p.Complaint_ID === complaint.Complaint_ID)
    .slice()
    .reverse();
  const resolutions = state.resolutions.filter((r) => r.Complaint_ID === complaint.Complaint_ID);
  const resolution = resolutions[resolutions.length - 1] ?? null;
  const feedbackList = state.feedback.filter((f) => f.Complaint_ID === complaint.Complaint_ID);

  const slaStatus = monitoring
    ? computeEffectiveSlaStatus(monitoring.SLA_Status, monitoring.Deadline, complaint.Current_Status)
    : 'Pending Triage';

  const isUserRole = currentUser.Account_Type === 'USER';
  const isTech = currentUser.Account_Type === 'IT_STAFF' || currentUser.Account_Type === 'CONTRACTOR';
  const isItStaff = currentUser.Account_Type === 'IT_STAFF';
  const isOwner = currentUser.User_ID === complaint.User_ID;
  const isFinalized = complaint.Current_Status === 'Closed' || complaint.Current_Status === 'Cancelled';

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    setBusyAction(true);
    setActionError('');
    setActionSuccess('');
    const { error } = await allocateComplaint({
      complaintId: complaint.Complaint_ID,
      allocatedPersonnelId: assigneeId,
      allocatedTeam,
      supportLevel,
      remarks: allocRemarks,
      escalationReason: escalationReason.trim() || undefined,
      slaPresetIndex,
    });
    setBusyAction(false);
    if (error) {
      setActionError(error);
      return;
    }
    setAllocRemarks('');
    setEscalationReason('');
    setActionSuccess('Assignment and SLA triage saved.');
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    setBusyAction(true);
    setActionError('');
    setActionSuccess('');
    const { error } = await updateComplaintStatus(complaint.Complaint_ID, nextStatus, statusNote);
    setBusyAction(false);
    if (error) {
      setActionError(error);
      return;
    }
    setStatusNote('');
    setActionSuccess('Complaint status updated.');
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    if (!troubleshootingActions.trim() || !resolutionDetails.trim()) {
      setActionError('Please enter both Troubleshooting Actions and Resolution Summary.');
      return;
    }
    setBusyAction(true);
    setActionError('');
    setActionSuccess('');
    const { error } = await resolveComplaint({
      complaintId: complaint.Complaint_ID,
      troubleshootingActions,
      troubleshootingMethod,
      resolutionDetails,
      remarks: resRemarks,
      equipmentReplacementDetails: equipmentReplacement,
    });
    setBusyAction(false);
    if (error) {
      setActionError(error);
      return;
    }
    setTroubleshootingActions('');
    setResolutionDetails('');
    setResRemarks('');
    setEquipmentReplacement('');
    setActionSuccess('Resolution record saved.');
  };

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    if (!feedbackDetails.trim()) {
      setActionError(
        isResolvedConfirmed
          ? 'Please enter your verification comment.'
          : 'An escalation reason is required when reporting an unresolved issue.'
      );
      return;
    }
    setBusyAction(true);
    setActionError('');
    setActionSuccess('');
    const { error } = await submitFeedback({
      complaintId: complaint.Complaint_ID,
      isResolvedConfirmed,
      feedbackDetails,
    });
    setBusyAction(false);
    if (error) {
      setActionError(error);
      return;
    }
    setFeedbackDetails('');
    setActionSuccess(
      isResolvedConfirmed
        ? 'Resolution confirmed and verification feedback saved.'
        : 'Escalation feedback submitted. Complaint returned to In Progress.'
    );
  };

  const handleQuickStatus = async (status: ComplaintStatus, note: string) => {
    if (busyAction) return;
    setBusyAction(true);
    setActionError('');
    setActionSuccess('');
    const { error } = await updateComplaintStatus(complaint.Complaint_ID, status, note);
    setBusyAction(false);
    if (error) {
      setActionError(error);
      return;
    }
    setActionSuccess(`Complaint status updated to ${status}.`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/complaints"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0F2E7A] hover:text-[#1857D6] bg-white border border-slate-200 px-2.5 py-1.5 rounded-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t('back')}
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold text-[#0A1A3C] font-mono tabular-nums">
                {complaint.Reference_No}
              </h1>
              <ComplaintStatusBadge status={complaint.Current_Status} />
              {!isUserRole && <SlaStatusBadge status={slaStatus} />}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {t('loggedOn')} {new Date(complaint.Complaint_Date).toLocaleString()} •{' '}
              {category?.Category_Name}
            </p>
          </div>
        </div>

        {isItStaff && !isFinalized && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyAction}
              onClick={() =>
                handleQuickStatus('Closed', 'Ditutup secara rasmi oleh Pegawai Unit IT.')
              }
              className="px-3 py-1.5 rounded-md bg-[#0A1A3C] hover:bg-[#0F2E7A] disabled:opacity-60 text-white text-xs font-medium transition"
            >
              {t('closeTicket')}
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={() =>
                handleQuickStatus('Cancelled', 'Aduan dibatalkan (duplikasi / tidak sah).')
              }
              className="px-3 py-1.5 rounded-md border border-slate-300 text-rose-700 hover:bg-rose-50 disabled:opacity-60 text-xs font-medium transition"
            >
              {t('cancelTicket')}
            </button>
          </div>
        )}
      </div>

      {actionError && (
        <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {actionSuccess}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Main Column (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Issue Details */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2.5">
              {t('complaintSpec')}
            </div>
            <p className="text-sm text-[#0A1A3C] leading-relaxed">{complaint.Problem_Description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
              <div>
                <div className="text-[11px] text-slate-400 uppercase tracking-wider">
                  {t('location')}
                </div>
                <div className="font-medium text-[#0A1A3C] mt-0.5">
                  {complaint.Complaint_Location}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 uppercase tracking-wider">
                  {t('complainant')}
                </div>
                <div className="font-medium text-[#0A1A3C] mt-0.5">{complainant?.Name}</div>
                <div className="text-[11px] text-slate-500">
                  {complainant?.Department} • Ext. {complainant?.Extension_Number ?? '-'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 uppercase tracking-wider">
                  {t('application')}
                </div>
                <div className="font-medium text-[#0A1A3C] mt-0.5">
                  {complaint.Application_Name ?? '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Recorded Resolution */}
          {resolution && (
            <div className="bg-white border border-slate-200 border-l-4 border-l-emerald-600 rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t('resolutionRecord')}
                </h2>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {resolution.Completion_Date} {resolution.Completion_Time}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                <div>
                  <span className="text-slate-400 block text-[11px]">{t('method')}</span>
                  <span className="font-medium text-[#0A1A3C]">
                    {resolution.Troubleshooting_Method}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">{t('resolvedBy')}</span>
                  <span className="font-medium text-[#0A1A3C]">
                    {state.users.find((u) => u.User_ID === resolution.Resolved_By)?.Name}
                  </span>
                </div>
              </div>
              <div className="text-xs">
                <span className="text-slate-400 block text-[11px]">{t('actionsTaken')}</span>
                <p className="text-slate-800 mt-0.5">{resolution.Troubleshooting_Actions}</p>
              </div>
              <div className="text-xs">
                <span className="text-slate-400 block text-[11px]">{t('outcome')}</span>
                <p className="text-slate-800 mt-0.5">{resolution.Resolution_Details}</p>
              </div>
              {resolution.Equipment_Replacement_Details && (
                <div className="text-xs bg-[#E0F2FF]/40 px-3 py-2 rounded border border-[#93C5FD]/50">
                  <span className="font-medium text-[#0F2E7A]">{t('loanReplacement')}: </span>
                  <span className="text-slate-700">{resolution.Equipment_Replacement_Details}</span>
                </div>
              )}
              {resolutions.length > 1 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Previous Resolution Attempts ({resolutions.length - 1})
                  </div>
                  {resolutions
                    .slice(0, -1)
                    .reverse()
                    .map((prev) => (
                      <div
                        key={prev.Resolution_ID}
                        className="text-xs bg-slate-50 border border-slate-200 rounded p-2.5 space-y-0.5"
                      >
                        <div className="flex justify-between text-[11px] text-slate-500 tabular-nums">
                          <span className="font-medium text-slate-700">
                            {prev.Troubleshooting_Method}
                          </span>
                          <span>
                            {prev.Completion_Date} {prev.Completion_Time}
                          </span>
                        </div>
                        <p className="text-slate-600">{prev.Resolution_Details}</p>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* User Verification Form */}
          {complaint.Current_Status === 'Completed' && (isOwner || isItStaff) && (
            <div className="bg-white border border-[#1857D6] rounded-lg p-5 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#1857D6]">
                {t('userVerificationReq')}
              </h2>
              <p className="text-xs text-slate-600">{t('userVerificationDesc')}</p>
              <form onSubmit={handleFeedback} className="space-y-3">
                <div className="flex gap-5 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={isResolvedConfirmed}
                      onChange={() => setIsResolvedConfirmed(true)}
                    />
                    <span className="font-medium text-[#0A1A3C]">{t('confirmResolvedClose')}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={!isResolvedConfirmed}
                      onChange={() => setIsResolvedConfirmed(false)}
                    />
                    <span className="font-medium text-amber-700">{t('issuePersistsReopen')}</span>
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isResolvedConfirmed
                      ? 'Verification Comment (Required)'
                      : 'Escalation Reason (Required — explain why the issue persists)'}{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={feedbackDetails}
                    onChange={(e) => setFeedbackDetails(e.target.value)}
                    placeholder={
                      isResolvedConfirmed
                        ? 'Confirm the issue is resolved...'
                        : 'Explain why the issue remains unresolved, what happened after troubleshooting, and any additional details...'
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="px-3.5 py-2 rounded-md bg-[#1857D6] hover:bg-[#0F2E7A] disabled:opacity-60 text-white text-xs font-medium transition"
                >
                  {busyAction ? 'Submitting...' : t('submitVerification')}
                </button>
              </form>
            </div>
          )}

          {/* Recorded Feedback */}
          {feedbackList.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {t('userFeedback')}
              </h2>
              {feedbackList.map((fb) => (
                <div
                  key={fb.Feedback_ID}
                  className="text-xs bg-[#f4f7fb] p-3 rounded border border-slate-200"
                >
                  <div className="flex justify-between font-medium text-[#0A1A3C]">
                    <span>{fb.Is_Resolved_Confirmed ? 'Confirmed Resolved' : 'Reopened'}</span>
                    <span className="text-slate-400 tabular-nums">
                      {new Date(fb.Feedback_Date).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1">{fb.Feedback_Details}</p>
                </div>
              ))}
            </div>
          )}

          {/* Technical Resolution Form */}
          {isTech && !isFinalized && complaint.Current_Status !== 'Completed' && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                {t('recordTechResolution')}
              </h2>
              <form onSubmit={handleResolve} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">{t('method')}</label>
                    <select
                      value={troubleshootingMethod}
                      onChange={(e) => setTroubleshootingMethod(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
                    >
                      <option>On-site Troubleshooting</option>
                      <option>Remote Desktop / Configuration</option>
                      <option>Hardware Swap / Loan Unit</option>
                      <option>Network Port / Cabling Patch</option>
                      <option>Application / Server Restart</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      {t('loanReplacement')}
                    </label>
                    <input
                      type="text"
                      value={equipmentReplacement}
                      onChange={(e) => setEquipmentReplacement(e.target.value)}
                      placeholder="e.g. Loan Printer HP M404 #LN-02"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {t('troubleshootingActions')} <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={troubleshootingActions}
                    onChange={(e) => setTroubleshootingActions(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {t('resolutionSummary')} <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={resolutionDetails}
                    onChange={(e) => setResolutionDetails(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                    required
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-[#1857D6] hover:bg-[#0F2E7A] text-white font-medium transition"
                  >
                    {t('completeNotify')}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Progress Audit Trail */}
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-4">
              {t('activityLog')}
            </h2>
            <div className="space-y-3.5 border-l border-[#93C5FD] ml-1.5 pl-4">
              {progressList.map((p) => {
                const actor = state.users.find((u) => u.User_ID === p.Updated_By);
                return (
                  <div key={p.Progress_ID} className="relative text-xs">
                    <span
                      className={`w-2 h-2 rounded-full ${getComplaintStatusDotClass(p.Status)} absolute -left-[20.5px] top-1.5 ring-4 ring-white`}
                    />
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-semibold text-[#0A1A3C]">{p.Status}</span>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {new Date(p.Updated_Date).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-0.5">{p.Update_Details}</p>
                    <div className="text-[11px] text-slate-400 mt-0.5">{actor?.Name ?? 'System'}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Metadata & Actions Column (4 cols) */}
        <div className="lg:col-span-4 space-y-5">
          {/* SLA Panel (Hidden for USER role) */}
          {!isUserRole && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                {t('slaTarget')}
              </h2>
              {monitoring && monitoring.Deadline ? (
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('severity')}</span>
                    <span className="font-medium text-[#0A1A3C]">
                      {monitoring.SLA_Category} • {monitoring.Severity_Level}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('resWindow')}</span>
                    <span className="font-medium text-[#0A1A3C] tabular-nums">
                      {(monitoring.Resolution_Time_Target ?? 0) >= 1440
                        ? `${Math.round((monitoring.Resolution_Time_Target ?? 0) / 1440)} days`
                        : `${monitoring.Resolution_Time_Target ?? 0} mins`}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-100">
                    <span className="text-slate-500">{t('remaining')}</span>
                    <span className="font-semibold text-[#0A1A3C] tabular-nums">
                      {formatDeadlineCountdown(monitoring.Deadline, complaint.Current_Status)}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Pending triage by IT Staff / Contractor.</p>
              )}
            </div>
          )}

          {/* Asset Panel */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              {t('linkedAsset')}
            </h2>
            {asset ? (
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-mono font-semibold text-[#0A1A3C]">{asset.Asset_Code}</span>
                  <ContractBadge status={asset.Contract_Coverage_Status} />
                </div>
                <div className="text-slate-700">{asset.Asset_Type}</div>
                <div className="text-[11px] text-slate-500 font-mono">
                  S/N: {asset.Serial_Number}
                </div>
                <div className="text-[11px] text-slate-500 font-mono">
                  {asset.Device_ID ?? '-'} • {asset.IP_Address ?? '-'}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">{t('noAssetLinked')}</p>
            )}
          </div>

          {/* Tech Controls */}
          {isTech && !isFinalized && (
            <>
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  {t('updateStatus')}
                </h2>
                <form onSubmit={handleStatusUpdate} className="space-y-2 text-xs">
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    <option value="Assigned to Contractor">Assigned to Contractor</option>
                    <option value="In Progress">In Progress</option>
                    <option value="In Monitoring">In Monitoring (KIV - 30 Days)</option>
                    <option value="Completed">Completed</option>
                    {isItStaff && <option value="Closed">Closed</option>}
                    {isItStaff && <option value="Cancelled">Cancelled</option>}
                  </select>
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Progress note..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                  />
                  <button
                    type="submit"
                    className="w-full py-1.5 rounded-md bg-[#0A1A3C] hover:bg-[#0F2E7A] text-white font-medium transition"
                  >
                    {t('updateStatus')}
                  </button>
                </form>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  {t('assignEscalate')}
                </h2>
                <form onSubmit={handleAllocate} className="space-y-2 text-xs">
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    {techUsers.map((u) => (
                      <option key={u.User_ID} value={u.User_ID}>
                        {u.Name} ({u.Account_Type})
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={supportLevel}
                      onChange={(e) => setSupportLevel(e.target.value as SupportLevel)}
                      className="w-full px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                    >
                      <option value="Level 1">Level 1</option>
                      <option value="Level 2">Level 2</option>
                      <option value="Level 3">Level 3</option>
                    </select>
                    <input
                      type="text"
                      value={allocatedTeam}
                      onChange={(e) => setAllocatedTeam(e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-300 rounded-md"
                    />
                  </div>
                  <select
                    value={slaPresetIndex}
                    onChange={(e) => setSlaPresetIndex(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    {SLA_PRESETS.map((p, idx) => (
                      <option key={`${p.slaCategory}-${p.severityLevel}`} value={idx}>
                        {p.slaCategory} — {p.severityLevel}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={allocRemarks}
                    onChange={(e) => setAllocRemarks(e.target.value)}
                    placeholder="Remarks..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    value={escalationReason}
                    onChange={(e) => setEscalationReason(e.target.value)}
                    placeholder="Escalation reason (optional)..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                  />
                  <button
                    type="submit"
                    className="w-full py-1.5 rounded-md bg-[#1857D6] hover:bg-[#0F2E7A] text-white font-medium transition"
                  >
                    {t('applyAssignment')}
                  </button>
                </form>
              </div>
            </>
          )}

          {/* Allocation History */}
          {allocations.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                {t('allocations')}
              </h2>
              {allocations.map((a) => {
                const person = state.users.find((u) => u.User_ID === a.Allocated_Personnel_ID);
                return (
                  <div
                    key={a.Allocation_ID}
                    className="text-xs p-2.5 rounded bg-[#f4f7fb] border border-slate-200"
                  >
                    <div className="font-medium text-[#0A1A3C]">
                      {person?.Name} • {a.Support_Level}
                    </div>
                    <div className="text-[11px] text-slate-500">{a.Allocated_Team}</div>
                    {a.Escalation_Reason && (
                      <div className="text-[11px] text-amber-700 mt-1">
                        Escalated: {a.Escalation_Reason}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
