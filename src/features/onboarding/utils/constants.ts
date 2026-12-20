import type {
  BusinessTypeValue,
  CurrencySymbolPositionValue,
  DateFormatValue,
  OnboardingStepMeta,
  TimeFormatValue,
} from '../types';

export const ONBOARDING_STEPS: readonly OnboardingStepMeta[] = [
  {
    stepNumber: 1,
    route: '/(onboarding)/business',
    shortTitle: 'Business',
    title: 'Business Information',
    subtitle: 'Salon identity, category & customer portal URL',
  },
  {
    stepNumber: 2,
    route: '/(onboarding)/contact',
    shortTitle: 'Contact',
    title: 'Contact Information',
    subtitle: 'Primary phone, business email & escalation contacts',
  },
  {
    stepNumber: 3,
    route: '/(onboarding)/address',
    shortTitle: 'Address',
    title: 'Business Address',
    subtitle: 'Registered office and billing address for invoices',
  },
  {
    stepNumber: 4,
    route: '/(onboarding)/regional',
    shortTitle: 'Regional',
    title: 'Regional Settings',
    subtitle: 'Currency, timezone, date/time format & locale',
  },
  {
    stepNumber: 5,
    route: '/(onboarding)/hours',
    shortTitle: 'Hours',
    title: 'Business Hours',
    subtitle: 'Weekly opening schedule, breaks & final review',
  },
] as const;

export interface BusinessTypeOption {
  value: BusinessTypeValue;
  label: string;
  description: string;
}

/** Exact enum values from backend/src/modules/organisation/dto/update-organisation-setup.dto.ts */
export const BUSINESS_TYPE_OPTIONS: readonly BusinessTypeOption[] = [
  { value: 'salon', label: 'Salon', description: 'Hair, nail & beauty studio' },
  { value: 'spa', label: 'Spa', description: 'Relaxation & body treatments' },
  { value: 'unisex_salon', label: 'Unisex Salon', description: 'Full-service salon for all' },
  { value: 'barbershop', label: 'Barbershop', description: 'Grooming & barber services' },
  { value: 'wellness_center', label: 'Wellness Center', description: 'Holistic skin & care' },
  { value: 'other', label: 'Other', description: 'Specialty beauty business' },
] as const;

export interface PhoneCodeOption {
  value: string;
  label: string;
  country: string;
}

/** Verified country phone codes from frontend/src/features/organisation/components/OrganisationSetupForm.jsx */
export const PHONE_CODE_OPTIONS: readonly PhoneCodeOption[] = [
  { value: '+91', label: '+91 (India)', country: 'India' },
  { value: '+1', label: '+1 (US / Canada)', country: 'United States' },
  { value: '+44', label: '+44 (UK)', country: 'United Kingdom' },
  { value: '+971', label: '+971 (UAE)', country: 'United Arab Emirates' },
  { value: '+61', label: '+61 (Australia)', country: 'Australia' },
  { value: '+65', label: '+65 (Singapore)', country: 'Singapore' },
  { value: '+49', label: '+49 (Germany)', country: 'Germany' },
  { value: '+33', label: '+33 (France)', country: 'France' },
  { value: '+81', label: '+81 (Japan)', country: 'Japan' },
  { value: '+86', label: '+86 (China)', country: 'China' },
  { value: '+27', label: '+27 (South Africa)', country: 'South Africa' },
  { value: '+64', label: '+64 (New Zealand)', country: 'New Zealand' },
  { value: '+353', label: '+353 (Ireland)', country: 'Ireland' },
  { value: '+39', label: '+39 (Italy)', country: 'Italy' },
  { value: '+34', label: '+34 (Spain)', country: 'Spain' },
] as const;

export interface CountryConfig {
  name: string;
  postalLabel: string;
  postalPlaceholder: string;
  defaultCurrency: string;
  defaultTimezone: string;
  defaultDialCode: string;
  states: readonly string[];
}

