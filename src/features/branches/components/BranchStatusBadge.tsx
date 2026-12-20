import { SMSBadge, type SMSBadgeSize, type SMSBadgeVariant } from '@/components/ui';
import type { BranchStatusValue } from '../types';

const STATUS_CONFIG: Record<BranchStatusValue, { label: string; variant: SMSBadgeVariant }> = {
  active: { label: 'Active', variant: 'success' },
  draft: { label: 'Draft', variant: 'warning' },
  temporarily_closed: { label: 'Temporarily Closed', variant: 'warning' },
  permanently_closed: { label: 'Permanently Closed', variant: 'danger' },
};

export interface BranchStatusBadgeProps {
  status?: BranchStatusValue | null;
  size?: SMSBadgeSize;
}

export function BranchStatusBadge({
  status = 'draft',
  size = 'sm',
}: BranchStatusBadgeProps) {
  const cfg = (status && STATUS_CONFIG[status]) ?? STATUS_CONFIG.draft;
  return <SMSBadge label={cfg.label} variant={cfg.variant} size={size} showDot />;
}
