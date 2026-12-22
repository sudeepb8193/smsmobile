import { z } from 'zod';

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function generateCategorySlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const serviceCategoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Category name is required')
    .max(80, 'Category name cannot exceed 80 characters'),
  slug: z
    .string()
    .trim()
    .min(1, 'URL-safe slug is required')
    .max(90, 'Slug cannot exceed 90 characters')
    .regex(
      SLUG_PATTERN,
      'Slug must be URL-safe (lowercase letters, numbers, and single hyphens)',
    ),
  description: z
    .string()
    .max(255, 'Description cannot exceed 255 characters')
    .optional()
    .default(''),
  iconKey: z.string().max(50).default('scissors'),
  parentCategoryId: z.string().optional().default(''),
  status: z.enum(['active', 'inactive']).default('active'),
});

export type ServiceCategoryFormValues = z.infer<typeof serviceCategoryFormSchema>;
