import { z } from 'zod';

const BASE_FIELDS = {
  name: z
    .string()
    .trim()
    .min(2, 'Organisation name is required (min 2 characters)')
    .max(150, 'Organisation name must be 150 characters or fewer'),
  code: z
    .string()
    .trim()
    .min(2, 'Organisation code is required')
    .max(30, 'Organisation code must be 30 characters or fewer')
    .regex(/^[A-Za-z0-9_-]+$/, 'Code may contain letters, numbers, dashes, and underscores only'),
  businessType: z.enum([
    'salon',
    'spa',
    'unisex_salon',
    'barbershop',
    'wellness_center',
    'other',
  ]),
  operatingMode: z.enum(['INDIVIDUAL_WEBSITE', 'CENTRAL_MARKETPLACE']),
  logoUrl: z.string().trim().max(500),
  description: z.string().trim().max(500),
  email: z
    .string()
    .trim()
    .min(1, 'Organisation email is required')
    .email('Please provide a valid organisation email'),
  phone: z.string().trim().min(5, 'Organisation phone number is required').max(30),
  website: z.string().trim().max(255),
  addressLine1: z.string().trim().max(255),
  city: z.string().trim().max(100),
  state: z.string().trim().max(100),
  country: z.string().trim().max(100),
  pincode: z.string().trim().max(20),
  gstNumber: z.string().trim().max(40),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Currency must be a 3-letter ISO code (e.g. INR, USD)'),
  timeZone: z.string().trim().min(1, 'Timezone is required').max(100),
  subscriptionPlan: z.string().trim().min(1, 'Subscription plan is required'),
  subscriptionStartDate: z.string().trim(),
  subscriptionEndDate: z.string().trim(),
  maxBranches: z.string().trim().refine((v) => Number(v) >= 1, 'Minimum 1 branch allowed'),
  maxUsers: z.string().trim().refine((v) => Number(v) >= 1, 'Minimum 1 user allowed'),
  status: z.enum(['active', 'inactive', 'suspended']),
};

export const createOrganisationSchema = z.object({
  ...BASE_FIELDS,
  ownerName: z.string().trim().min(2, 'Owner full name is required').max(100),
  ownerEmail: z
    .string()
    .trim()
    .min(1, 'Owner email is required')
    .email('Please provide a valid owner email address'),
  ownerPhone: z.string().trim().max(20),
  ownerPassword: z
    .string()
    .trim()
    .refine((v) => !v || v.length >= 8, 'Password must be at least 8 characters if provided'),
});

export const editOrganisationSchema = z.object({
  ...BASE_FIELDS,
  ownerName: z.string().trim(),
  ownerEmail: z.string().trim(),
  ownerPhone: z.string().trim(),
  ownerPassword: z.string().trim(),
});

export type OrganisationFormValues = z.infer<typeof createOrganisationSchema>;
