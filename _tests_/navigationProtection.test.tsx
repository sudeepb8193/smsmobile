import { Text } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthenticatedUser } from '@/types';
import { canAccessRoute, isCustomerUser, isStaffPortalUser } from '@/lib/permissions';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import {
  CustomerProtectedGate,
  OnboardingProtectedGate,
  resolveAuthenticatedHomeHref,
  RoutePermissionGate,
  StaffProtectedGate,
} from '@/features/auth';

const mockReplace = jest.fn();
let mockSearchParams: Record<string, string> = {};

jest.mock('expo-router', () => {
  const actualReact = jest.requireActual<typeof import('react')>('react');
  const { Text: RNText } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    Redirect: ({ href }: { href: string }) =>
      actualReact.createElement(RNText, { testID: 'redirect-target' }, href),
    useLocalSearchParams: () => mockSearchParams,
    useRouter: () => ({
      replace: mockReplace,
      push: jest.fn(),
      back: jest.fn(),
    }),
  };
});

const makeUser = (overrides: Partial<AuthenticatedUser>): AuthenticatedUser => ({
  id: 'u-1',
  displayName: 'Test User',
  email: 'test@salonflow.test',
  organizationId: 'org-1',
  organizationName: 'SalonFlow',
  organizationLogo: null,
  businessType: 'salon',
  organization: { id: 'org-1', name: 'SalonFlow' },
  status: 'active',
  role: 'Customer',
  roleSlug: 'customer',
  roles: ['customer'],
  permissions: [],
  effectivePermissions: [],
  ...overrides,
});

