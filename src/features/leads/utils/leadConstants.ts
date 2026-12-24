import type { SMSBadgeVariant } from '@/components/ui';
import type {
  FollowUpOutcome,
  FollowUpType,
  LeadSource,
  LeadStatus,
  LostReasonCategory,
} from '../types';

export const LEAD_STATUS_ORDER: LeadStatus[] = [
  'new',
  'contacted',
  'qualified',
  'converted',
  'lost',
];

export const LEAD_STATUS_META: Record<
  LeadStatus,
  { id: LeadStatus; label: string; variant: SMSBadgeVariant; accentColor: string }
> = {
  new: { id: 'new', label: 'New', variant: 'primary', accentColor: '#7C3AED' },
  contacted: {
    id: 'contacted',
    label: 'Contacted',
    variant: 'info',
    accentColor: '#3B82F6',
  },
  qualified: {
    id: 'qualified',
    label: 'Qualified',
    variant: 'warning',
    accentColor: '#F59E0B',
  },
  converted: {
    id: 'converted',
    label: 'Converted',
    variant: 'success',
    accentColor: '#10B981',
  },
  lost: { id: 'lost', label: 'Lost', variant: 'danger', accentColor: '#EF4444' },
};

export const LEAD_SOURCE_OPTIONS: { value: LeadSource; label: string }[] = [
  { value: 'website', label: 'Website' },
  { value: 'social_media', label: 'Social Media' },
  { value: 'phone', label: 'Phone' },
  { value: 'walk_in', label: 'Walk-in' },
  { value: 'referral', label: 'Referral' },
  { value: 'other', label: 'Other' },
];

export const LEAD_SOURCE_LABEL: Record<string, string> = Object.fromEntries(
  LEAD_SOURCE_OPTIONS.map((o) => [o.value, o.label]),
);

export const FOLLOWUP_TYPE_OPTIONS: { value: FollowUpType; label: string }[] = [
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'in_person', label: 'In-Person' },
  { value: 'other', label: 'Other' },
];

export const FOLLOWUP_TYPE_LABEL: Record<string, string> = Object.fromEntries(
  FOLLOWUP_TYPE_OPTIONS.map((o) => [o.value, o.label]),
);

export const FOLLOWUP_OUTCOME_OPTIONS: {
  value: FollowUpOutcome;
  label: string;
  variant: SMSBadgeVariant;
}[] = [
  { value: 'no_answer', label: 'No Answer', variant: 'neutral' },
  { value: 'interested', label: 'Interested', variant: 'info' },
  { value: 'not_interested', label: 'Not Interested', variant: 'danger' },
  {
    value: 'callback_requested',
    label: 'Callback Requested',
    variant: 'warning',
  },
  { value: 'converted', label: 'Converted', variant: 'success' },
  { value: 'other', label: 'Other', variant: 'neutral' },
];

export const FOLLOWUP_OUTCOME_META: Record<
  string,
  { value: FollowUpOutcome; label: string; variant: SMSBadgeVariant }
> = Object.fromEntries(FOLLOWUP_OUTCOME_OPTIONS.map((o) => [o.value, o]));

export const LOST_REASON_OPTIONS: {
  value: LostReasonCategory;
  label: string;
}[] = [
  { value: 'price', label: 'Price' },
  { value: 'timing', label: 'Timing' },
  { value: 'chose_competitor', label: 'Chose Competitor' },
  { value: 'unresponsive', label: 'Unresponsive' },
  { value: 'other', label: 'Other' },
];

export const LOST_REASON_LABEL: Record<string, string> = Object.fromEntries(
  LOST_REASON_OPTIONS.map((o) => [o.value, o.label]),
);

export function getLeadStatusMeta(status?: string | null): {
  label: string;
  variant: SMSBadgeVariant;
  accentColor: string;
} {
  const key = (status ?? 'new') as LeadStatus;
  return (
    LEAD_STATUS_META[key] ?? {
      label: status || 'Unknown',
      variant: 'neutral',
      accentColor: '#6B7280',
    }
  );
}

export function getLeadSourceLabel(source?: string | null): string {
  if (!source) return 'Other';
  return LEAD_SOURCE_LABEL[source] ?? String(source).replace(/_/g, ' ');
}

export function getFollowUpTypeLabel(type?: string | null): string {
  if (!type) return 'Follow-up';
  return FOLLOWUP_TYPE_LABEL[type] ?? String(type).replace(/_/g, ' ');
}

export function getFollowUpOutcomeLabel(outcome?: string | null): string {
  if (!outcome) return 'Other';
  return FOLLOWUP_OUTCOME_META[outcome]?.label ?? String(outcome).replace(/_/g, ' ');
}

export function getLostReasonLabel(reason?: string | null): string {
  if (!reason) return 'Other';
  return LOST_REASON_LABEL[reason] ?? String(reason).replace(/_/g, ' ');
}

export function formatLeadDateTime(
  value?: string | null,
  timezone?: string,
): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || undefined,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}

export function getLeadInitials(name = ''): string {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'L';
  if (parts.length === 1) return (parts[0] ?? 'L').slice(0, 2).toUpperCase();
  const first = parts[0]?.[0] ?? 'L';
  const second = parts[1]?.[0] ?? '';
  return `${first}${second}`.toUpperCase();
}
