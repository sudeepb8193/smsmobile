import { z } from 'zod';

/**
 * Mirrors backend/src/auth/dto/register.dto.ts plus client-only confirmation & terms consent.
 * confirmPassword and agreeToTerms MUST be stripped before calling POST /sms/auth/register.
 */
export const registerSchema = z
  .object({
    organizationId: z
      .string()
      .uuid('Please select a valid salon organization')
      .optional()
      .or(z.literal('')),
    fullName: z
      .string()
      .trim()
      .min(2, 'Full Name must be between 2 and 120 characters')
      .max(120, 'Full Name must be between 2 and 120 characters'),
    email: z
      .string()
      .trim()
      .min(1, 'Email address is required')
      .email('Please provide a valid email address'),
    phoneCountryCode: z.string().trim().min(1).max(5).optional(),
    phoneNumber: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => {
          if (!val) return true;
          const clean = val.replace(/[\s\-()]/g, '');
          return /^\+?[0-9]{7,15}$/.test(clean);
        },
        { message: 'Please enter a valid phone number' },
      ),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long')
      .regex(/^(?=.*[A-Za-z])(?=.*\d)/, 'Password must contain at least one letter and one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    agreeToTerms: z.boolean().refine((v) => v === true, {
      message: 'You must agree to the Terms & Conditions and Privacy Policy',
    }),
    marketingOptIn: z.boolean(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
