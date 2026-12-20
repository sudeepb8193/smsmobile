import { z } from 'zod';
import type {
  BranchBusinessHourItem,
  BranchItem,
  BranchStatusValue,
  BranchTypeValue,
  CreateBranchPayload,
  UpdateBranchPayload,
} from '../types';

export const BRANCH_WEEKDAYS: readonly { dayOfWeek: number; label: string }[] = [
  { dayOfWeek: 1, label: 'Monday' },
  { dayOfWeek: 2, label: 'Tuesday' },
  { dayOfWeek: 3, label: 'Wednesday' },
  { dayOfWeek: 4, label: 'Thursday' },
  { dayOfWeek: 5, label: 'Friday' },
  { dayOfWeek: 6, label: 'Saturday' },
  { dayOfWeek: 0, label: 'Sunday' },
];

export interface BranchFormBusinessHour {
  dayOfWeek: number;
  label: string;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

export interface BranchFormValues {
  targetOrgId: string;
  name: string;
  code: string;
  branchType: BranchTypeValue;
  coverImageUrl: string;
  status: BranchStatusValue;
  launchedAt: string;
  copySettingsFromBranchId: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  mapsUrl: string;
  phoneCountryCode: string;
  phoneNumber: string;
  whatsappNumber: string;
  email: string;
  businessHours: BranchFormBusinessHour[];
}

export const branchBusinessHourSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  label: z.string(),
  isOpen: z.boolean(),
  openTime: z.string(),
  closeTime: z.string(),
});

export function createBranchFormSchema(options: {
  isSuperAdmin: boolean;
  isEditMode: boolean;
}) {
  return z
    .object({
      targetOrgId: z.string().trim(),
      name: z
        .string()
        .trim()
        .min(2, 'Branch name must be at least 2 characters')
        .max(150, 'Branch name cannot exceed 150 characters'),
      code: z
        .string()
        .trim()
        .min(2, 'Branch code must be at least 2 characters')
        .max(20, 'Branch code cannot exceed 20 characters')
        .regex(
          /^[A-Za-z0-9_-]+$/,
          'Only letters, numbers, hyphens and underscores allowed',
        ),
      branchType: z.enum(['flagship', 'standard', 'kiosk']),
      coverImageUrl: z.string().trim().max(500),
      status: z.enum(['draft', 'active', 'temporarily_closed', 'permanently_closed']),
      launchedAt: z.string().trim(),
      copySettingsFromBranchId: z.string().trim(),
      addressLine1: z.string().trim().max(150),
      addressLine2: z.string().trim().max(150),
      landmark: z.string().trim().max(100),
      city: z.string().trim().max(50),
      state: z.string().trim().max(50),
      postalCode: z.string().trim().max(10),
      countryCode: z.string().trim().max(2),
      mapsUrl: z.string().trim().max(500),
      phoneCountryCode: z.string().trim().max(5),
      phoneNumber: z.string().trim().max(15),
      whatsappNumber: z.string().trim().max(15),
      email: z
        .string()
        .trim()
        .max(100)
        .refine(
          (v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
          'Please enter a valid email address',
        ),
      businessHours: z.array(branchBusinessHourSchema),
    })
    .superRefine((val, ctx) => {
      if (options.isSuperAdmin && !options.isEditMode && !val.targetOrgId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['targetOrgId'],
          message: 'Please select a target organization',
        });
      }
      if (
        val.launchedAt &&
        !/^\d{4}-\d{2}-\d{2}$/.test(val.launchedAt.trim())
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['launchedAt'],
          message: 'Launch date must be in YYYY-MM-DD format',
        });
      }
      for (let i = 0; i < val.businessHours.length; i += 1) {
        const day = val.businessHours[i];
        if (day && day.isOpen && day.openTime >= day.closeTime) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['businessHours', i, 'closeTime'],
            message: `${day.label}: closing time must be after opening time`,
          });
        }
      }
    });
}

