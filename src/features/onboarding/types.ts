export type BusinessTypeValue =
  | 'salon'
  | 'spa'
  | 'unisex_salon'
  | 'barbershop'
  | 'wellness_center'
  | 'other';

export type OrganizationLifecycleStatus =
  | 'onboarding'
  | 'active'
  | 'suspended'
  | 'inactive';

export type ContactTypeValue = 'primary' | 'support' | 'billing' | 'emergency';
export type AddressTypeValue = 'registered' | 'billing';
export type DateFormatValue = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
export type TimeFormatValue = 'h12' | 'h24';
export type CurrencySymbolPositionValue = 'prefix' | 'suffix';

export interface OrganisationSetupProfile {
  name: string;
  legalName: string;
  slug: string;
  businessType: BusinessTypeValue;
  logoUrl: string;
  logoSquareUrl: string;
  logoWideUrl: string;
  faviconUrl: string;
  brandPrimaryColor: string;
  brandSecondaryColor: string;
  status: OrganizationLifecycleStatus;
  onboardingStep: number;
}

export interface OrganisationSetupContact {
  id?: string;
  contactType: ContactTypeValue;
  contactName: string;
  phoneCountryCode: string;
  phoneNumber: string;
  email: string;
  emailVerified?: boolean;
  isDefaultPublic: boolean;
  sameAsPrimary: boolean;
}

export interface OrganisationSetupAddress {
  id?: string;
  addressType: AddressTypeValue;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  sameAsRegistered: boolean;
}

export interface OrganisationSetupTaxProfile {
  id?: string;
  taxIdentifierType: 'gstin' | 'vat' | 'ein' | 'tin' | 'pan' | 'other';
  taxIdentifierNumber: string;
  registeredBusinessName: string;
  taxRegistrationDate: string;
  isTaxExempt: boolean;
  documentUrl: string;
  verificationStatus?: 'pending' | 'verified' | 'rejected';
  verificationNotes?: string;
}

export interface OrganisationSetupSettings {
  currencyCode: string;
  currencySymbolPosition: CurrencySymbolPositionValue;
  currencyDecimalPlaces: 0 | 2;
  timezone: string;
  dateFormat: DateFormatValue;
  timeFormat: TimeFormatValue;
  firstDayOfWeek: 0 | 1;
  languageCode: string;
  fiscalYearStartMonth: number;
}

export interface OrganisationSetupBusinessHour {
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  breakStartTime: string;
  breakEndTime: string;
  spansMidnight: boolean;
}

export interface OrganisationSetupHoliday {
  id?: string;
  branchId?: string | null;
  name: string;
  description?: string | null;
  holidayDate: string;
  isRecurringAnnually: boolean;
  status: 'active' | 'cancelled';
}

export interface OnboardingDraft {
  organizationId: string | null;
  slugChangedAt: string | null;
  originalCurrencyCode: string;
  profile: OrganisationSetupProfile;
  contacts: OrganisationSetupContact[];
  addresses: OrganisationSetupAddress[];
  taxProfile: OrganisationSetupTaxProfile | null;
  settings: OrganisationSetupSettings;
  businessHours: OrganisationSetupBusinessHour[];
  holidays: OrganisationSetupHoliday[];
}

