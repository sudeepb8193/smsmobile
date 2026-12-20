import {
  addressStepSchema,
  assertValidOrganisationId,
  buildUpdateOrganisationSetupPayload,
  businessHoursStepSchema,
  businessSchema,
  canPersistFullSetupToServer,
  contactStepSchema,
  createDefaultOnboardingDraft,
  getSupportedCurrencies,
  getSupportedTimezones,
  regionalSchema,
} from '@/features/onboarding';

describe('Module 01 Onboarding Schemas, Regional Helpers & Payload Mapper', () => {
  it('validates business identity fields and rejects HTML tags or invalid slugs', () => {
    const invalid = businessSchema.safeParse({
      name: '<script>alert(1)</script>',
      legalName: '',
      slug: 'Invalid Slug!',
      businessType: 'salon',
    });
    expect(invalid.success).toBe(false);

    const valid = businessSchema.safeParse({
      name: 'Atelier Luxury Salon',
      legalName: 'Atelier Pvt Ltd',
      slug: 'atelier-luxury-salon',
      businessType: 'unisex_salon',
      logoUrl: '',
      brandPrimaryColor: '#7E22CE',
      brandSecondaryColor: '#D4AF37',
    });
    expect(valid.success).toBe(true);
  });

  it('enforces E.164 phone and valid email on primary contact', () => {
    const missing = contactStepSchema.safeParse({
      contacts: [
        {
          contactType: 'primary',
          contactName: '',
          phoneCountryCode: '+91',
          phoneNumber: '123',
          email: 'bad-email',
          isDefaultPublic: true,
          sameAsPrimary: false,
        },
      ],
    });
    expect(missing.success).toBe(false);

    const valid = contactStepSchema.safeParse({
      contacts: [
        {
          contactType: 'primary',
          contactName: 'Riya Kapoor',
          phoneCountryCode: '+91',
          phoneNumber: '9876543210',
          email: 'riya@atelier.in',
          isDefaultPublic: true,
          sameAsPrimary: false,
        },
      ],
    });
    expect(valid.success).toBe(true);
  });

  it('enforces country-aware postal code formats for India and United States', () => {
    const draft = createDefaultOnboardingDraft('11111111-1111-4111-8111-111111111111');
    const badIndia = addressStepSchema.safeParse({
      registered: {
        ...draft.addresses[0]!,
        addressLine1: '12 MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        country: 'India',
        postalCode: '5600',
      },
      billing: draft.addresses[1]!,
    });
    expect(badIndia.success).toBe(false);

    const goodIndia = addressStepSchema.safeParse({
      registered: {
        ...draft.addresses[0]!,
        addressLine1: '12 MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        country: 'India',
        postalCode: '560001',
      },
      billing: draft.addresses[1]!,
    });
    expect(goodIndia.success).toBe(true);

    const badUs = addressStepSchema.safeParse({
      registered: {
        ...draft.addresses[0]!,
        addressLine1: '100 Main St',
        city: 'Austin',
        state: 'Texas',
        country: 'United States',
        postalCode: 'ABCDE',
      },
      billing: draft.addresses[1]!,
    });
    expect(badUs.success).toBe(false);
  });

  it('provides supported currencies and timezones and validates regional settings', () => {
    const currencies = getSupportedCurrencies();
    const timezones = getSupportedTimezones();
    expect(currencies.some((c) => c.code === 'INR')).toBe(true);
    expect(currencies.some((c) => c.code === 'USD')).toBe(true);
    expect(timezones.some((t) => t.value === 'Asia/Kolkata')).toBe(true);

    const invalidTz = regionalSchema.safeParse({
      currencyCode: 'INR',
      currencySymbolPosition: 'prefix',
      currencyDecimalPlaces: 2,
      timezone: 'Invalid/Timezone_Place',
      dateFormat: 'DD/MM/YYYY',
      timeFormat: 'h12',
      firstDayOfWeek: 1,
      languageCode: 'en',
      fiscalYearStartMonth: 4,
    });
    expect(invalidTz.success).toBe(false);

    const invalidDecimal = regionalSchema.safeParse({
      currencyCode: 'BHD',
      currencySymbolPosition: 'prefix',
      currencyDecimalPlaces: 3,
      timezone: 'Asia/Kolkata',
      dateFormat: 'DD/MM/YYYY',
      timeFormat: 'h12',
      firstDayOfWeek: 1,
      languageCode: 'en',
      fiscalYearStartMonth: 4,
    });
    expect(invalidDecimal.success).toBe(false);
  });

  it('validates working hours, overnight schedules, closed days, and break bounds', () => {
    const draft = createDefaultOnboardingDraft('11111111-1111-4111-8111-111111111111');
    expect(businessHoursStepSchema.safeParse({ businessHours: draft.businessHours }).success).toBe(
      true,
    );

    const invalidCloseBeforeOpen = draft.businessHours.map((h) =>
      h.dayOfWeek === 1 ? { ...h, openTime: '18:00', closeTime: '10:00', spansMidnight: false } : h,
    );
    expect(
      businessHoursStepSchema.safeParse({ businessHours: invalidCloseBeforeOpen }).success,
    ).toBe(false);

    const validOvernight = draft.businessHours.map((h) =>
      h.dayOfWeek === 5 ? { ...h, openTime: '18:00', closeTime: '02:00', spansMidnight: true } : h,
    );
    expect(businessHoursStepSchema.safeParse({ businessHours: validOvernight }).success).toBe(true);

    const invalidBreakOutside = draft.businessHours.map((h) =>
      h.dayOfWeek === 2
        ? { ...h, openTime: '09:00', closeTime: '18:00', breakStartTime: '17:00', breakEndTime: '19:00' }
        : h,
    );
    expect(
      businessHoursStepSchema.safeParse({ businessHours: invalidBreakOutside }).success,
    ).toBe(false);
  });

  it('builds valid UpdateOrganisationSetupDto and guards malformed UUIDs', () => {
    expect(() => assertValidOrganisationId('../bad-id')).toThrow('Invalid organization identifier format.');

    const draft = createDefaultOnboardingDraft('11111111-1111-4111-8111-111111111111');
    expect(canPersistFullSetupToServer(draft)).toBe(false);

    draft.profile.name = 'Aura Luxe';
    draft.profile.slug = 'aura-luxe';
    draft.contacts[0] = {
      ...draft.contacts[0]!,
      contactName: 'Riya',
      phoneCountryCode: '+91',
      phoneNumber: '9876543210',
      email: 'riya@aura.in',
    };
    draft.addresses[0] = {
      ...draft.addresses[0]!,
      addressLine1: '12 MG Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      postalCode: '560001',
    };

    expect(canPersistFullSetupToServer(draft)).toBe(true);
    const payload = buildUpdateOrganisationSetupPayload(draft, 5);
    expect(payload.contacts[0]?.phoneNumber).toBe('+919876543210');
    expect(payload.addresses).toHaveLength(2);
    expect(payload.addresses[1]?.sameAsRegistered).toBe(true);
    expect(payload.businessHours).toHaveLength(7);
    expect(payload.profile.onboardingStep).toBe(5);
  });
});