/** Verified country & state lists from OrganisationSetupForm.jsx */
export const SUPPORTED_COUNTRIES: readonly CountryConfig[] = [
  {
    name: 'India',
    postalLabel: 'PIN Code',
    postalPlaceholder: '560001 (6 digits)',
    defaultCurrency: 'INR',
    defaultTimezone: 'Asia/Kolkata',
    defaultDialCode: '+91',
    states: [
      'Andhra Pradesh',
      'Delhi',
      'Gujarat',
      'Karnataka',
      'Kerala',
      'Maharashtra',
      'Rajasthan',
      'Tamil Nadu',
      'Telangana',
      'Uttar Pradesh',
      'West Bengal',
    ],
  },
  {
    name: 'United States',
    postalLabel: 'ZIP Code',
    postalPlaceholder: '10001 or 10001-1234',
    defaultCurrency: 'USD',
    defaultTimezone: 'America/New_York',
    defaultDialCode: '+1',
    states: ['California', 'Florida', 'Illinois', 'New York', 'Texas', 'Washington'],
  },
  {
    name: 'United Kingdom',
    postalLabel: 'Postcode',
    postalPlaceholder: 'SW1A 1AA',
    defaultCurrency: 'GBP',
    defaultTimezone: 'Europe/London',
    defaultDialCode: '+44',
    states: ['England', 'Northern Ireland', 'Scotland', 'Wales'],
  },
  {
    name: 'United Arab Emirates',
    postalLabel: 'Postal / P.O. Box',
    postalPlaceholder: '00000',
    defaultCurrency: 'AED',
    defaultTimezone: 'Asia/Dubai',
    defaultDialCode: '+971',
    states: ['Abu Dhabi', 'Ajman', 'Dubai', 'Fujairah', 'Sharjah'],
  },
  {
    name: 'Canada',
    postalLabel: 'Postal Code',
    postalPlaceholder: 'M5V 2T6',
    defaultCurrency: 'CAD',
    defaultTimezone: 'America/Toronto',
    defaultDialCode: '+1',
    states: ['Alberta', 'British Columbia', 'Ontario', 'Quebec'],
  },
  {
    name: 'Australia',
    postalLabel: 'Postcode',
    postalPlaceholder: '2000',
    defaultCurrency: 'AUD',
    defaultTimezone: 'Australia/Sydney',
    defaultDialCode: '+61',
    states: ['New South Wales', 'Queensland', 'South Australia', 'Victoria', 'Western Australia'],
  },
  {
    name: 'Singapore',
    postalLabel: 'Postal Code',
    postalPlaceholder: '018956',
    defaultCurrency: 'SGD',
    defaultTimezone: 'Asia/Singapore',
    defaultDialCode: '+65',
    states: ['Central Singapore', 'North East', 'North West', 'South East', 'South West'],
  },
] as const;

export function getCountryConfig(countryName?: string | null): CountryConfig | undefined {
  return SUPPORTED_COUNTRIES.find((c) => c.name === countryName);
}

/** Matches backend/src/modules/organisation/core/organisation.service.ts lines 244-250 plus verified countries */
export function validateCountryPostalCode(country: string, postalCode: string): string | null {
  const trimmed = postalCode.trim();
  if (!trimmed) {
    return 'Postal code is required';
  }
  if (country === 'India' && !/^\d{6}$/.test(trimmed)) {
    return 'Enter a valid 6-digit Indian PIN code';
  }
  if (country === 'United States' && !/^\d{5}(?:-\d{4})?$/.test(trimmed)) {
    return 'Enter a valid US ZIP code (e.g. 10001 or 10001-1234)';
  }
  if (country === 'Singapore' && !/^\d{6}$/.test(trimmed)) {
    return 'Enter a valid 6-digit Singapore postal code';
  }
  if (country === 'Australia' && !/^\d{4}$/.test(trimmed)) {
    return 'Enter a valid 4-digit Australian postcode';
  }
  if (
    country === 'Canada' &&
    !/^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(trimmed)
  ) {
    return 'Enter a valid Canadian postal code (e.g. M5V 2T6)';
  }
  if (
    country === 'United Kingdom' &&
    !/^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/i.test(trimmed)
  ) {
    return 'Enter a valid UK postcode (e.g. SW1A 1AA)';
  }
  if (trimmed.length < 2 || trimmed.length > 20) {
    return 'Postal code must be between 2 and 20 characters';
  }
  return null;
}

