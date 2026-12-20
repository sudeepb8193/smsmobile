import { z } from 'zod';

const HTML_TAG_REGEX = /<\/?[a-z][\s\S]*>/i;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const businessSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Business name must contain at least 2 characters')
    .max(150, 'Business name must be 150 characters or fewer')
    .refine((v) => !HTML_TAG_REGEX.test(v), 'Business name cannot contain HTML tags'),
  legalName: z
    .string()
    .trim()
    .max(150, 'Legal business name must be 150 characters or fewer'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Customer portal URL slug is required')
    .max(160, 'Portal URL slug must be 160 characters or fewer')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Portal URL must contain lowercase letters, numbers, and hyphens only',
    ),
  businessType: z.enum([
    'salon',
    'spa',
    'unisex_salon',
    'barbershop',
    'wellness_center',
    'other',
  ]),
  logoUrl: z.string().trim().max(500),
  brandPrimaryColor: z
    .string()
    .trim()
    .refine((v) => !v || HEX_COLOR_REGEX.test(v), 'Enter a valid 6-digit hex color (e.g. #7E22CE)'),
  brandSecondaryColor: z
    .string()
    .trim()
    .refine((v) => !v || HEX_COLOR_REGEX.test(v), 'Enter a valid 6-digit hex color (e.g. #D4AF37)'),
});

export type BusinessStepValues = z.infer<typeof businessSchema>;