describe('Navigation Protection, Onboarding & RBAC Route Guards', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearchParams = {};
    useAuthStore.setState({
      status: 'UNAUTHENTICATED',
      user: null,
      requiresOnboarding: false,
      authError: null,
    });
  });

  it('separates Customer and Staff portal role routing strictly', () => {
    const customer = makeUser({ role: 'Customer', roleSlug: 'customer', roles: ['customer'] });
    const stylist = makeUser({
      role: 'Service Staff',
      roleSlug: 'service-staff',
      roles: ['service-staff'],
    });
    const owner = makeUser({ role: 'Owner', roleSlug: 'owner', roles: ['owner'] });

    expect(isCustomerUser(customer)).toBe(true);
    expect(isStaffPortalUser(customer)).toBe(false);

    expect(isCustomerUser(stylist)).toBe(false);
    expect(isStaffPortalUser(stylist)).toBe(true);

    expect(isCustomerUser(owner)).toBe(false);
    expect(isStaffPortalUser(owner)).toBe(true);
  });

  it('routes Customer, Staff, Owner onboarding, and unknown roles to the exact portal path', () => {
    expect(
      resolveAuthenticatedHomeHref({
        isCustomerUser: true,
        isStaffUser: false,
        requiresOnboarding: false,
      }),
    ).toBe('/(customer)/(tabs)/home');

    expect(
      resolveAuthenticatedHomeHref({
        isCustomerUser: false,
        isStaffUser: true,
        requiresOnboarding: true,
      }),
    ).toBe('/(onboarding)/business');

    expect(
      resolveAuthenticatedHomeHref({
        isCustomerUser: false,
        isStaffUser: true,
        requiresOnboarding: false,
      }),
    ).toBe('/(staff)/(tabs)/home');

    expect(
      resolveAuthenticatedHomeHref({
        isCustomerUser: false,
        isStaffUser: false,
        requiresOnboarding: false,
      }),
    ).toBe('/unauthorized');
  });

  it('renders BrandedSplash with SMS branding while INITIALIZING', async () => {
    await act(async () => {
      useAuthStore.setState({ status: 'INITIALIZING', user: null });
    });

    await render(
      <SafeAreaProvider>
        <SmsThemeProvider>
          <CustomerProtectedGate>
            <Text>Customer Protected Screen</Text>
          </CustomerProtectedGate>
        </SmsThemeProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByTestId('branded-splash')).toBeTruthy();
    expect(screen.getByText('SMS')).toBeTruthy();
    expect(screen.getByText('Salon Management System')).toBeTruthy();
    expect(screen.getByText('Look Good • Feel Great')).toBeTruthy();
    expect(screen.queryByText('Customer Protected Screen')).toBeNull();
  });

  it('redirects UNAUTHENTICATED and SESSION_EXPIRED states back to login', async () => {
    useAuthStore.setState({ status: 'UNAUTHENTICATED', user: null });
    await render(
      <CustomerProtectedGate>
        <Text>Customer Protected Screen</Text>
      </CustomerProtectedGate>,
    );
    expect(screen.getByTestId('redirect-target').props.children).toBe('/(auth)/login');
    expect(screen.queryByText('Customer Protected Screen')).toBeNull();

    await act(async () => {
      useAuthStore.setState({ status: 'SESSION_EXPIRED', user: null });
    });
    await render(
      <StaffProtectedGate>
        <Text>Staff Protected Screen</Text>
      </StaffProtectedGate>,
    );
    expect(screen.getByTestId('redirect-target').props.children).toBe('/(auth)/login');
    expect(screen.queryByText('Staff Protected Screen')).toBeNull();
  });

  it('blocks customers from staff portal and staff from customer portal', async () => {
    const customer = makeUser({ role: 'Customer', roleSlug: 'customer', roles: ['customer'] });
    useAuthStore.setState({ status: 'AUTHENTICATED', user: customer });

    await render(
      <StaffProtectedGate>
        <Text>Staff Portal</Text>
      </StaffProtectedGate>,
    );
    expect(screen.getByTestId('redirect-target').props.children).toBe('/unauthorized');

    const staff = makeUser({
      role: 'Front Desk',
      roleSlug: 'front-desk',
      roles: ['front-desk'],
    });
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: staff });
    });

    await render(
      <CustomerProtectedGate>
        <Text>Customer Portal</Text>
      </CustomerProtectedGate>,
    );
    expect(screen.getByTestId('redirect-target').props.children).toBe('/unauthorized');
  });

  it('enforces permission and role policies via canAccessRoute', () => {
    const frontDesk = makeUser({
      role: 'Front Desk',
      roleSlug: 'front-desk',
      roles: ['front-desk'],
      permissions: ['appointments.view', 'customers.view'],
    });

    expect(canAccessRoute(frontDesk, { requiredPermission: 'appointments.view' })).toBe(true);
    expect(canAccessRoute(frontDesk, { requiredPermission: 'finance.view' })).toBe(false);
    expect(
      canAccessRoute(frontDesk, { requiredAnyPermissions: ['finance.view', 'customers.view'] }),
    ).toBe(true);
  });

  it('renders Permission Required screen when user lacks required route permission', async () => {
    const frontDesk = makeUser({
      role: 'Front Desk',
      roleSlug: 'front-desk',
      roles: ['front-desk'],
      permissions: ['appointments.view'],
    });

    useAuthStore.setState({ status: 'AUTHENTICATED', user: frontDesk });

    await render(
      <RoutePermissionGate policy={{ requiredPermission: 'finance.view' }}>
        <Text>Protected Finance View</Text>
      </RoutePermissionGate>,
    );

    expect(screen.queryByText('Protected Finance View')).toBeNull();
    expect(screen.getByText('Permission Required')).toBeTruthy();
    expect(screen.getByText('FORBIDDEN')).toBeTruthy();

    await act(async () => {
      useAuthStore.setState({
        status: 'AUTHENTICATED',
        user: { ...frontDesk, permissions: ['finance.view'] },
      });
    });

    await render(
      <RoutePermissionGate policy={{ requiredPermission: 'finance.view' }}>
        <Text>Protected Finance View</Text>
      </RoutePermissionGate>,
    );

    expect(screen.getByText('Protected Finance View')).toBeTruthy();
  });

  it('restricts OnboardingProtectedGate to onboarding Owners, Super Admins, or explicit ?mode=edit', async () => {
    const branchManager = makeUser({
      role: 'Branch Manager',
      roleSlug: 'branch-manager',
      roles: ['branch-manager'],
      permissions: ['branches.view'],
    });
    await act(async () => {
      useAuthStore.setState({
        status: 'AUTHENTICATED',
        user: branchManager,
        requiresOnboarding: true,
      });
    });
    await render(
      <OnboardingProtectedGate>
        <Text>Onboarding Wizard</Text>
      </OnboardingProtectedGate>,
    );
    expect(screen.getByTestId('redirect-target').props.children).toBe('/unauthorized');

    const completedOwner = makeUser({
      role: 'Owner',
      roleSlug: 'owner',
      roles: ['owner'],
    });
    await act(async () => {
      useAuthStore.setState({
        status: 'AUTHENTICATED',
        user: completedOwner,
        requiresOnboarding: false,
      });
    });
    await render(
      <OnboardingProtectedGate>
        <Text>Onboarding Wizard</Text>
      </OnboardingProtectedGate>,
    );
    expect(screen.getByTestId('redirect-target').props.children).toBe('/(staff)/(tabs)/home');

    mockSearchParams = { mode: 'edit' };
    await render(
      <OnboardingProtectedGate>
        <Text>Onboarding Wizard</Text>
      </OnboardingProtectedGate>,
    );
    expect(screen.getByText('Onboarding Wizard')).toBeTruthy();
  });
});
