import type { ComponentType } from 'react';
import {
  Armchair,
  Bath,
  BedDouble,
  Boxes,
  Cpu,
  DoorOpen,
  LampDesk,
  Palette,
  Scissors,
  Sofa,
  Sparkles,
  Sun,
  Waves,
  Zap,
} from 'lucide-react-native';
import type { SMSBadgeVariant } from '@/components/ui';
import type {
  BlockReasonCategory,
  MaintenanceStatus,
  MaintenanceType,
  ResourceCategory,
  ResourceStatus,
} from '../types';

export const RESOURCE_CATEGORY_OPTIONS: readonly {
  value: ResourceCategory;
  label: string;
}[] = [
  { value: 'room', label: 'Room' },
  { value: 'chair', label: 'Chair' },
  { value: 'bed', label: 'Bed' },
  { value: 'makeup_station', label: 'Makeup Station' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'other', label: 'Other' },
];

export const RESOURCE_CATEGORY_LABELS: Record<ResourceCategory, string> = {
  room: 'Room',
  chair: 'Chair',
  bed: 'Bed',
  makeup_station: 'Makeup Station',
  equipment: 'Equipment',
  other: 'Other',
};

export const RESOURCE_STATUS_OPTIONS: readonly {
  value: ResourceStatus;
  label: string;
}[] = [
  { value: 'active', label: 'Active' },
  { value: 'under_maintenance', label: 'Under Maintenance' },
  { value: 'retired', label: 'Retired' },
];

export const RESOURCE_STATUS_META: Record<
  ResourceStatus,
  { label: string; variant: SMSBadgeVariant }
> = {
  active: { label: 'Active', variant: 'success' },
  under_maintenance: { label: 'Under Maintenance', variant: 'warning' },
  retired: { label: 'Retired', variant: 'danger' },
};

export const BLOCK_REASON_OPTIONS: readonly {
  value: BlockReasonCategory;
  label: string;
}[] = [
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'private_booking', label: 'Private Booking' },
  { value: 'cleaning', label: 'Cleaning' },
  { value: 'other', label: 'Other' },
];

export const BLOCK_REASON_META: Record<
  BlockReasonCategory,
  { label: string; variant: SMSBadgeVariant }
> = {
  maintenance: { label: 'Maintenance', variant: 'warning' },
  private_booking: { label: 'Private Booking', variant: 'primary' },
  cleaning: { label: 'Cleaning', variant: 'info' },
  other: { label: 'Other', variant: 'neutral' },
};

export const MAINTENANCE_TYPE_OPTIONS: readonly {
  value: MaintenanceType;
  label: string;
}[] = [
  { value: 'scheduled', label: 'Scheduled Servicing' },
  { value: 'breakdown', label: 'Breakdown / Failure' },
  { value: 'inspection', label: 'Routine Inspection' },
];

export const MAINTENANCE_TYPE_META: Record<
  MaintenanceType,
  { label: string; variant: SMSBadgeVariant }
> = {
  scheduled: { label: 'Scheduled', variant: 'info' },
  breakdown: { label: 'Breakdown', variant: 'danger' },
  inspection: { label: 'Inspection', variant: 'primary' },
};

export const MAINTENANCE_STATUS_OPTIONS: readonly {
  value: MaintenanceStatus;
  label: string;
}[] = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

export const MAINTENANCE_STATUS_META: Record<
  MaintenanceStatus,
  { label: string; variant: SMSBadgeVariant }
> = {
  open: { label: 'Open', variant: 'warning' },
  in_progress: { label: 'In Progress', variant: 'primary' },
  completed: { label: 'Completed', variant: 'success' },
};

export interface ResourceIconCatalogItem {
  key: string;
  label: string;
  icon: ComponentType<{ size?: number; color?: string }>;
  category: string;
  keywords: readonly string[];
}

