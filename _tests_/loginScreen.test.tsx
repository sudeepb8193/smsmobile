import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthSessionPayload } from '@/types';
import { SmsApiError } from '@/lib/api/errors';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { authApi, LoginScreen } from '@/features/auth';

const mockReplace = jest.fn();
const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: ReactNode }) => children,
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: jest.fn(),
  }),
}));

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

const customerSession: AuthSessionPayload = {
  accessToken: 'acc-customer-1',
  refreshToken: 'ref-customer-1',
  user: {
    id: 'cust-1',
    displayName: 'Sarah Customer',
    email: 'sarah@example.com',
    organizationId: '11111111-1111-4111-8111-111111111111',
    organizationName: 'Glamour Salon',
    organizationLogo: null,
    businessType: 'salon',
    organization: {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Glamour Salon',
      status: 'active',
    },
    status: 'active',
    role: 'Customer',
    roleSlug: 'customer',
    roles: ['customer'],
    permissions: [],
    effectivePermissions: [],
  },
};

describe('LoginScreen Integration & Validation', () => {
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

  it('shows validation errors when submitting empty or invalid credentials', async () => {
    const loginSpy = jest.spyOn(authApi, 'login');
    await renderWithProviders(<LoginScreen />);

    await fireEvent.press(screen.getByTestId('login-submit-button'));
    await waitFor(() => {
      expect(screen.getByText('Email is required')).toBeTruthy();
      expect(screen.getByText('Password is required')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('login-email-input'), 'not-an-email');
    await fireEvent.press(screen.getByTestId('login-submit-button'));
    await waitFor(() => {
      expect(screen.getByText('Please provide a valid email address')).toBeTruthy();
    });

    expect(loginSpy).not.toHaveBeenCalled();
  });

  it('toggles password visibility via eye icon button', async () => {
    await renderWithProviders(<LoginScreen />);

    expect(screen.getByTestId('login-password-input').props.secureTextEntry).toBe(true);

    await fireEvent.press(screen.getByLabelText('Show password'));
    expect(screen.getByTestId('login-password-input').props.secureTextEntry).toBe(false);

    await fireEvent.press(screen.getByLabelText('Hide password'));
    expect(screen.getByTestId('login-password-input').props.secureTextEntry).toBe(true);
  });

  it('authenticates valid credentials, shows loading state, and navigates to customer portal', async () => {
    let resolveLogin!: (value: AuthSessionPayload) => void;
    const loginPromise = new Promise<AuthSessionPayload>((resolve) => {
      resolveLogin = resolve;
    });
    const loginSpy = jest.spyOn(authApi, 'login').mockReturnValue(loginPromise);

    await renderWithProviders(<LoginScreen />);

    await fireEvent.changeText(screen.getByTestId('login-email-input'), 'sarah@example.com');
    await fireEvent.changeText(screen.getByTestId('login-password-input'), 'Secret@123');
    await fireEvent.press(screen.getByTestId('login-submit-button'));

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith({
        email: 'sarah@example.com',
        password: 'Secret@123',
      });
      expect(screen.getByTestId('login-submit-button').props.accessibilityState).toMatchObject({
        busy: true,
        disabled: true,
      });
    });

    await act(async () => {
      resolveLogin(customerSession);
    });

    await waitFor(() => {
      expect(useAuthStore.getState().status).toBe('AUTHENTICATED');
      expect(useAuthStore.getState().user?.email).toBe('sarah@example.com');
      expect(mockReplace).toHaveBeenCalledWith('/(customer)/(tabs)/home');
    });
  });

  it('displays standardized backend error banner when credentials are invalid', async () => {
    jest.spyOn(authApi, 'login').mockRejectedValue(
      new SmsApiError({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
        isNetworkError: false,
        isTimeoutError: false,
        isAuthError: true,
        isForbidden: false,
        isRateLimited: false,
      }),
    );

    await renderWithProviders(<LoginScreen />);

    await fireEvent.changeText(screen.getByTestId('login-email-input'), 'wrong@example.com');
    await fireEvent.changeText(screen.getByTestId('login-password-input'), 'BadPassword1');
    await fireEvent.press(screen.getByTestId('login-submit-button'));

    await waitFor(() => {
      expect(screen.getByTestId('login-server-error')).toBeTruthy();
      expect(screen.getByText('Invalid email or password')).toBeTruthy();
    });
    expect(useAuthStore.getState().status).toBe('UNAUTHENTICATED');
  });
});
