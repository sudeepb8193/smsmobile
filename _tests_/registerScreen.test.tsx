import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthSessionPayload } from '@/types';
import { SmsApiError } from '@/lib/api/errors';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { authApi, RegisterScreen } from '@/features/auth';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: jest.fn(),
    back: jest.fn(),
  }),
}));

const ORG_ONE_ID = '11111111-1111-4111-8111-111111111111';
const ORG_TWO_ID = '22222222-2222-4222-8222-222222222222';

const activeClients: QueryClient[] = [];

function renderWithProviders(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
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

const registeredSession: AuthSessionPayload = {
  accessToken: 'acc-new-1',
  refreshToken: 'ref-new-1',
  requiresProfileLinkVerification: false,
  user: {
    id: 'cust-new-1',
    displayName: 'Maya Patel',
    email: 'maya@example.com',
    organizationId: ORG_ONE_ID,
    organizationName: 'Glamour Salon & Spa',
    organizationLogo: null,
    businessType: 'salon',
    organization: { id: ORG_ONE_ID, name: 'Glamour Salon & Spa', status: 'active' },
    status: 'active',
    role: 'Customer',
    roleSlug: 'customer',
    roles: ['customer'],
    permissions: [],
    effectivePermissions: [],
  },
};

describe('RegisterScreen Customer Registration & Validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      status: 'UNAUTHENTICATED',
      user: null,
      requiresOnboarding: false,
      authError: null,
    });
  });

  afterEach(() => {
    activeClients.forEach((client) => client.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('auto-selects single organization, validates inputs, and submits strict CUSTOMER payload without role field', async () => {
    jest.spyOn(authApi, 'listPublicOrganizations').mockResolvedValue({
      organizations: [{ id: ORG_ONE_ID, name: 'Glamour Salon & Spa', slug: 'glamour' }],
    });
    const registerSpy = jest.spyOn(authApi, 'register').mockResolvedValue(registeredSession);

    await renderWithProviders(<RegisterScreen />);

    await waitFor(() => {
      expect(screen.getByText('Joining: Glamour Salon & Spa')).toBeTruthy();
    });

    // No privileged role selector exists in the public registration UI.
    expect(screen.queryByText(/Owner/i)).toBeNull();
    expect(screen.queryByText(/Super Admin/i)).toBeNull();

    await fireEvent.changeText(screen.getByTestId('register-fullname-input'), 'Maya Patel');
    await fireEvent.changeText(screen.getByTestId('register-email-input'), 'maya@example.com');
    await fireEvent.changeText(screen.getByTestId('register-phone-input'), '5551234567');
    await fireEvent.changeText(screen.getByTestId('register-password-input'), 'StrongPass!9');
    await fireEvent.changeText(
      screen.getByTestId('register-confirm-password-input'),
      'StrongPass!9',
    );
    await fireEvent.press(screen.getByTestId('register-terms-checkbox'));
    await fireEvent.press(screen.getByTestId('register-submit-button'));

    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledTimes(1);
    });

    const submittedPayload = registerSpy.mock.calls[0]?.[0];
    expect(submittedPayload).toEqual({
      organizationId: ORG_ONE_ID,
      fullName: 'Maya Patel',
      email: 'maya@example.com',
      phoneCountryCode: '+1',
      phoneNumber: '5551234567',
      password: 'StrongPass!9',
      marketingOptIn: false,
    });
    expect(submittedPayload).not.toHaveProperty('role');
    expect(submittedPayload).not.toHaveProperty('confirmPassword');
    expect(submittedPayload).not.toHaveProperty('agreeToTerms');

    await waitFor(() => {
      expect(useAuthStore.getState().status).toBe('AUTHENTICATED');
      expect(mockReplace).toHaveBeenCalledWith('/(customer)/(tabs)/home');
    });
  });

  it('rejects mismatched passwords, invalid emails, and missing terms agreement', async () => {
    jest.spyOn(authApi, 'listPublicOrganizations').mockResolvedValue({
      organizations: [{ id: ORG_ONE_ID, name: 'Glamour Salon & Spa', slug: 'glamour' }],
    });
    const registerSpy = jest.spyOn(authApi, 'register');

    await renderWithProviders(<RegisterScreen />);
    await waitFor(() => {
      expect(screen.getByText('Joining: Glamour Salon & Spa')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('register-fullname-input'), 'A');
    await fireEvent.changeText(screen.getByTestId('register-email-input'), 'invalid-email');
    await fireEvent.changeText(screen.getByTestId('register-password-input'), 'Password1!');
    await fireEvent.changeText(screen.getByTestId('register-confirm-password-input'), 'Different1!');
    await fireEvent.press(screen.getByTestId('register-submit-button'));

    await waitFor(() => {
      expect(screen.getByText('Full Name must be between 2 and 120 characters')).toBeTruthy();
      expect(screen.getByText('Please provide a valid email address')).toBeTruthy();
      expect(screen.getByText('Passwords do not match')).toBeTruthy();
      expect(
        screen.getByText('You must agree to the Terms & Conditions and Privacy Policy'),
      ).toBeTruthy();
    });
    expect(registerSpy).not.toHaveBeenCalled();
  });

  it('requires selecting an organization when multiple salons are active and renders duplicate email errors', async () => {
    jest.spyOn(authApi, 'listPublicOrganizations').mockResolvedValue({
      organizations: [
        { id: ORG_ONE_ID, name: 'Glamour Salon & Spa', slug: 'glamour' },
        { id: ORG_TWO_ID, name: 'Royal Touch Studio', slug: 'royal' },
      ],
    });
    jest.spyOn(authApi, 'register').mockRejectedValue(
      new SmsApiError({
        statusCode: 409,
        code: 'CONFLICT',
        message: 'An account with this email already exists in the selected salon',
        isNetworkError: false,
        isTimeoutError: false,
        isAuthError: false,
        isForbidden: false,
        isRateLimited: false,
      }),
    );

    await renderWithProviders(<RegisterScreen />);
    await waitFor(() => {
      expect(screen.getByTestId('register-organization-select')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('register-organization-select'));
    await fireEvent.press(screen.getByText('Royal Touch Studio'));

    await fireEvent.changeText(screen.getByTestId('register-fullname-input'), 'Maya Patel');
    await fireEvent.changeText(screen.getByTestId('register-email-input'), 'dup@example.com');
    await fireEvent.changeText(screen.getByTestId('register-password-input'), 'StrongPass!9');
    await fireEvent.changeText(
      screen.getByTestId('register-confirm-password-input'),
      'StrongPass!9',
    );
    await fireEvent.press(screen.getByTestId('register-terms-checkbox'));
    await fireEvent.press(screen.getByTestId('register-submit-button'));

    await waitFor(() => {
      expect(screen.getByTestId('register-server-error')).toBeTruthy();
      expect(
        screen.getByText('An account with this email already exists in the selected salon'),
      ).toBeTruthy();
    });
  });
});
