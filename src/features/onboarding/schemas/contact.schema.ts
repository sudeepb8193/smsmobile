import { z } from 'zod';
import { toE164Phone } from '../utils/payloadMapper';

const E164_REGEX = /^\+[1-9]\d{6,14}$/;

export const contactItemSchema = z
  .object({
    id: z.string().uuid().optional(),
    contactType: z.enum(['primary', 'support', 'billing', 'emergency']),
    contactName: z.string().trim().max(150, 'Contact name must be 150 characters or fewer'),
    phoneCountryCode: z.string().trim().max(10),
    phoneNumber: z.string().trim().max(20),
    email: z.string().trim().max(255),
    emailVerified: z.boolean().optional(),
    isDefaultPublic: z.boolean(),
    sameAsPrimary: z.boolean(),
  })
  .superRefine((item, ctx) => {
    if (item.contactType === 'primary') {
      if (!item.contactName.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['contactName'],
          message: 'Primary contact person name is required',
        });
      }
      if (!item.phoneNumber.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['phoneNumber'],
          message: 'Primary business phone number is required',
        });
      } else {
        const e164 = toE164Phone(item.phoneCountryCode, item.phoneNumber);
        if (!e164 || !E164_REGEX.test(e164)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['phoneNumber'],
            message: 'Enter a valid phone number with country code (e.g. 9876543210)',
          });
        }
      }
      if (!item.email.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['email'],
          message: 'Primary business email is required',
        });
      } else if (!z.string().email().safeParse(item.email.trim()).success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['email'],
          message: 'Enter a valid email address',
        });
      }
      return;
    }

    if (!item.sameAsPrimary) {
      if (item.phoneNumber.trim()) {
        const e164 = toE164Phone(item.phoneCountryCode, item.phoneNumber);
        if (!e164 || !E164_REGEX.test(e164)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['phoneNumber'],
            message: 'Enter a valid phone number with country code',
          });
        }
      }
      if (item.email.trim() && !z.string().email().safeParse(item.email.trim()).success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['email'],
          message: 'Enter a valid email address',
        });
      }
    }
  });

export const contactStepSchema = z.object({
  contacts: z
    .array(contactItemSchema)
    .min(1, 'At least one primary contact is required')
    .refine(
      (list) => list.some((c) => c.contactType === 'primary'),
      'A primary business contact is required',
    ),
});

export type ContactStepValues = z.infer<typeof contactStepSchema>;