export interface CurrencyOption {
  code: string;
  label: string;
  symbol: string;
  defaultDecimals: 0 | 2;
}

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'CLP', 'ISK', 'UGX', 'RWF', 'PYG']);

export const COMMON_CURRENCIES: readonly CurrencyOption[] = [
  { code: 'INR', label: 'INR - Indian Rupee (₹)', symbol: '₹', defaultDecimals: 2 },
  { code: 'USD', label: 'USD - US Dollar ($)', symbol: '$', defaultDecimals: 2 },
  { code: 'EUR', label: 'EUR - Euro (€)', symbol: '€', defaultDecimals: 2 },
  { code: 'GBP', label: 'GBP - British Pound (£)', symbol: '£', defaultDecimals: 2 },
  { code: 'AED', label: 'AED - UAE Dirham (AED)', symbol: 'AED', defaultDecimals: 2 },
  { code: 'CAD', label: 'CAD - Canadian Dollar (CA$)', symbol: 'CA$', defaultDecimals: 2 },
  { code: 'AUD', label: 'AUD - Australian Dollar (A$)', symbol: 'A$', defaultDecimals: 2 },
  { code: 'SGD', label: 'SGD - Singapore Dollar (S$)', symbol: 'S$', defaultDecimals: 2 },
  { code: 'JPY', label: 'JPY - Japanese Yen (¥)', symbol: '¥', defaultDecimals: 0 },
] as const;

export function getCurrencySymbol(currencyCode: string): string {
  const known = COMMON_CURRENCIES.find((c) => c.code === currencyCode);
  if (known) return known.symbol;
  try {
    const part = new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currencyCode,
    })
      .formatToParts(0)
      .find((p) => p.type === 'currency');
    return part?.value || currencyCode;
  } catch {
    return currencyCode;
  }
}

export function getSupportedCurrencies(): CurrencyOption[] {
  const intlAny = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] };
  if (typeof intlAny.supportedValuesOf !== 'function') {
    return [...COMMON_CURRENCIES];
  }
  try {
    const displayNames =
      typeof Intl.DisplayNames === 'function'
        ? new Intl.DisplayNames(undefined, { type: 'currency' })
        : null;
    const codes = Array.from(
      new Set([
        ...COMMON_CURRENCIES.map((c) => c.code),
        ...intlAny.supportedValuesOf('currency'),
      ]),
    );
    const commonOrder = new Map(COMMON_CURRENCIES.map((c, idx) => [c.code, idx]));
    const mapped: CurrencyOption[] = codes.map((code) => {
      const symbol = getCurrencySymbol(code);
      const name = displayNames?.of(code) ?? code;
      return {
        code,
        symbol,
        label: `${code} - ${name} (${symbol})`,
        defaultDecimals: ZERO_DECIMAL_CURRENCIES.has(code) ? 0 : 2,
      };
    });
    return mapped.sort((a, b) => {
      const idxA = commonOrder.get(a.code) ?? Number.MAX_SAFE_INTEGER;
      const idxB = commonOrder.get(b.code) ?? Number.MAX_SAFE_INTEGER;
      if (idxA !== idxB) return idxA - idxB;
      return a.code.localeCompare(b.code);
    });
  } catch {
    return [...COMMON_CURRENCIES];
  }
}

export const COMMON_TIMEZONES: readonly string[] = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'America/Toronto',
  'Europe/London',
  'Europe/Paris',
  'Asia/Dubai',
  'Asia/Singapore',
  'Australia/Sydney',
  'Asia/Tokyo',
] as const;

export interface TimezoneOption {
  value: string;
  label: string;
  currentTime: string;
}

