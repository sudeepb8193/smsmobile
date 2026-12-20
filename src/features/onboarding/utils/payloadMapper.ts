import type {
  OnboardingDraft,
  OrganisationSetupAddress,
  OrganisationSetupBusinessHour,
  OrganisationSetupContact,
  OrganisationSetupRecord,
  UpdateOrganisationSetupPayload,
} from '../types';
import { PHONE_CODE_OPTIONS, validateCountryPostalCode } from './constants';

export function generateSlugFromName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160);
}

export function makeDefaultBusinessHours(): OrganisationSetupBusinessHour[] {
  return [1, 2, 3, 4, 5, 6, 0].map((dayOfWeek) => ({
    dayOfWeek,
    isOpen: dayOfWeek !== 0,
    openTime: dayOfWeek === 0 ? '' : '09:00',
    closeTime: dayOfWeek === 0 ? '' : '20:00',
    breakStartTime: '',
    breakEndTime: '',
    spansMidnight: false,
  }));
}

export function splitPhoneCountryAndNumber(
  rawPhone?: string | null,
  explicitCode?: string | null,
): { phoneCountryCode: string; phoneNumber: string } {
  const cleanPhone = (rawPhone ?? '').replace(/[\s()-]/g, '');
  const sortedCodes = [...PHONE_CODE_OPTIONS]
    .map((c) => c.value)
    .sort((a, b) => b.length - a.length);
  const matchedCode = sortedCodes.find((code) => cleanPhone.startsWith(code));
  const countryCode = explicitCode?.trim() || matchedCode || '+91';
  if (cleanPhone.startsWith(countryCode)) {
    return {
      phoneCountryCode: countryCode,
      phoneNumber: cleanPhone.slice(countryCode.length),
    };
  }
  if (matchedCode && !explicitCode) {
    return {
      phoneCountryCode: matchedCode,
      phoneNumber: cleanPhone.slice(matchedCode.length),
    };
  }
  return { phoneCountryCode: countryCode, phoneNumber: cleanPhone };
}

export function toE164Phone(countryCode?: string | null, rawNumber?: string | null): string | null {
  const clean = (rawNumber ?? '').replace(/[\s()-]/g, '');
  if (!clean) return null;
  if (clean.startsWith('+')) return clean;
  const code = (countryCode ?? '+91').trim();
  return `${code}${clean}`;
}

export function createDefaultOnboardingDraft(organizationId: string | null = null): OnboardingDraft {
  return {
    organizationId,
    slugChangedAt: null,
    originalCurrencyCode: 'INR',
    profile: {
      name: '',
      legalName: '',
      slug: '',
      businessType: 'salon',
      logoUrl: '',
      logoSquareUrl: '',
      logoWideUrl: '',
      faviconUrl: '',
      brandPrimaryColor: '#7E22CE',
      brandSecondaryColor: '#D4AF37',
      status: 'onboarding',
      onboardingStep: 0,
    },
    contacts: [
      {
        contactType: 'primary',
        contactName: '',
        phoneCountryCode: '+91',
        phoneNumber: '',
        email: '',
        emailVerified: false,
        isDefaultPublic: true,
        sameAsPrimary: false,
      },
    ],
    addresses: [
      {
        addressType: 'registered',
        addressLine1: '',
        addressLine2: '',
        landmark: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        latitude: null,
        longitude: null,
        sameAsRegistered: false,
      },
      {
        addressType: 'billing',
        addressLine1: '',
        addressLine2: '',
        landmark: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        latitude: null,
        longitude: null,
        sameAsRegistered: true,
      },
    ],
    taxProfile: null,
    settings: {
      currencyCode: 'INR',
      currencySymbolPosition: 'prefix',
      currencyDecimalPlaces: 2,
      timezone: 'Asia/Kolkata',
      dateFormat: 'DD/MM/YYYY',
      timeFormat: 'h12',
      firstDayOfWeek: 1,
      languageCode: 'en',
      fiscalYearStartMonth: 4,
    },
    businessHours: makeDefaultBusinessHours(),
    holidays: [],
  };
}

