import { SMSBadge } from '@/components/ui/SMSBadge';
import type {
  AppointmentServiceStatus,
  AppointmentStatus,
  BookingSource,
  NoShowRiskInfo,
} from '../types';
import {
  APPOINTMENT_STATUS_META,
  BOOKING_SOURCE_META,
  LINE_ITEM_STATUS_META,
} from '../utils/appointmentConstants';

export function AppointmentStatusBadge({
  status,
  size = 'md',
}: {
  status: AppointmentStatus | string;
  size?: 'sm' | 'md';
}) {
  const meta =
    APPOINTMENT_STATUS_META[status as AppointmentStatus] ?? {
      label: status || 'Unknown',
      variant: 'neutral' as const,
    };
  return <SMSBadge label={meta.label} variant={meta.variant} size={size} showDot />;
}

export function BookingSourceBadge({
  source,
  size = 'sm',
}: {
  source: BookingSource | string;
  size?: 'sm' | 'md';
}) {
  const meta =
    BOOKING_SOURCE_META[source as BookingSource] ?? {
      label: source || 'Unknown',
      variant: 'neutral' as const,
    };
  return <SMSBadge label={meta.label} variant={meta.variant} size={size} />;
}

export function ServiceLineStatusBadge({
  status,
  size = 'sm',
}: {
  status: AppointmentServiceStatus | string;
  size?: 'sm' | 'md';
}) {
  const meta =
    LINE_ITEM_STATUS_META[status as AppointmentServiceStatus] ?? {
      label: status || 'Scheduled',
      variant: 'neutral' as const,
    };
  return <SMSBadge label={meta.label} variant={meta.variant} size={size} />;
}

export function NoShowRiskBadge({
  risk,
  size = 'sm',
}: {
  risk?: NoShowRiskInfo | null;
  size?: 'sm' | 'md';
}) {
  if (!risk?.hasNoShowRisk) return null;
  return (
    <SMSBadge
      label={`No-Show Risk (${risk.recentNoShowCount})`}
      variant="danger"
      size={size}
    />
  );
}
