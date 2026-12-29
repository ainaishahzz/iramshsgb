'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AccountType,
  Asset,
  Complaint,
  ComplaintAllocation,
  ComplaintCategory,
  ComplaintFeedback,
  ComplaintProgress,
  ComplaintResolution,
  ComplaintStatus,
  ContractCoverageStatus,
  IramsPrototypeState,
  SupportLevel,
  User,
} from '@/types/irams';
import { createClient } from '@/lib/supabase/client';
import { SLA_PRESETS } from '@/lib/sla';
import {
  loadSupabaseIramsState,
  SupabaseIdMaps,
  updateMySupabaseProfile,
} from '@/lib/supabase/database';

const BORANG_CATEGORIES: ComplaintCategory[] = [
  {
    Category_ID: 1,
    Category_Name: 'Komputer / Notebook',
    Category_Description: 'Desktop PC, monitor, laptop, UPS, keyboard, and workstation issues',
  },
  {
    Category_ID: 2,
    Category_Name: 'Pencetak',
    Category_Description: 'Laser printer, thermal barcode printer, toner, or paper jam faults',
  },
  {
    Category_ID: 3,
    Category_Name: 'Internet',
    Category_Description: 'LAN port, hospital Wi-Fi, network switch, or 1GovNet connectivity',
  },
  {
    Category_ID: 4,
    Category_Name: 'Lain-lain',
    Category_Description: 'HIS/KKM applications, ID resets, or other ICT issues',
  },
];

const EMPTY_STATE: IramsPrototypeState = {
  users: [],
  categories: BORANG_CATEGORIES,
  assets: [],
  complaints: [],
  allocations: [],
  progress: [],
  feedback: [],
  resolutions: [],
  monitoring: [],
};

interface SubmitComplaintInput {
  categoryId: number;
  otherCategoryDetail?: string;
  assetSerialOrCode?: string;
  complaintLocation: string;
  problemDescription: string;
}

interface UpdateProfileInput {
  name: string;
  department: string;
  positionGrade: string;
  contactNumber: string;
  extensionNumber: string;
  workLocation: string;
}

interface AllocateComplaintInput {
  complaintId: number;
  allocatedPersonnelId: number;
  allocatedTeam: string;
  supportLevel: SupportLevel;
  remarks: string;
  escalationReason?: string;
  newStatus?: ComplaintStatus;
  slaPresetIndex?: number;
}

interface ResolveComplaintInput {
  complaintId: number;
  troubleshootingActions: string;
  troubleshootingMethod: string;
  resolutionDetails: string;
  remarks: string;
  equipmentReplacementDetails: string;
}

interface SubmitFeedbackInput {
  complaintId: number;
  isResolvedConfirmed: boolean;
  feedbackDetails: string;
}

interface AddAssetInput {
  assetType: string;
  serialNumber: string;
  assetCode: string;
  assetLocation: string;
  deviceId: string;
  ipAddress: string;
  contractCoverageStatus: ContractCoverageStatus;
}

interface RegisterUserApiInput {
  full_name: string;
  email: string;
  password: string;
  staff_id?: string;
  department: string;
  position: string;
  phone_number: string;
  extension_number?: string;
  work_location: string;
  role: 'Hospital Staff' | 'IT Staff' | 'IT Contractor';
  account_status: 'Active' | 'Inactive';
}

interface UpdateUserApiInput {
  full_name: string;
  staff_id?: string;
  department: string;
  position: string;
  phone_number: string;
  extension_number?: string;
  work_location: string;
  role: 'Hospital Staff' | 'IT Staff' | 'IT Contractor';
  account_status: 'Active' | 'Inactive';
}

interface PrototypeContextValue {
  state: IramsPrototypeState;
  currentUser: User | null;
  isHydrated: boolean;
  isSupabaseConnected: boolean;
  lastError: string | null;
  signInWithSupabase: (email: string, password: string) => Promise<{ error: string | null }>;
  logout: () => Promise<void>;
  submitComplaint: (
    input: SubmitComplaintInput
  ) => Promise<{ complaint: Complaint | null; error: string | null }>;
  allocateComplaint: (input: AllocateComplaintInput) => Promise<{ error: string | null }>;
  updateComplaintStatus: (
    complaintId: number,
    status: ComplaintStatus,
    details: string
  ) => Promise<{ error: string | null }>;
  resolveComplaint: (input: ResolveComplaintInput) => Promise<{ error: string | null }>;
  submitFeedback: (input: SubmitFeedbackInput) => Promise<{ error: string | null }>;
  markNotificationRead: (monitoringId: number) => void;
  markAllNotificationsRead: () => void;
  addAsset: (input: AddAssetInput) => Promise<{ asset: Asset | null; error: string | null }>;
  updateAsset: (assetId: number, input: AddAssetInput) => Promise<{ error: string | null }>;
  saveReportRecord: (input: {
    reportType: string;
    periodStart: string;
    periodEnd: string;
  }) => Promise<{ error: string | null }>;
  registerUser: (input: RegisterUserApiInput) => Promise<{ error: string | null }>;
  updateUserRecord: (
    numUserId: number,
    input: UpdateUserApiInput
  ) => Promise<{ error: string | null }>;
  updateUserProfile: (input: UpdateProfileInput) => Promise<{ error: string | null }>;
  resetDemoData: () => void;
}

