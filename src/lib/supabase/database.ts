import { createClient } from '@/lib/supabase/client';
import {
  AccountType,
  Asset,
  Complaint,
  ComplaintAllocation,
  ComplaintCategory,
  ComplaintFeedback,
  ComplaintMonitoring,
  ComplaintProgress,
  ComplaintResolution,
  ComplaintStatus,
  ContractCoverageStatus,
  IramsPrototypeState,
  SupportLevel,
  User,
} from '@/types/irams';

const IRAMS_CATEGORIES: ComplaintCategory[] = [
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

export type DbUserRole = 'Hospital Staff' | 'IT Staff' | 'IT Contractor';

export interface DbUserProfile {
  user_id?: string;
  id?: string;
  full_name: string;
  email: string;
  staff_id: string | null;
  department: string;
  position: string;
  phone_number: string;
  extension_number: string | null;
  work_location: string;
  role: DbUserRole;
  account_status?: 'Active' | 'Inactive';
  created_at: string;
  updated_at: string;
}

export interface DbAssetRow {
  asset_id?: string;
  id?: string;
  asset_name: string;
  asset_serial_number: string;
  asset_code: string | null;
  asset_category: string;
  location: string;
  device_id: string | null;
  ip_address: string | null;
  asset_status: string;
  created_at: string;
  updated_at?: string;
}

export interface DbComplaintRow {
  complaints_id?: string;
  id?: string;
  complaint_reference: string;
  user_id: string;
  asset_id: string | null;
  complaint_category: string;
  other_category_detail: string | null;
  complaint_title: string;
  complaint_description: string;
  location: string;
  priority: string | null;
  status: ComplaintStatus;
  submitted_at: string;
  updated_at: string;
}

export interface DbManagementRow {
  management_id?: string;
  id?: string;
  complaint_id: string;
  assigned_to: string;
  assigned_by: string;
  support_level: SupportLevel;
  assignment_date: string;
  remarks: string | null;
  escalation_reason: string | null;
  sla_category: string | null;
  severity_level: string | null;
  response_time_target: number | null;
  resolution_time_target: number | null;
  deadline: string | null;
  created_at?: string;
}

export interface DbProgressRow {
  progress_id?: string;
  id?: string;
  complaint_id: string;
  updated_by: string;
  status: string;
  progress_description: string;
  created_at: string;
}

export interface DbResolutionRow {
  resolution_id?: string;
  id?: string;
  complaint_id: string;
  resolved_by: string;
  troubleshooting_actions: string | null;
  troubleshooting_method: string | null;
  resolution_description: string;
  equipment_replacement_details: string | null;
  resolution_date: string;
  created_at: string;
}

export interface DbFeedbackRow {
  feedback_id?: string;
  id?: string;
  complaint_id: string;
  user_id: string;
  is_resolved_confirmed: boolean;
  feedback_details: string;
  created_at: string;
}

export interface DbReportRow {
  report_id?: string;
  id?: string;
  generated_by: string;
  report_type: string;
  report_period_start: string;
  report_period_end: string;
  generated_at: string;
}

export interface SupabaseIdMaps {
  userUuidByNum: Record<number, string>;
  userNumByUuid: Record<string, number>;
  assetUuidByNum: Record<number, string>;
  assetNumByUuid: Record<string, number>;
  complaintUuidByNum: Record<number, string>;
  complaintNumByUuid: Record<string, number>;
}

export function mapDbRoleToAccountType(role: DbUserRole): AccountType {
  switch (role) {
    case 'IT Staff':
      return 'IT_STAFF';
    case 'IT Contractor':
      return 'CONTRACTOR';
    default:
      return 'USER';
  }
}

export async function fetchAuthenticatedUserProfile(): Promise<DbUserProfile | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error || !data) return null;
  return data as DbUserProfile;
}

export async function updateMySupabaseProfile(
  userId: string,
  updates: Partial<
    Pick<
      DbUserProfile,
      'full_name' | 'department' | 'position' | 'phone_number' | 'extension_number' | 'work_location'
    >
  >
) {
  const supabase = createClient();
  return supabase.from('users').update(updates).eq('user_id', userId).select().single();
}

