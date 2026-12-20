import { z } from 'zod';
import { validateCountryPostalCode } from '../utils/constants';

export const addressItemSchema = z.object({
  id: z.string().uuid().optional(),
  addressType: z.enum(['registered', 'billing']),
  addressLine1: z.string().trim().max(255),
  addressLine2: z.string().trim().max(255),
  landmark: z.string().trim().max(150),
  city: z.string().trim().max(100),
  state: z.string().trim().max(100),
  postalCode: z.string().trim().max(20),
  country: z.string().trim().max(100),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  sameAsRegistered: z.boolean(),
});

export const addressStepSchema = z
  .object({
    registered: addressItemSchema,
    billing: addressItemSchema,
  })
  .superRefine((val, ctx) => {
    const reg = val.registered;
    if (!reg.addressLine1.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['registered', 'addressLine1'],
        message: 'Street address line 1 is required',
      });
    }
    if (!reg.city.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['registered', 'city'],
        message: 'City is required',
      });
    }
    if (!reg.state.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['registered', 'state'],
        message: 'State / province is required',
      });
    }
    if (!reg.country.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['registered', 'country'],
        message: 'Country is required',
      });
    } else {
      const regPostalErr = validateCountryPostalCode(reg.country, reg.postalCode);
      if (regPostalErr) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['registered', 'postalCode'],
          message: regPostalErr,
        });
      }
    }

    if (!val.billing.sameAsRegistered) {
      const bill = val.billing;
      if (!bill.addressLine1.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['billing', 'addressLine1'],
          message: 'Billing street address is required when separate from registered address',
        });
      }
      if (!bill.city.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['billing', 'city'],
          message: 'Billing city is required',
        });
      }
      if (!bill.state.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['billing', 'state'],
          message: 'Billing state is required',
        });
      }
      if (!bill.country.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['billing', 'country'],
          message: 'Billing country is required',
        });
      } else {
        const billPostalErr = validateCountryPostalCode(bill.country, bill.postalCode);
        if (billPostalErr) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['billing', 'postalCode'],
            message: billPostalErr,
          });
        }
      }
    }
  });

export type AddressStepValues = z.infer<typeof addressStepSchema>;