export function buildDefaultBranchHours(
  existing?: readonly BranchBusinessHourItem[],
): BranchFormBusinessHour[] {
  const map = new Map((existing ?? []).map((item) => [item.dayOfWeek, item]));
  return BRANCH_WEEKDAYS.map((weekday) => {
    const found = map.get(weekday.dayOfWeek);
    return {
      dayOfWeek: weekday.dayOfWeek,
      label: weekday.label,
      isOpen: found ? Boolean(found.isOpen) : weekday.dayOfWeek !== 0,
      openTime: found?.openTime || '09:00',
      closeTime: found?.closeTime || '19:00',
    };
  });
}

export function buildBranchFormDefaults(
  branch?: Partial<BranchItem> | null,
  fallbackOrgId = '',
): BranchFormValues {
  const addr = branch?.branchAddress;
  const contact = branch?.branchContact;

  return {
    targetOrgId: branch?.organizationId ?? fallbackOrgId,
    name: branch?.name ?? '',
    code: branch?.code ?? '',
    branchType: branch?.branchType ?? 'standard',
    coverImageUrl: branch?.coverImageUrl ?? '',
    status: branch?.status ?? 'draft',
    launchedAt: branch?.launchedAt ? String(branch.launchedAt).slice(0, 10) : '',
    copySettingsFromBranchId: '',
    addressLine1: addr?.addressLine1 ?? '',
    addressLine2: addr?.addressLine2 ?? '',
    landmark: addr?.landmark ?? '',
    city: addr?.city ?? '',
    state: addr?.state ?? '',
    postalCode: addr?.postalCode ?? '',
    countryCode: addr?.countryCode ?? 'IN',
    mapsUrl: addr?.mapsUrl ?? '',
    phoneCountryCode: contact?.phoneCountryCode ?? '+91',
    phoneNumber: contact?.phoneNumber ?? '',
    whatsappNumber: contact?.whatsappNumber ?? '',
    email: contact?.email ?? '',
    businessHours: buildDefaultBranchHours(branch?.businessHours),
  };
}

export function mapBranchFormToPayload(
  values: BranchFormValues,
  options: {
    targetStatus?: BranchStatusValue;
    isEditMode: boolean;
    isSuperAdmin: boolean;
  },
): CreateBranchPayload | UpdateBranchPayload {
  const resolvedStatus =
    options.targetStatus ?? (options.isEditMode ? values.status : 'active');

  const hasAddress = Boolean(values.addressLine1.trim());
  const hasContact = Boolean(
    values.phoneNumber.trim() || values.email.trim() || values.whatsappNumber.trim(),
  );

  return {
    name: values.name.trim(),
    code: values.code.trim().toUpperCase(),
    branchType: values.branchType,
    coverImageUrl: values.coverImageUrl.trim() || null,
    status: resolvedStatus,
    launchedAt: values.launchedAt.trim() ? values.launchedAt.trim() : null,
    ...(!options.isEditMode && options.isSuperAdmin && values.targetOrgId.trim()
      ? { organizationId: values.targetOrgId.trim() }
      : {}),
    ...(!options.isEditMode && values.copySettingsFromBranchId.trim()
      ? { copySettingsFromBranchId: values.copySettingsFromBranchId.trim() }
      : {}),
    ...(hasAddress
      ? {
          address: {
            addressLine1: values.addressLine1.trim(),
            addressLine2: values.addressLine2.trim() || undefined,
            landmark: values.landmark.trim() || undefined,
            city: values.city.trim(),
            state: values.state.trim(),
            postalCode: values.postalCode.trim(),
            countryCode: values.countryCode.trim().toUpperCase() || 'IN',
            mapsUrl: values.mapsUrl.trim() || undefined,
          },
        }
      : {}),
    ...(hasContact
      ? {
          contact: {
            phoneCountryCode: values.phoneCountryCode.trim() || '+91',
            phoneNumber: values.phoneNumber.trim() || undefined,
            whatsappNumber: values.whatsappNumber.trim() || undefined,
            email: values.email.trim() || undefined,
          },
        }
      : {}),
    businessHours: values.businessHours.map((h) => ({
      dayOfWeek: h.dayOfWeek,
      isOpen: h.isOpen,
      openTime: h.openTime,
      closeTime: h.closeTime,
    })),
  };
}
