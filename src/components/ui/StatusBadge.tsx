import React from 'react';
import { ComplaintStatus, ContractCoverageStatus, SlaStatus } from '@/types/irams';

const COMPLAINT_STATUS_STYLES: Record<ComplaintStatus, { badge: string; dot: string }> = {
  Open: {
    badge: 'bg-[#EF4444]/10 text-[#B91C1C] border-[#EF4444]/30',
    dot: 'bg-[#EF4444]',
  },
  'Assigned to Contractor': {
    badge: 'bg-[#3B82F6]/10 text-[#1D4ED8] border-[#3B82F6]/30',
    dot: 'bg-[#3B82F6]',
  },
  'In Progress': {
    badge: 'bg-[#3B82F6]/10 text-[#1D4ED8] border-[#3B82F6]/30',
    dot: 'bg-[#3B82F6]',
  },
  'In Monitoring': {
    badge: 'bg-[#A855F7]/10 text-[#7E22CE] border-[#A855F7]/30',
    dot: 'bg-[#A855F7]',
  },
  Completed: {
    badge: 'bg-[#22C55E]/10 text-[#15803D] border-[#22C55E]/30',
    dot: 'bg-[#22C55E]',
  },
  Closed: {
    badge: 'bg-[#6B7280]/10 text-[#374151] border-[#6B7280]/30',
    dot: 'bg-[#6B7280]',
  },
  Cancelled: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200/80',
    dot: 'bg-rose-500',
  },
};

export function getComplaintStatusDotClass(status: string): string {
  if (status in COMPLAINT_STATUS_STYLES) {
    return COMPLAINT_STATUS_STYLES[status as ComplaintStatus].dot;
  }
  return 'bg-[#6B7280]';
}

export function ComplaintStatusBadge({ status }: { status: ComplaintStatus }) {
  const style = COMPLAINT_STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${style.badge}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} />
      {status === 'In Monitoring' ? 'In Monitoring (KIV - 30 Days)' : status}
    </span>
  );
}

const SLA_STYLES: Record<SlaStatus, string> = {
  'Within SLA': 'text-teal-700 bg-teal-50/70 border-teal-200/80',
  'At Risk': 'text-amber-800 bg-amber-50 border-amber-300/80 font-medium',
  Overdue: 'text-red-700 bg-red-50 border-red-200 font-semibold',
  Met: 'text-emerald-700 bg-emerald-50/70 border-emerald-200/80',
  'Pending Triage': 'text-slate-600 bg-slate-100 border-slate-200',
};

export function SlaStatusBadge({ status }: { status: SlaStatus }) {
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] border tabular-nums ${SLA_STYLES[status]}`}
    >
      {status === 'Overdue' ? 'Overdue SLA' : status}
    </span>
  );
}

const CONTRACT_STYLES: Record<ContractCoverageStatus, string> = {
  'Under Contract': 'bg-teal-50 text-teal-800 border-teal-200',
  'KKM Asset': 'bg-sky-50 text-sky-800 border-sky-200',
  'Out of Contract': 'bg-amber-50 text-amber-800 border-amber-200',
};

export function ContractBadge({ status }: { status: ContractCoverageStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${CONTRACT_STYLES[status]}`}
    >
      {status}
    </span>
  );
}