export function mapOrganisationToDraft(org: OrganisationSetupRecord): OnboardingDraft {
  const existingContacts = org.organizationContacts ?? [];
  const contacts: OrganisationSetupContact[] = existingContacts.length
    ? existingContacts.map((c) => {
        const split = splitPhoneCountryAndNumber(c.phoneNumber, c.phoneCountryCode);
        return {
          id: c.id,
          contactType: c.contactType,
          contactName: c.contactName ?? '',
          phoneCountryCode: split.phoneCountryCode,
          phoneNumber: split.phoneNumber,
          email: c.email ?? '',
          emailVerified: Boolean(c.emailVerified),
          isDefaultPublic: Boolean(c.isDefaultPublic),
          sameAsPrimary: Boolean(c.sameAsPrimary),
        };
      })
    : [
        {
          contactType: 'primary',
          contactName: org.name ?? '',
          ...splitPhoneCountryAndNumber(org.phone),
          email: org.email ?? '',
          emailVerified: false,
          isDefaultPublic: true,
          sameAsPrimary: false,
        },
      ];

  const regRecord = org.organizationAddresses?.find((a) => a.addressType === 'registered');
  const billRecord = org.organizationAddresses?.find((a) => a.addressType === 'billing');

  const registered: OrganisationSetupAddress = {
    id: regRecord?.id,
    addressType: 'registered',
    addressLine1: regRecord?.addressLine1 ?? '',
    addressLine2: regRecord?.addressLine2 ?? '',
    landmark: regRecord?.landmark ?? '',
    city: regRecord?.city ?? '',
    state: regRecord?.state ?? '',
    postalCode: regRecord?.postalCode ?? '',
    country: regRecord?.country ?? 'India',
    latitude: regRecord?.latitude == null ? null : Number(regRecord.latitude),
    longitude: regRecord?.longitude == null ? null : Number(regRecord.longitude),
    sameAsRegistered: false,
  };

  const billingSame = billRecord?.sameAsRegistered ?? !billRecord;
  const billing: OrganisationSetupAddress = billingSame
    ? { ...registered, id: billRecord?.id, addressType: 'billing', sameAsRegistered: true }
    : {
        id: billRecord?.id,
        addressType: 'billing',
        addressLine1: billRecord?.addressLine1 ?? '',
        addressLine2: billRecord?.addressLine2 ?? '',
        landmark: billRecord?.landmark ?? '',
        city: billRecord?.city ?? '',
        state: billRecord?.state ?? '',
        postalCode: billRecord?.postalCode ?? '',
        country: billRecord?.country ?? registered.country,
        latitude: billRecord?.latitude == null ? null : Number(billRecord.latitude),
        longitude: billRecord?.longitude == null ? null : Number(billRecord.longitude),
        sameAsRegistered: false,
      };

  const tax = org.organizationTaxProfiles?.[0];
  const settings = org.organizationSettings ?? {};
  const hoursByDay = new Map((org.businessHours ?? []).map((h) => [h.dayOfWeek, h]));
  const businessHours = makeDefaultBusinessHours().map((fallback) => {
    const existing = hoursByDay.get(fallback.dayOfWeek);
    if (!existing) return fallback;
    return {
      dayOfWeek: existing.dayOfWeek,
      isOpen: existing.isOpen,
      openTime: existing.openTime ?? '',
      closeTime: existing.closeTime ?? '',
      breakStartTime: existing.breakStartTime ?? '',
      breakEndTime: existing.breakEndTime ?? '',
      spansMidnight: Boolean(existing.spansMidnight),
    };
  });

  const currencyCode = (settings.currencyCode || 'INR').toUpperCase();

  return {
    organizationId: org.id,
    slugChangedAt: org.slugChangedAt ?? null,
    originalCurrencyCode: currencyCode,
    profile: {
      name: org.name ?? '',
      legalName: org.legalName ?? '',
      slug: org.slug ?? '',
      businessType: org.businessType ?? 'salon',
      logoUrl: org.logoUrl ?? '',
      logoSquareUrl: org.logoSquareUrl ?? '',
      logoWideUrl: org.logoWideUrl ?? '',
      faviconUrl: org.faviconUrl ?? '',
      brandPrimaryColor: org.brandPrimaryColor ?? '#7E22CE',
      brandSecondaryColor: org.brandSecondaryColor ?? '#D4AF37',
      status: org.status ?? 'onboarding',
      onboardingStep: org.onboardingStep ?? 0,
    },
    contacts,
    addresses: [registered, billing],
    taxProfile: tax
      ? {
          id: tax.id,
          taxIdentifierType: tax.taxIdentifierType,
          taxIdentifierNumber: tax.taxIdentifierNumber,
          registeredBusinessName: tax.registeredBusinessName,
          taxRegistrationDate: tax.taxRegistrationDate
            ? String(tax.taxRegistrationDate).slice(0, 10)
            : '',
          isTaxExempt: Boolean(tax.isTaxExempt),
          documentUrl: tax.documentUrl ?? '',
          verificationStatus: tax.verificationStatus ?? 'pending',
          verificationNotes: tax.verificationNotes ?? '',
        }
      : null,
    settings: {
      currencyCode,
      currencySymbolPosition: settings.currencySymbolPosition ?? 'prefix',
      currencyDecimalPlaces: settings.currencyDecimalPlaces === 0 ? 0 : 2,
      timezone: settings.timezone || 'Asia/Kolkata',
      dateFormat: settings.dateFormat ?? 'DD/MM/YYYY',
      timeFormat: settings.timeFormat === 'h24' ? 'h24' : 'h12',
      firstDayOfWeek: settings.firstDayOfWeek === 0 ? 0 : 1,
      languageCode: settings.languageCode || 'en',
      fiscalYearStartMonth: settings.fiscalYearStartMonth ?? 4,
    },
    businessHours,
    holidays: (org.holidays ?? []).map((h) => ({
      id: h.id,
      branchId: h.branchId ?? null,
      name: h.name,
      description: h.description ?? null,
      holidayDate: String(h.holidayDate).slice(0, 10),
      isRecurringAnnually: Boolean(h.isRecurringAnnually),
      status: h.status ?? 'active',
    })),
  };
}

