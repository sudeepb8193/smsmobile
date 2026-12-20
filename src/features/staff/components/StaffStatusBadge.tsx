import { SMSBadge } from '@/components/ui';
import type { EmploymentStatus } from '../types';

const STATUS_CONFIG: Record<
  EmploymentStatus,
  { label: string; variant: 'success' | 'warning' | 'danger' | 'neutral' }
> = {
  active: { label: 'Active', variant: 'success' },
  on_leave: { label: 'On Leave', variant: 'warning' },
  suspended: { label: 'Suspended', variant: 'danger' },
  terminated: { label: 'Terminated', variant: 'neutral' },
};

export interface StaffStatusBadgeProps {
  status?: EmploymentStatus | string | null;
  testID?: string;
}

export function StaffStatusBadge({ status, testID }: StaffStatusBadgeProps) {
  const key = (status ?? 'active') as EmploymentStatus;
  const config = STATUS_CONFIG[key] ?? {
    label: String(status ?? 'Active').replace(/_/g, ' '),
    variant: 'neutral' as const,
  };

  return (
    <SMSBadge
      testID={testID}
      label={config.label}
      variant={config.variant}
      size="sm"
      showDot
    />
  );
}
