import { SMSBadge, type SMSBadgeSize, type SMSBadgeVariant } from '@/components/ui';
import type { BranchTypeValue } from '../types';

const TYPE_CONFIG: Record<BranchTypeValue, { label: string; variant: SMSBadgeVariant }> = {
  flagship: { label: 'Flagship', variant: 'primary' },
  standard: { label: 'Standard', variant: 'info' },
  kiosk: { label: 'Kiosk', variant: 'gold' },
};

export interface BranchTypeBadgeProps {
  type?: BranchTypeValue | null;
  size?: SMSBadgeSize;
}

export function BranchTypeBadge({
  type = 'standard',
  size = 'sm',
}: BranchTypeBadgeProps) {
  const cfg = (type && TYPE_CONFIG[type]) ?? TYPE_CONFIG.standard;
  return <SMSBadge label={cfg.label} variant={cfg.variant} size={size} />;
}
