import { z } from 'zod';
import { isValidIanaTimezone } from '../utils/constants';

export const regionalSchema = z.object({
  currencyCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Select a valid 3-letter ISO 4217 currency code'),
  currencySymbolPosition: z.enum(['prefix', 'suffix']),
  currencyDecimalPlaces: z.union([z.literal(0), z.literal(2)]),
  timezone: z
    .string()
    .trim()
    .min(1, 'Timezone is required')
    .max(100, 'Timezone identifier is too long')
    .refine(isValidIanaTimezone, 'Select a valid IANA timezone identifier'),
  dateFormat: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']),
  timeFormat: z.enum(['h12', 'h24']),
  firstDayOfWeek: z.union([z.literal(0), z.literal(1)]),
  languageCode: z
    .string()
    .trim()
    .min(2, 'Language is required')
    .max(10, 'Language code must be at most 10 characters'),
  fiscalYearStartMonth: z.number().int().min(1).max(12),
});

export type RegionalStepValues = z.infer<typeof regionalSchema>;