export interface UpdateOrganisationSetupPayload {
  profile: {
    name: string;
    legalName?: string | null;
    slug: string;
    businessType: BusinessTypeValue;
    logoUrl?: string | null;
    logoSquareUrl?: string | null;
    logoWideUrl?: string | null;
    faviconUrl?: string | null;
    brandPrimaryColor?: string | null;
    brandSecondaryColor?: string | null;
    status: OrganizationLifecycleStatus;
    onboardingStep: number;
  };
  contacts: {
    id?: string;
    contactType: ContactTypeValue;
    contactName?: string | null;
    phoneCountryCode?: string | null;
    phoneNumber?: string | null;
    email?: string | null;
    isDefaultPublic: boolean;
    sameAsPrimary?: boolean;
  }[];
  addresses: {
    addressType: AddressTypeValue;
    addressLine1?: string | null;
    addressLine2?: string | null;
    landmark?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    country?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    sameAsRegistered: boolean;
  }[];
  taxProfile?: {
    taxIdentifierType: 'gstin' | 'vat' | 'ein' | 'tin' | 'pan' | 'other';
    taxIdentifierNumber: string;
    registeredBusinessName: string;
    taxRegistrationDate?: string | null;
    isTaxExempt: boolean;
    documentUrl?: string | null;
    verificationStatus?: 'pending' | 'verified' | 'rejected';
    verificationNotes?: string | null;
  } | null;
  settings: {
    currencyCode: string;
    currencySymbolPosition: CurrencySymbolPositionValue;
    currencyDecimalPlaces: 0 | 2;
    timezone: string;
    dateFormat: DateFormatValue;
    timeFormat: TimeFormatValue;
    firstDayOfWeek: 0 | 1;
    languageCode: string;
    fiscalYearStartMonth: number;
  };
  businessHours: {
    dayOfWeek: number;
    isOpen: boolean;
    openTime?: string | null;
    closeTime?: string | null;
    breakStartTime?: string | null;
    breakEndTime?: string | null;
    spansMidnight: boolean;
  }[];
  holidays: {
    id?: string;
    branchId?: string | null;
    name: string;
    description?: string | null;
    holidayDate: string;
    isRecurringAnnually: boolean;
    status: 'active' | 'cancelled';
  }[];
}

export interface OrganisationSetupRecord {
  id: string;
  name: string;
  legalName?: string | null;
  code: string;
  slug: string;
  slugChangedAt?: string | null;
  businessType: BusinessTypeValue;
  logoUrl?: string | null;
  logoSquareUrl?: string | null;
  logoWideUrl?: string | null;
  faviconUrl?: string | null;
  brandPrimaryColor?: string | null;
  brandSecondaryColor?: string | null;
  status: OrganizationLifecycleStatus;
  onboardingStep: number;
  email?: string | null;
  phone?: string | null;
  organizationContacts?: {
    id?: string;
    contactType: ContactTypeValue;
    contactName?: string | null;
    phoneCountryCode?: string | null;
    phoneNumber?: string | null;
    email?: string | null;
    emailVerified?: boolean;
    isDefaultPublic: boolean;
    sameAsPrimary?: boolean;
  }[];
  organizationAddresses?: {
    id?: string;
    addressType: AddressTypeValue;
    addressLine1?: string | null;
    addressLine2?: string | null;
    landmark?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    country?: string | null;
    latitude?: number | string | null;
    longitude?: number | string | null;
    sameAsRegistered?: boolean;
  }[];
  organizationTaxProfiles?: {
    id?: string;
    taxIdentifierType: 'gstin' | 'vat' | 'ein' | 'tin' | 'pan' | 'other';
    taxIdentifierNumber: string;
    registeredBusinessName: string;
    taxRegistrationDate?: string | null;
    isTaxExempt: boolean;
    documentUrl?: string | null;
    verificationStatus?: 'pending' | 'verified' | 'rejected';
    verificationNotes?: string | null;
  }[];
  organizationSettings?: Partial<OrganisationSetupSettings> | null;
  businessHours?: {
    dayOfWeek: number;
    isOpen: boolean;
    openTime?: string | null;
    closeTime?: string | null;
    breakStartTime?: string | null;
    breakEndTime?: string | null;
    spansMidnight?: boolean;
  }[];
  holidays?: OrganisationSetupHoliday[];
}

export interface SlugAvailabilityResponse {
  available: boolean;
  suggestions: string[];
}

export interface SaveOrganisationSetupResponse {
  message: string;
  organisation: OrganisationSetupRecord;
}

export interface AddressSuggestion {
  placeId: string;
  description: string;
  mainText?: string;
  secondaryText?: string;
}

export interface AddressDetailsResult {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface OnboardingStepMeta {
  stepNumber: 1 | 2 | 3 | 4 | 5;
  route:
    | '/(onboarding)/business'
    | '/(onboarding)/contact'
    | '/(onboarding)/address'
    | '/(onboarding)/regional'
    | '/(onboarding)/hours';
  shortTitle: string;
  title: string;
  subtitle: string;
}
