import { ComplaintStatus, SlaStatus } from '@/types/irams';

export interface SlaPreset {
  slaCategory: 'Technical' | 'Network' | 'Application' | 'Hardware Replacement';
  severityLevel: string;
  responseTargetMinutes: number;
  resolutionTargetMinutes: number;
  description: string;
}

export const SLA_PRESETS: SlaPreset[] = [
  {
    slaCategory: 'Technical',
    severityLevel: 'Severity 1',
    responseTargetMinutes: 30,
    resolutionTargetMinutes: 120,
    description: 'Critical / Blackout — 30-min response (BCP)',
  },
  {
    slaCategory: 'Technical',
    severityLevel: 'Severity 2',
    responseTargetMinutes: 60,
    resolutionTargetMinutes: 480,
    description: 'High / Medium Technical Issue — 8-hr target',
  },
  {
    slaCategory: 'Technical',
    severityLevel: 'Severity 3',
    responseTargetMinutes: 120,
    resolutionTargetMinutes: 1440,
    description: 'Low Technical Issue — 24-hr target',
  },
  {
    slaCategory: 'Network',
    severityLevel: 'Severity 1',
    responseTargetMinutes: 30,
    resolutionTargetMinutes: 120,
    description: 'Network / Internet Outage — 2-hr resolution benchmark',
  },
  {
    slaCategory: 'Application',
    severityLevel: 'Severity 2A',
    responseTargetMinutes: 45,
    resolutionTargetMinutes: 240,
    description: 'HIS / KKM Application (Clinical Module) — 4-hr target',
  },
  {
    slaCategory: 'Application',
    severityLevel: 'Severity 2B',
    responseTargetMinutes: 60,
    resolutionTargetMinutes: 480,
    description: 'HIS / KKM Application (Admin Module) — 8-hr target',
  },
  {
    slaCategory: 'Hardware Replacement',
    severityLevel: 'Severity 2',
    responseTargetMinutes: 60,
    resolutionTargetMinutes: 43200, // 30 days
    description: 'Hardware Repair / Loan Unit — 30-day replacement window',
  },
];

export function computeEffectiveSlaStatus(
  storedStatus: SlaStatus,
  deadlineIso: string | null,
  complaintStatus: ComplaintStatus
): SlaStatus {
  if (!deadlineIso) {
    return 'Pending Triage';
  }
  if (complaintStatus === 'Completed' || complaintStatus === 'Closed' || complaintStatus === 'Cancelled') {
    return storedStatus === 'Overdue' ? 'Overdue' : 'Met';
  }
  const now = Date.now();
  const deadline = new Date(deadlineIso).getTime();
  if (now > deadline) {
    return 'Overdue';
  }
  const remainingMinutes = (deadline - now) / 60000;
  if (remainingMinutes <= 60) {
    return 'At Risk';
  }
  return 'Within SLA';
}

export function formatDeadlineCountdown(
  deadlineIso: string | null,
  complaintStatus: ComplaintStatus
): string {
  if (!deadlineIso) {
    return 'Pending triage';
  }
  if (complaintStatus === 'Completed' || complaintStatus === 'Closed') {
    return 'Resolved';
  }
  if (complaintStatus === 'Cancelled') {
    return 'Cancelled';
  }
  const diffMs = new Date(deadlineIso).getTime() - Date.now();
  const absMins = Math.round(Math.abs(diffMs) / 60000);
  const hours = Math.floor(absMins / 60);
  const mins = absMins % 60;
  const days = Math.floor(hours / 24);

  if (diffMs < 0) {
    if (days > 0) return `Overdue by ${days}d ${hours % 24}h`;
    if (hours > 0) return `Overdue by ${hours}h ${mins}m`;
    return `Overdue by ${mins}m`;
  }
  if (days > 0) return `${days}d ${hours % 24}h remaining`;
  if (hours > 0) return `${hours}h ${mins}m remaining`;
  return `${mins}m remaining`;
}