const PrototypeContext = createContext<PrototypeContextValue | null>(null);

export function PrototypeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<IramsPrototypeState>(EMPTY_STATE);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [supabaseAuthId, setSupabaseAuthId] = useState<string | null>(null);
  const [supabaseIdMaps, setSupabaseIdMaps] = useState<SupabaseIdMaps | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const refreshFromSupabase = useCallback(
    async (authId: string, email?: string, fullName?: string) => {
      const loaded = await loadSupabaseIramsState(authId, email, fullName);
      setState(loaded.state);
      setSupabaseIdMaps(loaded.idMaps);
      setCurrentUserId(loaded.currentUserNumId);
      setLastError(loaded.dbError);
    },
    []
  );

  const buildComplaintUrl = (complaintNumId: number) => {
    if (typeof window === 'undefined') return undefined;
    return `${window.location.origin}/complaints/${complaintNumId}`;
  };

  const triggerEmailNotification = (payload: {
    to: string;
    subject: string;
    heading: string;
    referenceNo: string;
    statusLabel: string;
    summary: string;
    actionUrl?: string;
  }) => {
    if (!payload.to || !payload.to.includes('@')) return;
    void fetch('/api/notifications/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          console.warn('[IRAMS Email Notification]', res.status, body.error || 'Email not sent');
        }
      })
      .catch((err) => {
        console.warn('[IRAMS Email Notification]', err);
      });
  };

  useEffect(() => {
    let subscription: { unsubscribe: () => void } | null = null;

    try {
      const supabase = createClient();

      const syncAuth = async () => {
        try {
          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (!user) {
            setSupabaseAuthId(null);
            setSupabaseIdMaps(null);
            setCurrentUserId(null);
            setState(EMPTY_STATE);
            return;
          }

          setSupabaseAuthId(user.id);
          await refreshFromSupabase(
            user.id,
            user.email,
            user.user_metadata?.full_name as string | undefined
          );
        } catch (err) {
          setLastError(err instanceof Error ? err.message : 'Failed to sync session');
        } finally {
          setIsHydrated(true);
        }
      };

      void syncAuth();

      const authListener = supabase.auth.onAuthStateChange(() => {
        void syncAuth();
      });
      subscription = authListener.data.subscription;
    } catch (err) {
      setLastError(err instanceof Error ? err.message : 'Supabase client initialization failed');
      setIsHydrated(true);
    }

    return () => {
      subscription?.unsubscribe();
    };
  }, [refreshFromSupabase]);

  const currentUser = currentUserId
    ? state.users.find((u) => u.User_ID === currentUserId) ?? null
    : null;

  const signInWithSupabase = async (
    email: string,
    password: string
  ): Promise<{ error: string | null }> => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        return { error: error.message };
      }
      if (data.user) {
        const loaded = await loadSupabaseIramsState(
          data.user.id,
          data.user.email,
          data.user.user_metadata?.full_name as string | undefined
        );
        const signedInUser = loaded.state.users.find(
          (u) => u.User_ID === loaded.currentUserNumId
        );
        if (signedInUser?.Account_Status === 'Inactive') {
          await supabase.auth.signOut();
          return {
            error: 'Your account is currently Inactive. Please contact IT Department Staff.',
          };
        }
        setSupabaseAuthId(data.user.id);
        setState(loaded.state);
        setSupabaseIdMaps(loaded.idMaps);
        setCurrentUserId(loaded.currentUserNumId);
        setLastError(loaded.dbError);
      }
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Authentication failed' };
    }
  };

  const logout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // ignore if client unavailable
    }
    setSupabaseAuthId(null);
    setSupabaseIdMaps(null);
    setCurrentUserId(null);
    setState(EMPTY_STATE);
  };

  const submitComplaint = async (
    input: SubmitComplaintInput
  ): Promise<{ complaint: Complaint | null; error: string | null }> => {
    const supabase = createClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      const msg = authErr?.message || 'You must be signed in to submit a complaint.';
      setLastError(msg);
      return { complaint: null, error: msg };
    }

    const refNo = `IRAMS-2026-${String(Date.now()).slice(-6)}`;
    const assetInput = input.assetSerialOrCode?.trim() ?? '';
    let resolvedAssetUuid: string | null = null;

    if (assetInput) {
      const existingAsset = state.assets.find(
        (a) =>
          a.Asset_Code.toLowerCase() === assetInput.toLowerCase() ||
          a.Serial_Number.toLowerCase() === assetInput.toLowerCase()
      );
      if (existingAsset) {
        resolvedAssetUuid = supabaseIdMaps?.assetUuidByNum[existingAsset.Asset_ID] ?? null;
      } else {
        const { data: assetMatch } = await supabase
          .from('assets')
          .select('id')
          .or(`asset_code.ilike.${assetInput},asset_serial_number.ilike.${assetInput}`)
          .maybeSingle();
        resolvedAssetUuid = assetMatch?.id ?? null;
      }
    }

    const otherDetail = input.otherCategoryDetail?.trim() || null;
    const categoryName =
      state.categories.find((c) => c.Category_ID === input.categoryId)?.Category_Name ??
      'Lain-lain';

    const descriptionWithAsset =
      assetInput && !resolvedAssetUuid
        ? `${input.problemDescription.trim()}\n[No. Siri Aset: ${assetInput}]`
        : input.problemDescription.trim();

    const { data: inserted, error: insertErr } = await supabase
      .from('complaints')
      .insert({
        complaint_reference: refNo,
        user_id: user.id,
        asset_id: resolvedAssetUuid,
        complaint_category: categoryName,
        other_category_detail: otherDetail,
        complaint_title: `${categoryName} - ${input.complaintLocation.trim()}`,
        complaint_description: descriptionWithAsset,
        location: input.complaintLocation.trim(),
        status: 'Open',
      })
      .select('complaints_id, complaint_reference')
      .single();

    if (insertErr || !inserted) {
      const msg = insertErr?.message || 'Failed to save complaint to Supabase.';
      setLastError(msg);
      return { complaint: null, error: msg };
    }

    const { error: progressErr } = await supabase.from('complaint_progress').insert({
      complaint_id: inserted.complaints_id,
      updated_by: user.id,
      status: 'Open',
      progress_description: 'Aduan baru dihantar melalui Borang Aduan IT digital.',
    });

    if (progressErr) {
      setLastError(progressErr.message);
      return { complaint: null, error: progressErr.message };
    }

    const loaded = await loadSupabaseIramsState(
      user.id,
      user.email,
      user.user_metadata?.full_name as string | undefined
    );
    setState(loaded.state);
    setSupabaseIdMaps(loaded.idMaps);
    setCurrentUserId(loaded.currentUserNumId);
    setLastError(loaded.dbError);

    const createdComplaint =
      loaded.state.complaints.find((c) => c.Reference_No === inserted.complaint_reference) ?? null;

    if (!createdComplaint) {
      return {
        complaint: null,
        error: loaded.dbError || 'Complaint was inserted but could not be reloaded.',
      };
    }

    const complaintUrl = buildComplaintUrl(createdComplaint.Complaint_ID);
    const notifiedEmails = new Set<string>();

    if (user.email) {
      notifiedEmails.add(user.email.toLowerCase());
      triggerEmailNotification({
        to: user.email,
        subject: `[IRAMS] Complaint Submitted: ${createdComplaint.Reference_No}`,
        heading: 'IT Complaint Received',
        referenceNo: createdComplaint.Reference_No,
        statusLabel: 'Open',
        summary: `Your IT complaint at ${input.complaintLocation.trim()} (${categoryName}) has been registered with status Open.`,
        actionUrl: complaintUrl,
      });
    }

    // Notify IT Contractor(s) when Hospital Staff submits a new complaint
    const submitterRole =
      loaded.state.users.find((u) => u.User_ID === loaded.currentUserNumId)?.Account_Type ?? 'USER';
    if (submitterRole === 'USER') {
      const contractors = loaded.state.users.filter(
        (u) => u.Account_Type === 'CONTRACTOR' && u.Account_Status !== 'Inactive'
      );
      for (const contractor of contractors) {
        const emailLower = contractor.Login_ID?.toLowerCase();
        if (emailLower && !notifiedEmails.has(emailLower)) {
          notifiedEmails.add(emailLower);
          triggerEmailNotification({
            to: contractor.Login_ID,
            subject: `[IRAMS] New Complaint (${categoryName}): ${createdComplaint.Reference_No}`,
            heading: 'New Hospital Staff IT Complaint',
            referenceNo: createdComplaint.Reference_No,
            statusLabel: 'Open',
            summary: `Category: ${categoryName}. Location: ${input.complaintLocation.trim()}. Issue: ${input.problemDescription.trim()}`,
            actionUrl: complaintUrl,
          });
        }
      }
    }

    return { complaint: createdComplaint, error: null };
  };

  const allocateComplaint = async (
    input: AllocateComplaintInput
  ): Promise<{ error: string | null }> => {
    if (!supabaseAuthId || !supabaseIdMaps || !currentUser) {
      return { error: 'You must be signed in to assign complaints.' };
    }
    if (currentUser.Account_Type === 'USER') {
      return { error: 'Insufficient permissions. Hospital Staff cannot assign complaints.' };
    }
    const existingComplaint = state.complaints.find((c) => c.Complaint_ID === input.complaintId);
    if (!existingComplaint) {
      return { error: 'Complaint record not found.' };
    }
    if (
      existingComplaint.Current_Status === 'Closed' ||
      existingComplaint.Current_Status === 'Cancelled'
    ) {
      return { error: 'Cannot assign a Closed or Cancelled complaint.' };
    }
    const complaintUuid = supabaseIdMaps.complaintUuidByNum[input.complaintId];
    const assigneeUuid = supabaseIdMaps.userUuidByNum[input.allocatedPersonnelId];
    if (!complaintUuid || !assigneeUuid) {
      return { error: 'Complaint or assignee record not found.' };
    }

    const assignee = state.users.find((u) => u.User_ID === input.allocatedPersonnelId);
    if (!assignee || assignee.Account_Type === 'USER') {
      return { error: 'Invalid assignee. Select an IT Contractor or IT Staff member.' };
    }
    const complainant = state.users.find((u) => u.User_ID === existingComplaint.User_ID);
    const targetStatus: ComplaintStatus =
      input.newStatus ??
      (assignee.Account_Type === 'CONTRACTOR' ? 'Assigned to Contractor' : 'In Progress');

    const contractorAllowed: ComplaintStatus[] = [
      'Assigned to Contractor',
      'In Progress',
      'In Monitoring',
      'Completed',
    ];
    if (currentUser.Account_Type === 'CONTRACTOR' && !contractorAllowed.includes(targetStatus)) {
      return { error: 'IT Contractor cannot set complaint status to Closed or Cancelled.' };
    }

    const actionLabel = (
      input.escalationReason
        ? `Dieskalasi ke ${input.supportLevel} (${assignee?.Name ?? 'Team'}): ${input.escalationReason}`
        : `Ditugaskan kepada ${assignee?.Name ?? 'Petugas'} (${input.supportLevel} — ${input.allocatedTeam}). ${input.remarks}`
    ).trim();

    const preset =
      input.slaPresetIndex !== undefined ? SLA_PRESETS[input.slaPresetIndex] : undefined;
    const deadlineIso = preset
      ? new Date(Date.now() + preset.resolutionTargetMinutes * 60000).toISOString()
      : null;

    const supabase = createClient();
    const { error: mgmtErr } = await supabase.from('complaint_management').insert({
      complaint_id: complaintUuid,
      assigned_to: assigneeUuid,
      assigned_by: supabaseAuthId,
      support_level: input.supportLevel,
      remarks: input.remarks || null,
      escalation_reason: input.escalationReason || null,
      sla_category: preset?.slaCategory ?? null,
      severity_level: preset?.severityLevel ?? null,
      response_time_target: preset?.responseTargetMinutes ?? null,
      resolution_time_target: preset?.resolutionTargetMinutes ?? null,
      deadline: deadlineIso,
    });

    if (mgmtErr) {
      setLastError(mgmtErr.message);
      return { error: mgmtErr.message };
    }

    const complaintPatch: { status: ComplaintStatus; priority?: string } = { status: targetStatus };
    if (preset?.severityLevel) {
      complaintPatch.priority = preset.severityLevel;
    }

    const { error: compErr } = await supabase
      .from('complaints')
      .update(complaintPatch)
      .eq('complaints_id', complaintUuid);

    if (compErr) {
      setLastError(compErr.message);
      return { error: compErr.message };
    }

    const { error: progErr } = await supabase.from('complaint_progress').insert({
      complaint_id: complaintUuid,
      updated_by: supabaseAuthId,
      status: targetStatus,
      progress_description: actionLabel,
    });

    if (progErr) {
      setLastError(progErr.message);
      return { error: progErr.message };
    }

    await refreshFromSupabase(supabaseAuthId);

    const complaintUrl = buildComplaintUrl(existingComplaint.Complaint_ID);
    const sentTo = new Set<string>();

    if (assignee.Login_ID) {
      sentTo.add(assignee.Login_ID.toLowerCase());
      triggerEmailNotification({
        to: assignee.Login_ID,
        subject: `[IRAMS] Ticket Assigned: ${existingComplaint.Reference_No}`,
        heading: `Complaint Assigned (${input.supportLevel})`,
        referenceNo: existingComplaint.Reference_No,
        statusLabel: targetStatus,
        summary: actionLabel,
        actionUrl: complaintUrl,
      });
    }

    if (complainant?.Login_ID && !sentTo.has(complainant.Login_ID.toLowerCase())) {
      triggerEmailNotification({
        to: complainant.Login_ID,
        subject: `[IRAMS] Complaint Update (${targetStatus}): ${existingComplaint.Reference_No}`,
        heading: 'Complaint Assigned for Action',
        referenceNo: existingComplaint.Reference_No,
        statusLabel: targetStatus,
        summary: actionLabel,
        actionUrl: complaintUrl,
      });
    }

    return { error: null };
  };

  const updateComplaintStatus = async (
    complaintId: number,
    status: ComplaintStatus,
    details: string
  ): Promise<{ error: string | null }> => {
    if (!supabaseAuthId || !supabaseIdMaps || !currentUser) {
      return { error: 'You must be signed in to update status.' };
    }
    if (currentUser.Account_Type === 'USER') {
      return {
        error:
          'Insufficient permissions. Hospital Staff cannot modify complaint status directly.',
      };
    }

    const contractorAllowed: ComplaintStatus[] = [
      'Assigned to Contractor',
      'In Progress',
      'In Monitoring',
      'Completed',
    ];
    const itStaffAllowed: ComplaintStatus[] = [
      'Assigned to Contractor',
      'In Progress',
      'In Monitoring',
      'Completed',
      'Closed',
      'Cancelled',
    ];
    const allowedStatuses =
      currentUser.Account_Type === 'IT_STAFF' ? itStaffAllowed : contractorAllowed;

    if (!allowedStatuses.includes(status)) {
      return {
        error: `Insufficient permissions. ${
          currentUser.Account_Type === 'CONTRACTOR' ? 'IT Contractor' : 'User'
        } cannot set status to "${status}".`,
      };
    }

    const existingComplaint = state.complaints.find((c) => c.Complaint_ID === complaintId);
    if (!existingComplaint) {
      return { error: 'Complaint record not found.' };
    }
    if (
      existingComplaint.Current_Status === 'Closed' ||
      existingComplaint.Current_Status === 'Cancelled'
    ) {
      return { error: `Complaint is already ${existingComplaint.Current_Status}.` };
    }

    const complaintUuid = supabaseIdMaps.complaintUuidByNum[complaintId];
    if (!complaintUuid) {
      return { error: 'Complaint record not found.' };
    }

    const complainant = state.users.find((u) => u.User_ID === existingComplaint.User_ID);
    const note = details.trim() || `Status dikemaskini kepada ${status}.`;
    const supabase = createClient();

    const { error } = await supabase
      .from('complaints')
      .update({ status })
      .eq('complaints_id', complaintUuid);

    if (error) {
      setLastError(error.message);
      return { error: error.message };
    }

    const { error: progErr } = await supabase.from('complaint_progress').insert({
      complaint_id: complaintUuid,
      updated_by: supabaseAuthId,
      status,
      progress_description: note,
    });

    if (progErr) {
      setLastError(progErr.message);
      return { error: progErr.message };
    }

    await refreshFromSupabase(supabaseAuthId);

    const statusDisplay = status === 'In Monitoring' ? 'In Monitoring (KIV - 30 Days)' : status;
    if (complainant?.Login_ID) {
      triggerEmailNotification({
        to: complainant.Login_ID,
        subject: `[IRAMS] Status Update (${statusDisplay}): ${existingComplaint.Reference_No}`,
        heading:
          status === 'Completed'
            ? 'IT Complaint Completed — Verification Required'
            : `Complaint Status Updated to ${statusDisplay}`,
        referenceNo: existingComplaint.Reference_No,
        statusLabel: statusDisplay,
        summary: note,
        actionUrl: buildComplaintUrl(complaintId),
      });
    }

    return { error: null };
  };

  const resolveComplaint = async (
    input: ResolveComplaintInput
  ): Promise<{ error: string | null }> => {
    if (!supabaseAuthId || !supabaseIdMaps || !currentUser) {
      return { error: 'You must be signed in to record resolution.' };
    }
    if (currentUser.Account_Type === 'USER') {
      return {
        error: 'Insufficient permissions. Only IT Staff or IT Contractor can record resolution.',
      };
    }
    if (!input.troubleshootingActions.trim() || !input.resolutionDetails.trim()) {
      return { error: 'Troubleshooting actions and resolution summary are required.' };
    }
    const existingComplaint = state.complaints.find((c) => c.Complaint_ID === input.complaintId);
    if (!existingComplaint) {
      return { error: 'Complaint record not found.' };
    }
    if (
      existingComplaint.Current_Status === 'Closed' ||
      existingComplaint.Current_Status === 'Cancelled'
    ) {
      return { error: `Complaint is already ${existingComplaint.Current_Status}.` };
    }
    const complaintUuid = supabaseIdMaps.complaintUuidByNum[input.complaintId];
    if (!complaintUuid) {
      return { error: 'Complaint record not found.' };
    }

    const complainant = state.users.find((u) => u.User_ID === existingComplaint.User_ID);
    const note = `Resolusi direkodkan: ${input.resolutionDetails.trim()}. Menunggu pengesahan pengadu.`;
    const supabase = createClient();

    const { error: resErr } = await supabase.from('complaint_resolution_history').insert({
      complaint_id: complaintUuid,
      resolved_by: supabaseAuthId,
      troubleshooting_actions: input.troubleshootingActions.trim(),
      troubleshooting_method: input.troubleshootingMethod.trim(),
      resolution_description: input.resolutionDetails.trim(),
      equipment_replacement_details: input.equipmentReplacementDetails.trim() || null,
    });

    if (resErr) {
      setLastError(resErr.message);
      return { error: resErr.message };
    }

    const { error: compErr } = await supabase
      .from('complaints')
      .update({ status: 'Completed' })
      .eq('complaints_id', complaintUuid);

    if (compErr) {
      setLastError(compErr.message);
      return { error: compErr.message };
    }

    const { error: progErr } = await supabase.from('complaint_progress').insert({
      complaint_id: complaintUuid,
      updated_by: supabaseAuthId,
      status: 'Completed',
      progress_description: note,
    });

    if (progErr) {
      setLastError(progErr.message);
      return { error: progErr.message };
    }

    await refreshFromSupabase(supabaseAuthId);

    if (complainant?.Login_ID) {
      triggerEmailNotification({
        to: complainant.Login_ID,
        subject: `[IRAMS] Complaint Resolved: ${existingComplaint.Reference_No}`,
        heading: 'IT Complaint Completed — Verification Required',
        referenceNo: existingComplaint.Reference_No,
        statusLabel: 'Completed',
        summary: `Resolution: ${input.resolutionDetails.trim()}. Please log in to confirm whether the issue is resolved or submit an escalation reason if it persists.`,
        actionUrl: buildComplaintUrl(input.complaintId),
      });
    }

    return { error: null };
  };

  const submitFeedback = async (
    input: SubmitFeedbackInput
  ): Promise<{ error: string | null }> => {
    if (!supabaseAuthId || !supabaseIdMaps || !currentUser) {
      return { error: 'You must be signed in to submit feedback.' };
    }
    const existingComplaint = state.complaints.find((c) => c.Complaint_ID === input.complaintId);
    if (!existingComplaint) {
      return { error: 'Complaint record not found.' };
    }
    if (existingComplaint.Current_Status !== 'Completed') {
      return { error: 'Verification feedback can only be submitted for Completed complaints.' };
    }
    const isOwner = existingComplaint.User_ID === currentUser.User_ID;
    const isItStaff = currentUser.Account_Type === 'IT_STAFF';
    if (!isOwner && !isItStaff) {
      return { error: 'Insufficient permissions to verify this complaint.' };
    }
    const trimmedDetails = input.feedbackDetails.trim();
    if (!trimmedDetails) {
      return {
        error: input.isResolvedConfirmed
          ? 'Please enter your verification comment.'
          : 'An escalation reason is required when the issue persists.',
      };
    }

    const complaintUuid = supabaseIdMaps.complaintUuidByNum[input.complaintId];
    if (!complaintUuid) {
      return { error: 'Complaint record not found.' };
    }

    const complainant = state.users.find((u) => u.User_ID === existingComplaint.User_ID);
    const complaintAllocations = state.allocations.filter(
      (a) => a.Complaint_ID === input.complaintId
    );
    const latestAllocation = complaintAllocations[complaintAllocations.length - 1];
    const latestAssignee = latestAllocation
      ? state.users.find((u) => u.User_ID === latestAllocation.Allocated_Personnel_ID)
      : null;

    const nextStatus: ComplaintStatus = input.isResolvedConfirmed ? 'Closed' : 'In Progress';
    const supabase = createClient();

    const { error: fbErr } = await supabase.from('complaint_feedback').insert({
      complaint_id: complaintUuid,
      user_id: supabaseAuthId,
      is_resolved_confirmed: input.isResolvedConfirmed,
      feedback_details: trimmedDetails,
    });

    if (fbErr) {
      setLastError(fbErr.message);
      return { error: fbErr.message };
    }

    if (isItStaff) {
      await supabase
        .from('complaints')
        .update({ status: nextStatus })
        .eq('complaints_id', complaintUuid);
    }

    await refreshFromSupabase(supabaseAuthId);

    const complaintUrl = buildComplaintUrl(input.complaintId);
    if (!input.isResolvedConfirmed) {
      // Notify responsible IT personnel (latest assignee, fallback to IT Staff/Contractors)
      const recipients = latestAssignee
        ? [latestAssignee]
        : state.users.filter(
            (u) => u.Account_Type !== 'USER' && u.Account_Status !== 'Inactive'
          );
      const sent = new Set<string>();
      for (const person of recipients) {
        const lower = person.Login_ID?.toLowerCase();
        if (lower && !sent.has(lower)) {
          sent.add(lower);
          triggerEmailNotification({
            to: person.Login_ID,
            subject: `[IRAMS] Escalation — Returned to In Progress: ${existingComplaint.Reference_No}`,
            heading: 'Complaint Unresolved — Escalation Feedback Submitted',
            referenceNo: existingComplaint.Reference_No,
            statusLabel: 'In Progress',
            summary: `User reported the issue persists. Escalation reason: ${trimmedDetails}`,
            actionUrl: complaintUrl,
          });
        }
      }
    } else if (complainant?.Login_ID) {
      triggerEmailNotification({
        to: complainant.Login_ID,
        subject: `[IRAMS] Complaint Closed: ${existingComplaint.Reference_No}`,
        heading: 'IT Complaint Formally Closed',
        referenceNo: existingComplaint.Reference_No,
        statusLabel: 'Closed',
        summary: `Thank you for confirming resolution. Verification note: ${trimmedDetails}`,
        actionUrl: complaintUrl,
      });
    }

    return { error: null };
  };

  const markNotificationRead = (monitoringId: number) => {
    setState((prev) => ({
      ...prev,
      monitoring: prev.monitoring.map((m) =>
        m.Monitoring_ID === monitoringId ? { ...m, Notification_Status: 'Read' } : m
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      monitoring: prev.monitoring.map((m) =>
        m.Recipient_ID === currentUser.User_ID || currentUser.Account_Type === 'IT_STAFF'
          ? { ...m, Notification_Status: 'Read' }
          : m
      ),
    }));
  };

  const addAsset = async (
    input: AddAssetInput
  ): Promise<{ asset: Asset | null; error: string | null }> => {
    if (!supabaseAuthId) {
      return { asset: null, error: 'You must be signed in to register assets.' };
    }
    const supabase = createClient();
    const { data, error } = await supabase
      .from('assets')
      .insert({
        asset_name: input.assetType.trim(),
        asset_serial_number: input.serialNumber.trim(),
        asset_code: input.assetCode.trim(),
        asset_category: input.assetType.trim(),
        location: input.assetLocation.trim(),
        device_id: input.deviceId.trim() || null,
        ip_address: input.ipAddress.trim() || null,
        asset_status: input.contractCoverageStatus,
      })
      .select()
      .single();

    if (error || !data) {
      setLastError(error?.message || 'Failed to register asset.');
      return { asset: null, error: error?.message || 'Failed to register asset.' };
    }

    await refreshFromSupabase(supabaseAuthId);
    return {
      asset: {
        Asset_ID: state.assets.length + 1,
        Asset_Type: input.assetType.trim(),
        Serial_Number: input.serialNumber.trim(),
        Asset_Code: input.assetCode.trim(),
        Asset_Location: input.assetLocation.trim(),
        Device_ID: input.deviceId.trim() || null,
        IP_Address: input.ipAddress.trim() || null,
        Contract_Coverage_Status: input.contractCoverageStatus,
      },
      error: null,
    };
  };

  const updateAsset = async (
    assetId: number,
    input: AddAssetInput
  ): Promise<{ error: string | null }> => {
    if (!supabaseAuthId || !supabaseIdMaps) {
      return { error: 'You must be signed in to update assets.' };
    }
    const assetUuid = supabaseIdMaps.assetUuidByNum[assetId];
    if (!assetUuid) {
      return { error: 'Asset record not found.' };
    }
    const supabase = createClient();
    const { error } = await supabase
      .from('assets')
      .update({
        asset_name: input.assetType.trim(),
        asset_serial_number: input.serialNumber.trim(),
        asset_code: input.assetCode.trim(),
        asset_category: input.assetType.trim(),
        location: input.assetLocation.trim(),
        device_id: input.deviceId.trim() || null,
        ip_address: input.ipAddress.trim() || null,
        asset_status: input.contractCoverageStatus,
      })
      .eq('id', assetUuid);

    if (error) {
      setLastError(error.message);
      return { error: error.message };
    }

    await refreshFromSupabase(supabaseAuthId);
    return { error: null };
  };

  const saveReportRecord = async (input: {
    reportType: string;
    periodStart: string;
    periodEnd: string;
  }): Promise<{ error: string | null }> => {
    if (!supabaseAuthId) {
      return { error: 'You must be signed in to save report records.' };
    }
    const supabase = createClient();
    const { error } = await supabase.from('reports').insert({
      generated_by: supabaseAuthId,
      report_type: input.reportType,
      report_period_start: input.periodStart,
      report_period_end: input.periodEnd,
    });

    if (error) {
      setLastError(error.message);
      return { error: error.message };
    }
    return { error: null };
  };

  const registerUser = async (input: RegisterUserApiInput): Promise<{ error: string | null }> => {
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const json = await res.json();
      if (!res.ok) {
        return { error: json.error || 'Failed to register user.' };
      }
      if (supabaseAuthId) {
        await refreshFromSupabase(supabaseAuthId);
      }
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Network error registering user.' };
    }
  };

  const updateUserRecord = async (
    numUserId: number,
    input: UpdateUserApiInput
  ): Promise<{ error: string | null }> => {
    const targetUuid = supabaseIdMaps?.userUuidByNum[numUserId];
    if (!targetUuid) {
      return { error: 'User record UUID not found.' };
    }

    try {
      const res = await fetch(`/api/users/${targetUuid}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const json = await res.json();
      if (!res.ok) {
        return { error: json.error || 'Failed to update user record.' };
      }
      if (supabaseAuthId) {
        await refreshFromSupabase(supabaseAuthId);
      }
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Network error updating user.' };
    }
  };

  const updateUserProfile = async (
    input: UpdateProfileInput
  ): Promise<{ error: string | null }> => {
    if (!currentUser || !supabaseAuthId) {
      return { error: 'You must be signed in to update your profile.' };
    }

    const { error } = await updateMySupabaseProfile(supabaseAuthId, {
      full_name: input.name.trim(),
      department: input.department.trim(),
      position: input.positionGrade.trim(),
      phone_number: input.contactNumber.trim(),
      extension_number: input.extensionNumber.trim() || null,
      work_location: input.workLocation.trim(),
    });

    if (error) {
      setLastError(error.message);
      return { error: error.message };
    }

    await refreshFromSupabase(
      supabaseAuthId,
      currentUser.Login_ID,
      input.name.trim()
    );
    return { error: null };
  };

  const resetDemoData = () => {
    if (supabaseAuthId) {
      void refreshFromSupabase(supabaseAuthId);
    }
  };

  return (
    <PrototypeContext.Provider
      value={{
        state,
        currentUser,
        isHydrated,
        isSupabaseConnected: Boolean(supabaseAuthId),
        lastError,
        signInWithSupabase,
        logout,
        submitComplaint,
        allocateComplaint,
        updateComplaintStatus,
        resolveComplaint,
        submitFeedback,
        markNotificationRead,
        markAllNotificationsRead,
        addAsset,
        updateAsset,
        saveReportRecord,
        registerUser,
        updateUserRecord,
        updateUserProfile,
        resetDemoData,
      }}
    >
      {children}
    </PrototypeContext.Provider>
  );
}

export function usePrototype() {
  const ctx = useContext(PrototypeContext);
  if (!ctx) {
    throw new Error('usePrototype must be used within PrototypeProvider');
  }
  return ctx;
}