/**
 * Checks whether the current draft satisfies the minimum cross-section requirements
 * enforced unconditionally by PUT /owner/organisation/setup (and PUT /super-admin/organisations/:id/setup).
 */
export function canPersistFullSetupToServer(draft: OnboardingDraft): boolean {
  if (draft.profile.name.trim().length < 2) return false;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.profile.slug.trim().toLowerCase())) {
    return false;
  }
  const registered = draft.addresses.find((a) => a.addressType === 'registered');
  if (
    !registered?.addressLine1.trim() ||
    !registered.city.trim() ||
    !registered.state.trim() ||
    !registered.country.trim()
  ) {
    return false;
  }
  if (validateCountryPostalCode(registered.country, registered.postalCode) !== null) {
    return false;
  }
  return draft.businessHours.length === 7;
}

export function buildUpdateOrganisationSetupPayload(
  draft: OnboardingDraft,
  onboardingStep: number,
): UpdateOrganisationSetupPayload {
  const registered = draft.addresses.find((a) => a.addressType === 'registered') ?? draft.addresses[0]!;
  const billingRaw = draft.addresses.find((a) => a.addressType === 'billing') ?? draft.addresses[1]!;
  const billingEffective = billingRaw.sameAsRegistered
    ? { ...registered, addressType: 'billing' as const, sameAsRegistered: true }
    : { ...billingRaw, addressType: 'billing' as const, sameAsRegistered: false };

  const primary = draft.contacts.find((c) => c.contactType === 'primary') ?? draft.contacts[0];

  const contactsPayload = draft.contacts.map((contact) => {
    const resolved =
      contact.sameAsPrimary && primary && contact.contactType !== 'primary'
        ? {
            ...contact,
            contactName: primary.contactName,
            phoneCountryCode: primary.phoneCountryCode,
            phoneNumber: primary.phoneNumber,
            email: primary.email,
          }
        : contact;

    const e164 = toE164Phone(resolved.phoneCountryCode, resolved.phoneNumber);
    return {
      ...(resolved.id ? { id: resolved.id } : {}),
      contactType: resolved.contactType,
      contactName: resolved.contactName.trim() || null,
      phoneCountryCode: resolved.phoneCountryCode.trim() || null,
      phoneNumber: e164,
      email: resolved.email.trim().toLowerCase() || null,
      isDefaultPublic: Boolean(resolved.isDefaultPublic),
      sameAsPrimary: Boolean(resolved.sameAsPrimary),
    };
  });

  const taxNumber = draft.taxProfile?.taxIdentifierNumber?.trim();

  return {
    profile: {
      name: draft.profile.name.trim(),
      legalName: draft.profile.legalName.trim() || null,
      slug: draft.profile.slug.trim().toLowerCase(),
      businessType: draft.profile.businessType,
      logoUrl: draft.profile.logoUrl.trim() || null,
      logoSquareUrl: draft.profile.logoSquareUrl.trim() || null,
      logoWideUrl: draft.profile.logoWideUrl.trim() || null,
      faviconUrl: draft.profile.faviconUrl.trim() || null,
      brandPrimaryColor: /^#[0-9a-fA-F]{6}$/.test(draft.profile.brandPrimaryColor)
        ? draft.profile.brandPrimaryColor
        : null,
      brandSecondaryColor: /^#[0-9a-fA-F]{6}$/.test(draft.profile.brandSecondaryColor)
        ? draft.profile.brandSecondaryColor
        : null,
      status: draft.profile.status,
      onboardingStep: draft.profile.status === 'active' ? 7 : Math.max(0, Math.min(7, onboardingStep)),
    },
    contacts: contactsPayload,
    addresses: [registered, billingEffective].map((addr) => ({
      addressType: addr.addressType,
      addressLine1: addr.addressLine1.trim() || null,
      addressLine2: addr.addressLine2.trim() || null,
      landmark: addr.landmark.trim() || null,
      city: addr.city.trim() || null,
      state: addr.state.trim() || null,
      postalCode: addr.postalCode.trim() || null,
      country: addr.country.trim() || null,
      latitude: addr.latitude ?? null,
      longitude: addr.longitude ?? null,
      sameAsRegistered: Boolean(addr.sameAsRegistered),
    })),
    taxProfile:
      draft.taxProfile && taxNumber
        ? {
            taxIdentifierType: draft.taxProfile.taxIdentifierType,
            taxIdentifierNumber: taxNumber.toUpperCase(),
            registeredBusinessName:
              draft.taxProfile.registeredBusinessName.trim() || draft.profile.name.trim(),
            taxRegistrationDate: draft.taxProfile.taxRegistrationDate || null,
            isTaxExempt: Boolean(draft.taxProfile.isTaxExempt),
            documentUrl: draft.taxProfile.documentUrl.trim() || null,
            verificationStatus: draft.taxProfile.verificationStatus,
            verificationNotes: draft.taxProfile.verificationNotes || null,
          }
        : null,
    settings: {
      currencyCode: draft.settings.currencyCode.trim().toUpperCase(),
      currencySymbolPosition: draft.settings.currencySymbolPosition,
      currencyDecimalPlaces: draft.settings.currencyDecimalPlaces,
      timezone: draft.settings.timezone.trim(),
      dateFormat: draft.settings.dateFormat,
      timeFormat: draft.settings.timeFormat,
      firstDayOfWeek: draft.settings.firstDayOfWeek,
      languageCode: draft.settings.languageCode.trim() || 'en',
      fiscalYearStartMonth: draft.settings.fiscalYearStartMonth,
    },
    businessHours: draft.businessHours.map((day) => ({
      dayOfWeek: day.dayOfWeek,
      isOpen: day.isOpen,
      openTime: day.isOpen && day.openTime ? day.openTime : null,
      closeTime: day.isOpen && day.closeTime ? day.closeTime : null,
      breakStartTime: day.isOpen && day.breakStartTime ? day.breakStartTime : null,
      breakEndTime: day.isOpen && day.breakEndTime ? day.breakEndTime : null,
      spansMidnight: Boolean(day.isOpen && day.spansMidnight),
    })),
    holidays: draft.holidays.map((h) => ({
      ...(h.id ? { id: h.id } : {}),
      branchId: h.branchId ?? null,
      name: h.name.trim(),
      description: h.description?.trim() || null,
      holidayDate: h.holidayDate,
      isRecurringAnnually: Boolean(h.isRecurringAnnually),
      status: h.status,
    })),
  };
}
