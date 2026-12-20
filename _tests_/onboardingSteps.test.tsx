import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthenticatedUser } from '@/types';
import { apiClient } from '@/lib/api/client';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import {
  AddressScreen,
  BusinessScreen,
  ContactScreen,
  onboardingApi,
  type OrganisationSetupRecord,
  RegionalScreen,
  useOnboardingDraftStore,
} from '@/features/onboarding';

const mockReplace = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({
    replace: mockReplace,
    push: jest.fn(),
    back: mockBack,
    canGoBack: () => false,
  }),
}));

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn().mockResolvedValue({ canceled: true }),
}));

const ORG_ID = '11111111-1111-4111-8111-111111111111';

const ownerUser: AuthenticatedUser = {
  id: 'owner-1',
  displayName: 'Olivia Owner',
  email: 'olivia@glow.in',
  organizationId: ORG_ID,
  organizationName: 'Glow Beauty',
  organizationLogo: null,
  businessType: 'salon',
  organization: { id: ORG_ID, name: 'Glow Beauty', status: 'onboarding', onboardingStep: 0 },
  status: 'active',
  role: 'Owner',
  roleSlug: 'owner',
  roles: ['owner'],
  permissions: ['organizations.view', 'organizations.edit'],
  effectivePermissions: [],
};

const baseServerOrg: OrganisationSetupRecord = {
  id: ORG_ID,
  name: 'Glow Beauty',
  legalName: '',
  code: 'GLOW01',
  slug: 'glow-beauty',
  businessType: 'salon',
  status: 'onboarding',
  onboardingStep: 0,
  email: 'olivia@glow.in',
  phone: '+919876543210',
  organizationContacts: [
    {
      id: '22222222-2222-4222-8222-222222222222',
      contactType: 'primary',
      contactName: 'Olivia Owner',
      phoneCountryCode: '+91',
      phoneNumber: '+919876543210',
      email: 'olivia@glow.in',
      isDefaultPublic: true,
      sameAsPrimary: false,
    },
  ],
  organizationAddresses: [
    {
      addressType: 'registered',
      addressLine1: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
      sameAsRegistered: false,
    },
    {
      addressType: 'billing',
      sameAsRegistered: true,
    },
  ],
  organizationSettings: {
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
  businessHours: [1, 2, 3, 4, 5, 6, 0].map((d) => ({
    dayOfWeek: d,
    isOpen: d !== 0,
    openTime: d === 0 ? null : '09:00',
    closeTime: d === 0 ? null : '20:00',
    spansMidnight: false,
  })),
  holidays: [],
};

const activeClients: QueryClient[] = [];

function renderWithProviders(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false, gcTime: 0 } },
  });
  activeClients.push(client);
  return render(
    <SafeAreaProvider>
      <QueryClientProvider client={client}>
        <SmsThemeProvider>{ui}</SmsThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

describe('Module 01 Individual Onboarding Step Screens', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useOnboardingDraftStore.getState().clearDraft(ORG_ID);
    useAuthStore.setState({
      status: 'AUTHENTICATED',
      user: ownerUser,
      requiresOnboarding: true,
      authError: null,
    });
    jest.spyOn(apiClient, 'get').mockResolvedValue([]);
    jest.spyOn(onboardingApi, 'getOwnerSetup').mockResolvedValue(baseServerOrg);
    jest
      .spyOn(onboardingApi, 'checkOwnerSlugAvailability')
      .mockResolvedValue({ available: true, suggestions: [] });
  });

  afterEach(() => {
    activeClients.forEach((c) => c.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('Step 1 (BusinessScreen): validates required fields, allows business type selection, and advances to Contact', async () => {
    await renderWithProviders(<BusinessScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('onboarding-business-name-input')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('onboarding-business-name-input'), 'A');
    await fireEvent.press(screen.getByTestId('business-continue-button'));

    await waitFor(() => {
      expect(screen.getByText('Business name must contain at least 2 characters')).toBeTruthy();
    });
    expect(mockReplace).not.toHaveBeenCalled();

    await fireEvent.changeText(
      screen.getByTestId('onboarding-business-name-input'),
      'Royal Crown Spa',
    );
    await fireEvent.press(screen.getByTestId('business-type-spa'));
    await fireEvent.press(screen.getByTestId('business-continue-button'));

    await waitFor(() => {
      expect(useOnboardingDraftStore.getState().draft.profile.businessType).toBe('spa');
      expect(useOnboardingDraftStore.getState().draft.profile.name).toBe('Royal Crown Spa');
      expect(mockReplace).toHaveBeenCalledWith('/(onboarding)/contact');
    });
  });

  it('Step 2 (ContactScreen): rejects invalid phone/email and advances when valid', async () => {
    await renderWithProviders(<ContactScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('contact-email-input-0')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('contact-email-input-0'), 'bad-email');
    await fireEvent.changeText(screen.getByTestId('contact-phone-input-0'), '12');
    await fireEvent.press(screen.getByTestId('contact-continue-button'));

    await waitFor(() => {
      expect(screen.getByText('Enter a valid email address')).toBeTruthy();
    });
    expect(mockReplace).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('contact-email-input-0'), 'desk@glow.in');
    await fireEvent.changeText(screen.getByTestId('contact-phone-input-0'), '9876543210');
    await fireEvent.press(screen.getByTestId('contact-continue-button'));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/(onboarding)/address');
    });
  });

  it('Step 3 (AddressScreen): validates required address & India PIN code before advancing', async () => {
    await renderWithProviders(<AddressScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('registered-line1-input')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('registered-line1-input'), '12 MG Road');
    await fireEvent.changeText(screen.getByTestId('registered-city-input'), 'Bengaluru');
    await fireEvent.press(screen.getByTestId('registered-state-select'));
    await fireEvent.press(screen.getByText('Karnataka'));
    await fireEvent.changeText(screen.getByTestId('registered-postal-input'), '123');
    await fireEvent.press(screen.getByTestId('address-continue-button'));

    await waitFor(() => {
      expect(screen.getByText('Enter a valid 6-digit Indian PIN code')).toBeTruthy();
    });
    expect(mockReplace).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('registered-postal-input'), '560001');
    await fireEvent.press(screen.getByTestId('address-continue-button'));

    await waitFor(() => {
      expect(useOnboardingDraftStore.getState().draft.addresses[0]?.postalCode).toBe('560001');
      expect(mockReplace).toHaveBeenCalledWith('/(onboarding)/regional');
    });
  });

  it('Step 4 (RegionalScreen): selects currency and timezone and advances to Hours', async () => {
    await renderWithProviders(<RegionalScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('onboarding-currency-select')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('onboarding-currency-select'));
    await fireEvent.press(screen.getByText(/USD -/i));
    await fireEvent.press(screen.getByTestId('regional-continue-button'));

    await waitFor(() => {
      expect(useOnboardingDraftStore.getState().draft.settings.currencyCode).toBe('USD');
      expect(mockReplace).toHaveBeenCalledWith('/(onboarding)/hours');
    });
  });
});
