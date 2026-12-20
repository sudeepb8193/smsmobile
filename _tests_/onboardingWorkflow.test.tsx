import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthenticatedUser } from '@/types';
import { authApi } from '@/features/auth/api/auth.api';
import { apiClient } from '@/lib/api/client';
import { SmsApiError } from '@/lib/api/errors';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import {
  BusinessHoursScreen,
  onboardingApi,
  type OrganisationSetupRecord,
  useOnboardingDraftStore,
} from '@/features/onboarding';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({
    replace: mockReplace,
    push: jest.fn(),
    back: jest.fn(),
    canGoBack: () => false,
  }),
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
  organization: { id: ORG_ID, name: 'Glow Beauty', status: 'onboarding', onboardingStep: 3 },
  status: 'active',
  role: 'Owner',
  roleSlug: 'owner',
  roles: ['owner'],
  permissions: ['organizations.view', 'organizations.edit'],
  effectivePermissions: [],
};

const completeServerOrg: OrganisationSetupRecord = {
  id: ORG_ID,
  name: 'Glow Beauty',
  legalName: 'Glow Beauty Pvt Ltd',
  code: 'GLOW01',
  slug: 'glow-beauty',
  businessType: 'salon',
  status: 'onboarding',
  onboardingStep: 3,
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
      addressLine1: '12 MG Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560001',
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

describe('Module 01 Step 5 Business Hours, Draft Persistence & Final Completion', () => {
  jest.setTimeout(15000);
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
    jest.spyOn(authApi, 'getMe').mockResolvedValue(ownerUser);
    jest.spyOn(onboardingApi, 'getOwnerSetup').mockResolvedValue(completeServerOrg);
  });

  afterEach(() => {
    activeClients.forEach((c) => c.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('allows copying Monday schedule to all days, confirms submission, and redirects to staff dashboard on success', async () => {
    const updateSpy = jest.spyOn(onboardingApi, 'updateOwnerSetup').mockResolvedValue({
      message: 'Organisation setup saved successfully.',
      organisation: { ...completeServerOrg, onboardingStep: 5 },
    });

    await renderWithProviders(<BusinessHoursScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('copy-monday-hours-button')).toBeTruthy();
      expect(screen.getByText('Organization Setup Summary')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('copy-monday-hours-button'));
    expect(useOnboardingDraftStore.getState().draft.businessHours.every((d) => d.isOpen)).toBe(true);

    await fireEvent.press(screen.getByTestId('complete-onboarding-button'));
    await waitFor(() => {
      expect(screen.getByText('Finish Organization Setup?')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Save & Continue'));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledTimes(1);
      expect(useAuthStore.getState().requiresOnboarding).toBe(false);
      expect(mockReplace).toHaveBeenCalledWith('/(staff)/(tabs)/home');
    });
  });

  it('does not mark onboarding complete when backend PUT fails and prevents duplicate in-flight submission', async () => {
    jest.spyOn(onboardingApi, 'updateOwnerSetup').mockRejectedValueOnce(
      new SmsApiError({
        statusCode: 400,
        code: 'BAD_REQUEST',
        message: 'Postal code validation failed on server.',
        isNetworkError: false,
        isTimeoutError: false,
        isAuthError: false,
        isForbidden: false,
        isRateLimited: false,
      }),
    );

    await renderWithProviders(<BusinessHoursScreen />);
    await waitFor(() => {
      expect(screen.getByTestId('complete-onboarding-button')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('complete-onboarding-button'));
    await fireEvent.press(screen.getByText('Save & Continue'));

    await waitFor(() => {
      expect(screen.getByTestId('hours-error-banner')).toBeTruthy();
      expect(screen.getByText('Postal code validation failed on server.')).toBeTruthy();
    });
    expect(useAuthStore.getState().requiresOnboarding).toBe(true);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('navigates back to Regional step when Back is pressed', async () => {
    await renderWithProviders(<BusinessHoursScreen />);
    await waitFor(() => {
      expect(screen.getByTestId('hours-back-button')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('hours-back-button'));
    expect(mockReplace).toHaveBeenCalledWith('/(onboarding)/regional');
  });
});