export async function loadSupabaseIramsState(
  authUserId: string,
  fallbackEmail?: string,
  fallbackName?: string
): Promise<{
  state: IramsPrototypeState;
  idMaps: SupabaseIdMaps;
  currentUserNumId: number;
  dbError: string | null;
}> {
  const supabase = createClient();

  const [usersRes, assetsRes, complaintsRes, mgmtRes, progressRes, resRes, fbRes] =
    await Promise.all([
      supabase.from('users').select('*').order('created_at', { ascending: true }),
      supabase.from('assets').select('*').order('created_at', { ascending: false }),
      supabase.from('complaints').select('*').order('submitted_at', { ascending: false }),
      supabase.from('complaint_management').select('*').order('assignment_date', { ascending: true }),
      supabase.from('complaint_progress').select('*').order('created_at', { ascending: true }),
      supabase.from('complaint_resolution_history').select('*').order('created_at', { ascending: true }),
      supabase.from('complaint_feedback').select('*').order('created_at', { ascending: true }),
    ]);

  const dbError = usersRes.error?.message || complaintsRes.error?.message || null;

  const dbUsers = (usersRes.data ?? []) as DbUserProfile[];
  const dbAssets = (assetsRes.data ?? []) as DbAssetRow[];
  const dbComplaints = (complaintsRes.data ?? []) as DbComplaintRow[];
  const dbMgmt = (mgmtRes.data ?? []) as DbManagementRow[];
  const dbProgress = (progressRes.data ?? []) as DbProgressRow[];
  const dbRes = (resRes.data ?? []) as DbResolutionRow[];
  const dbFb = (fbRes.data ?? []) as DbFeedbackRow[];

  const idMaps: SupabaseIdMaps = {
    userUuidByNum: {},
    userNumByUuid: {},
    assetUuidByNum: {},
    assetNumByUuid: {},
    complaintUuidByNum: {},
    complaintNumByUuid: {},
  };

  const users: User[] = dbUsers.map((u, idx) => {
    const numId = idx + 1;
    const uid = u.user_id ?? u.id ?? '';
    idMaps.userUuidByNum[numId] = uid;
    idMaps.userNumByUuid[uid] = numId;
    return {
      User_ID: numId,
      Staff_ID: u.staff_id,
      Name: u.full_name,
      Department: u.department || 'Hospital Sungai Buloh',
      Position_Grade: u.position || 'Staff',
      Contact_Number: u.phone_number || '-',
      Extension_Number: u.extension_number,
      Work_Location: u.work_location || 'Hospital Sungai Buloh',
      Login_ID: u.email,
      Account_Type: mapDbRoleToAccountType(u.role),
      Account_Status: u.account_status ?? 'Active',
      Created_At: u.created_at,
    };
  });

  const assets: Asset[] = dbAssets.map((a, idx) => {
    const numId = idx + 1;
    const aid = a.asset_id ?? a.id ?? '';
    idMaps.assetUuidByNum[numId] = aid;
    idMaps.assetNumByUuid[aid] = numId;
    const coverage: ContractCoverageStatus =
      a.asset_status === 'KKM Asset' || a.asset_status === 'Out of Contract'
        ? a.asset_status
        : 'Under Contract';
    return {
      Asset_ID: numId,
      Asset_Type: a.asset_category || a.asset_name,
      Serial_Number: a.asset_serial_number,
      Asset_Code: a.asset_code ?? a.asset_serial_number,
      Asset_Location: a.location,
      Device_ID: a.device_id,
      IP_Address: a.ip_address,
      Contract_Coverage_Status: coverage,
    };
  });

  const categories = IRAMS_CATEGORIES;
  const findCategoryId = (name: string) => {
    const match = categories.find((c) => c.Category_Name.toLowerCase() === name.toLowerCase());
    return match?.Category_ID ?? 4;
  };

  const complaints: Complaint[] = dbComplaints.map((c, idx) => {
    const numId = idx + 1;
    const cid = c.complaints_id ?? c.id ?? '';
    idMaps.complaintUuidByNum[numId] = cid;
    idMaps.complaintNumByUuid[cid] = numId;
    return {
      Complaint_ID: numId,
      Reference_No: c.complaint_reference,
      User_ID: idMaps.userNumByUuid[c.user_id] ?? 1,
      Category_ID: findCategoryId(c.complaint_category),
      Asset_ID: c.asset_id ? idMaps.assetNumByUuid[c.asset_id] ?? null : null,
      Complaint_Date: c.submitted_at,
      Application_Name: c.other_category_detail,
      Other_Category_Detail: c.other_category_detail,
      Problem_Description: c.complaint_description,
      Complaint_Location: c.location,
      Current_Status: c.status,
    };
  });

  const allocations: ComplaintAllocation[] = dbMgmt.map((m, idx) => ({
    Allocation_ID: idx + 1,
    Complaint_ID: idMaps.complaintNumByUuid[m.complaint_id] ?? 0,
    Allocated_Personnel_ID: idMaps.userNumByUuid[m.assigned_to] ?? 1,
    Allocated_Team: `${m.support_level} Support`,
    Support_Level: m.support_level,
    Allocation_Date: m.assignment_date,
    Allocation_Remarks: m.remarks,
    Escalation_Reason: m.escalation_reason,
  }));

  const progress: ComplaintProgress[] = dbProgress.map((p, idx) => ({
    Progress_ID: idx + 1,
    Complaint_ID: idMaps.complaintNumByUuid[p.complaint_id] ?? 0,
    Status: p.status,
    Updated_By: idMaps.userNumByUuid[p.updated_by] ?? 1,
    Updated_Date: p.created_at,
    Update_Details: p.progress_description,
  }));

  const resolutions: ComplaintResolution[] = dbRes.map((r, idx) => ({
    Resolution_ID: idx + 1,
    Complaint_ID: idMaps.complaintNumByUuid[r.complaint_id] ?? 0,
    Troubleshooting_Actions: r.troubleshooting_actions ?? '-',
    Troubleshooting_Method: r.troubleshooting_method ?? 'On-site Troubleshooting',
    Resolution_Details: r.resolution_description,
    Resolved_By: idMaps.userNumByUuid[r.resolved_by] ?? 1,
    Completion_Date: (r.resolution_date ?? r.created_at ?? '').slice(0, 10),
    Completion_Time: (r.resolution_date ?? r.created_at ?? '').slice(11, 19),
    Remarks: null,
    Equipment_Replacement_Details: r.equipment_replacement_details,
    Record_Date: r.created_at,
  }));

  const feedback: ComplaintFeedback[] = dbFb.map((f, idx) => ({
    Feedback_ID: idx + 1,
    Complaint_ID: idMaps.complaintNumByUuid[f.complaint_id] ?? 0,
    User_ID: idMaps.userNumByUuid[f.user_id] ?? 1,
    Is_Resolved_Confirmed: f.is_resolved_confirmed,
    Feedback_Details: f.feedback_details,
    Feedback_Date: f.created_at,
  }));

  const monitoring: ComplaintMonitoring[] = dbMgmt
    .filter((m) => m.deadline !== null)
    .map((m, idx) => ({
      Monitoring_ID: idx + 1,
      Complaint_ID: idMaps.complaintNumByUuid[m.complaint_id] ?? 0,
      Recipient_ID: idMaps.userNumByUuid[m.assigned_to] ?? 1,
      Notification_Type: 'SLA Tracking',
      Notification_Details: m.remarks,
      Notification_Date: (m.assignment_date ?? '').slice(0, 10),
      Notification_Time: (m.assignment_date ?? '').slice(11, 19),
      Notification_Status: 'Read',
      SLA_Category: m.sla_category,
      Severity_Level: m.severity_level,
      Response_Time_Target: m.response_time_target,
      Resolution_Time_Target: m.resolution_time_target,
      Actual_Response_Time: null,
      Actual_Resolution_Time: null,
      Deadline: m.deadline,
      SLA_Status: 'Within SLA',
      Alert_Status: 'None',
    }));

  if (!idMaps.userNumByUuid[authUserId]) {
    const fallbackNumId = users.length + 1;
    idMaps.userUuidByNum[fallbackNumId] = authUserId;
    idMaps.userNumByUuid[authUserId] = fallbackNumId;
    users.push({
      User_ID: fallbackNumId,
      Name: fallbackName || fallbackEmail || 'Hospital Staff',
      Department: 'Hospital Sungai Buloh',
      Position_Grade: 'Staff',
      Contact_Number: '-',
      Extension_Number: null,
      Work_Location: 'Hospital Sungai Buloh',
      Login_ID: fallbackEmail || authUserId,
      Account_Type: 'USER',
      Created_At: new Date().toISOString(),
    });
  }

  const currentUserNumId = idMaps.userNumByUuid[authUserId];

  return {
    state: {
      users,
      categories,
      assets,
      complaints,
      allocations,
      progress,
      feedback,
      resolutions,
      monitoring,
    },
    idMaps,
    currentUserNumId,
    dbError,
  };
}
