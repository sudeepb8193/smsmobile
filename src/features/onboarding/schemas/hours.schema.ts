import { z } from 'zod';

const TIME_HH_MM_REGEX = /^\d{2}:\d{2}$/;

function parseMinuteOfDay(time: string): number {
  if (!TIME_HH_MM_REGEX.test(time)) return Number.NaN;
  const parts = time.split(':').map(Number);
  const h = parts[0] ?? Number.NaN;
  const m = parts[1] ?? Number.NaN;
  if (h < 0 || h > 23 || m < 0 || m > 59) return Number.NaN;
  return h * 60 + m;
}

export const businessHourDaySchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    isOpen: z.boolean(),
    openTime: z.string(),
    closeTime: z.string(),
    breakStartTime: z.string(),
    breakEndTime: z.string(),
    spansMidnight: z.boolean(),
  })
  .superRefine((day, ctx) => {
    if (!day.isOpen) return;

    const openMin = parseMinuteOfDay(day.openTime);
    let closeMin = parseMinuteOfDay(day.closeTime);

    if (!Number.isFinite(openMin)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['openTime'],
        message: 'Select a valid opening time',
      });
      return;
    }
    if (!Number.isFinite(closeMin)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['closeTime'],
        message: 'Select a valid closing time',
      });
      return;
    }

    if (day.spansMidnight && closeMin <= openMin) {
      closeMin += 24 * 60;
    }

    if (closeMin <= openMin) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['closeTime'],
        message: 'Closing time must be after opening time (or enable overnight)',
      });
      return;
    }

    const hasBreak = Boolean(day.breakStartTime.trim() || day.breakEndTime.trim());
    if (hasBreak) {
      if (!day.breakStartTime.trim() || !day.breakEndTime.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['breakEndTime'],
          message: 'Select both break start and end times',
        });
        return;
      }
      let breakStart = parseMinuteOfDay(day.breakStartTime);
      let breakEnd = parseMinuteOfDay(day.breakEndTime);
      if (day.spansMidnight && breakStart < openMin) breakStart += 24 * 60;
      if (day.spansMidnight && breakEnd < openMin) breakEnd += 24 * 60;

      if (
        !Number.isFinite(breakStart) ||
        !Number.isFinite(breakEnd) ||
        breakStart < openMin ||
        breakEnd > closeMin ||
        breakEnd <= breakStart
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['breakEndTime'],
          message: 'Break window must fall strictly inside opening and closing times',
        });
      }
    }
  });

export const businessHoursStepSchema = z.object({
  businessHours: z
    .array(businessHourDaySchema)
    .length(7, 'All 7 weekdays must be configured')
    .refine(
      (days) => new Set(days.map((d) => d.dayOfWeek)).size === 7,
      'Each weekday can only appear once',
    ),
});

export type BusinessHoursStepValues = z.infer<typeof businessHoursStepSchema>;