export const RESOURCE_ICON_CATALOG: readonly ResourceIconCatalogItem[] = [
  { key: 'armchair', label: 'Styling Chair', icon: Armchair, category: 'Chair', keywords: ['chair', 'styling', 'seat', 'station', 'barber'] },
  { key: 'door-open', label: 'Treatment Room', icon: DoorOpen, category: 'Room', keywords: ['room', 'cabin', 'suite', 'private', 'door'] },
  { key: 'bed', label: 'Spa Bed', icon: BedDouble, category: 'Bed', keywords: ['bed', 'spa', 'massage', 'facial', 'table'] },
  { key: 'palette', label: 'Makeup Station', icon: Palette, category: 'Makeup', keywords: ['makeup', 'vanity', 'artistry', 'mirror', 'station'] },
  { key: 'cpu', label: 'Laser / Device', icon: Cpu, category: 'Equipment', keywords: ['laser', 'machine', 'equipment', 'device', 'tech'] },
  { key: 'zap', label: 'Electro / Laser', icon: Zap, category: 'Equipment', keywords: ['laser', 'ipl', 'device', 'therapy', 'power'] },
  { key: 'bath', label: 'Wash / Hydro Basin', icon: Bath, category: 'Equipment', keywords: ['wash', 'shampoo', 'basin', 'hydro', 'bath'] },
  { key: 'waves', label: 'Steam / Sauna', icon: Waves, category: 'Room', keywords: ['steam', 'sauna', 'jacuzzi', 'hydrotherapy'] },
  { key: 'sofa', label: 'Lounge / Pedicure', icon: Sofa, category: 'Chair', keywords: ['pedicure', 'bench', 'lounge', 'sofa', 'seating'] },
  { key: 'lamp-desk', label: 'Nail / Lamp Desk', icon: LampDesk, category: 'Makeup', keywords: ['nail', 'manicure', 'desk', 'lamp', 'table'] },
  { key: 'sun', label: 'Tanning / UV Pod', icon: Sun, category: 'Equipment', keywords: ['tan', 'uv', 'light', 'pod', 'led'] },
  { key: 'sparkles', label: 'VIP Suite', icon: Sparkles, category: 'Room', keywords: ['vip', 'bridal', 'suite', 'luxury', 'room'] },
  { key: 'scissors', label: 'Barber / Hair Bay', icon: Scissors, category: 'Chair', keywords: ['hair', 'cut', 'barber', 'bay'] },
  { key: 'boxes', label: 'General Resource', icon: Boxes, category: 'Other', keywords: ['other', 'general', 'asset', 'unit'] },
];

export function ResourceIcon({
  iconKey,
  category = 'other',
  size = 18,
  color,
}: {
  iconKey?: string | null;
  category?: ResourceCategory | string;
  size?: number;
  color: string;
}) {
  const match = RESOURCE_ICON_CATALOG.find((item) => item.key === iconKey);
  if (match) {
    const IconComp = match.icon;
    return <IconComp size={size} color={color} />;
  }
  const fallbackMap: Record<
    string,
    ComponentType<{ size?: number; color?: string }>
  > = {
    chair: Armchair,
    room: DoorOpen,
    bed: BedDouble,
    makeup_station: Palette,
    equipment: Cpu,
    other: Boxes,
  };
  const Fallback = fallbackMap[category] || Boxes;
  return <Fallback size={size} color={color} />;
}

export function formatTime12(timeStr?: string | null): string {
  if (!timeStr) return '';
  const [hStr, mStr] = String(timeStr).split(':');
  let h = parseInt(hStr ?? '0', 10);
  const m = parseInt(mStr || '0', 10);
  if (Number.isNaN(h)) return String(timeStr);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  h = h || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function formatDateNice(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr));
  const d = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function timeToMinutes(timeStr?: string | null): number {
  if (!timeStr) return 0;
  const [h = 0, m = 0] = String(timeStr)
    .split(':')
    .map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

export function minutesToTime24(minutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.floor(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseTime24(timeStr?: string | null): {
  hours: number;
  minutes: number;
} | null {
  if (!timeStr) return null;
  const [hStr, mStr] = String(timeStr).split(':');
  const hours = Number(hStr);
  const minutes = Number(mStr);
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return { hours, minutes };
}

export function formatTime24Value(t: { hours: number; minutes: number }): string {
  return `${String(t.hours).padStart(2, '0')}:${String(t.minutes).padStart(2, '0')}`;
}

export function toIsoDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseIsoDate(raw?: string | null): Date | null {
  if (!raw) return null;
  const parts = String(raw).split('T')[0]?.split('-');
  if (!parts || parts.length !== 3) return null;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function sanitizeIntegerInput(value: string): string {
  return String(value ?? '').replace(/[^0-9]/g, '');
}

export function sanitizeDecimalInput(value: string): string {
  const cleaned = String(value ?? '').replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length === 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}