export function formatTimezoneLocalTime(timezone: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return '';
  }
}

export function getSupportedTimezones(): TimezoneOption[] {
  const intlAny = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] };
  const rawZones = Array.from(
    new Set([
      ...COMMON_TIMEZONES,
      ...(typeof intlAny.supportedValuesOf === 'function'
        ? (() => {
            try {
              return intlAny.supportedValuesOf('timeZone');
            } catch {
              return [];
            }
          })()
        : []),
    ]),
  );

  const commonSet = new Set<string>(COMMON_TIMEZONES);
  const sorted = [...rawZones].sort((a, b) => {
    const aCommon = commonSet.has(a);
    const bCommon = commonSet.has(b);
    if (aCommon && !bCommon) return -1;
    if (!aCommon && bCommon) return 1;
    return a.localeCompare(b);
  });

  return sorted.map((tz) => {
    const currentTime = formatTimezoneLocalTime(tz);
    return {
      value: tz,
      currentTime,
      label: currentTime ? `${tz} (${currentTime})` : tz,
    };
  });
}

export function isValidIanaTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export const DATE_FORMAT_OPTIONS: readonly { label: string; value: DateFormatValue }[] = [
  { label: 'DD/MM/YYYY (31/12/2026)', value: 'DD/MM/YYYY' },
  { label: 'MM/DD/YYYY (12/31/2026)', value: 'MM/DD/YYYY' },
  { label: 'YYYY-MM-DD (2026-12-31)', value: 'YYYY-MM-DD' },
] as const;

export const TIME_FORMAT_OPTIONS: readonly { label: string; value: TimeFormatValue }[] = [
  { label: '12-Hour (9:00 AM)', value: 'h12' },
  { label: '24-Hour (09:00)', value: 'h24' },
] as const;

export const CURRENCY_POSITION_OPTIONS: readonly {
  label: string;
  value: CurrencySymbolPositionValue;
}[] = [
  { label: 'Prefix (₹100 / $100)', value: 'prefix' },
  { label: 'Suffix (100 ₹ / 100 $)', value: 'suffix' },
] as const;

export const FIRST_DAY_OF_WEEK_OPTIONS: readonly { label: string; value: '0' | '1' }[] = [
  { label: 'Monday', value: '1' },
  { label: 'Sunday', value: '0' },
] as const;

export const LANGUAGE_OPTIONS: readonly { label: string; value: string }[] = [
  { label: 'English (en)', value: 'en' },
  { label: 'Hindi (hi)', value: 'hi' },
  { label: 'Arabic (ar)', value: 'ar' },
  { label: 'French (fr)', value: 'fr' },
] as const;

export const FISCAL_MONTH_OPTIONS: readonly { label: string; value: string }[] = [
  { label: 'January (1)', value: '1' },
  { label: 'February (2)', value: '2' },
  { label: 'March (3)', value: '3' },
  { label: 'April (4)', value: '4' },
  { label: 'May (5)', value: '5' },
  { label: 'June (6)', value: '6' },
  { label: 'July (7)', value: '7' },
  { label: 'August (8)', value: '8' },
  { label: 'September (9)', value: '9' },
  { label: 'October (10)', value: '10' },
  { label: 'November (11)', value: '11' },
  { label: 'December (12)', value: '12' },
] as const;

export const WEEKDAYS_ORDERED: readonly { dayOfWeek: number; label: string; short: string }[] =
  [
    { dayOfWeek: 1, label: 'Monday', short: 'Mon' },
    { dayOfWeek: 2, label: 'Tuesday', short: 'Tue' },
    { dayOfWeek: 3, label: 'Wednesday', short: 'Wed' },
    { dayOfWeek: 4, label: 'Thursday', short: 'Thu' },
    { dayOfWeek: 5, label: 'Friday', short: 'Fri' },
    { dayOfWeek: 6, label: 'Saturday', short: 'Sat' },
    { dayOfWeek: 0, label: 'Sunday', short: 'Sun' },
  ] as const;
