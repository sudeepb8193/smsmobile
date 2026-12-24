import type { ReactNode } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthenticatedUser } from '@/types';
import { apiClient } from '@/lib/api/client';
import { SmsApiError } from '@/lib/api/errors';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';
import { StaffMoreScreen } from '@/features/staff';
import {
  CustomerCreateScreen,
  CustomerDetailScreen,
  CustomerListScreen,
  CustomerMergeScreen,
  CustomerPortalProfileScreen,
  CustomerSegmentsScreen,
  SegmentDetailScreen,
  type CrmSegmentRecord,
  type CustomerLtvMetrics,
  type CustomerRecord,
} from '@/features/customers';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockRouteParams: {
  id?: string;
  segmentId?: string;
  survivingId?: string;
  mergedId?: string;
} = {
  id: 'cust-1',
  segmentId: 'seg-1',
};

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
  }),
  useLocalSearchParams: () => mockRouteParams,
  useSegments: () => ['(staff)', 'customers'],
  Redirect: () => null,
}));

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

const ORG_ID = 'org-cust-1';
const BRANCH_ID = 'branch-cust-1';
const CUST_1 = 'cust-1';
const CUST_2 = 'cust-2';
const SEG_1 = 'seg-1';

const ownerUser: AuthenticatedUser = {
  id: 'u-owner',
  email: 'owner@salon.in',
  displayName: 'Aarav Owner',
  role: 'OWNER',
  roleSlug: OFFICIAL_ROLE_SLUGS.OWNER,
  roles: ['OWNER'],
  permissions: [
    'customers.view',
    'customers.create',
    'customers.update',
    'customers.delete',
    'customers.merge',
    'customers.block',
    'customers.export',
    'customers.notes_manager_view',
    'customer_crm.metrics_view',
    'customer_crm.metrics_reconcile',
    'customer_crm.customer_update',
    'customer_crm.segments_view',
    'customer_crm.segments_create',
    'customer_crm.segments_update',
    'customer_crm.segments_delete',
    'customer_crm.segments_recalculate',
    'customer_crm.segments_members_manage',
  ],
  effectivePermissions: [],
  organizationId: ORG_ID,
  organizationName: 'Aura Salon',
  organizationLogo: null,
  businessType: 'salon',
  organization: { id: ORG_ID, name: 'Aura Salon', status: 'active' },
  status: 'active',
};

const frontDeskUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-fd',
  email: 'fd@salon.in',
  displayName: 'Riya Front Desk',
  role: 'FRONT_DESK',
  roleSlug: OFFICIAL_ROLE_SLUGS.FRONT_DESK,
  roles: ['FRONT_DESK'],
  permissions: ['customers.view', 'customers.create', 'customers.update'],
};

const serviceStaffUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-ss',
  email: 'stylist@salon.in',
  displayName: 'Kiran Stylist',
  role: 'SERVICE_STAFF',
  roleSlug: OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
  roles: ['SERVICE_STAFF'],
  permissions: ['customers.view', 'customer_crm.metrics_view'],
};

const marketingManagerUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-mm',
  email: 'marketing@salon.in',
  displayName: 'Maya Marketing',
  role: 'MARKETING_MANAGER',
  roleSlug: OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
  roles: ['MARKETING_MANAGER'],
  permissions: [
    'customers.view',
    'customer_crm.segments_view',
    'customer_crm.segments_create',
  ],
};

const superAdminUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-sa',
  email: 'sa@platform.io',
  displayName: 'Platform Admin',
  role: 'SUPER_ADMIN',
  roleSlug: OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
  roles: ['SUPER_ADMIN'],
  organizationId: null,
  organizationName: null,
  organization: null,
  permissions: ['organizations.view', 'customers.view', 'customer_crm.segments_view'],
};

const portalCustomerUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-cust',
  email: 'ananya@client.in',
  displayName: 'Ananya Sharma',
  role: 'CUSTOMER',
  roleSlug: OFFICIAL_ROLE_SLUGS.CUSTOMER,
  roles: ['CUSTOMER'],
  permissions: ['customers.customer_view', 'customer_crm.customer_update'],
};

const mockCustomer1: CustomerRecord = {
  id: CUST_1,
  customerCode: 'CUST-0001',
  fullName: 'Ananya Sharma',
  email: 'ananya@client.in',
  phoneCountryCode: '+91',
  phoneNumber: '9876543210',
  phoneNormalized: '+919876543210',
  status: 'active',
  registrationSource: 'front_desk',
  registeredBranchId: BRANCH_ID,
  registeredBranch: { id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01' },
  marketingOptIn: true,
  hasAllergies: true,
  userId: 'u-cust',
  user: { id: 'u-cust', email: 'ananya@client.in' },
  customerPreferences: {
    preferredBranchId: BRANCH_ID,
    preferredCommunicationChannel: 'whatsapp',
    languagePreference: 'en',
    marketingOptIn: true,
    marketingOptInSource: 'front_desk',
    allergyNotes: 'Avoid ammonia and PPD dye',
    patchTestOnFile: true,
  },
  customerAddresses: [
    {
      id: 'addr-1',
      addressType: 'home',
      addressLine1: '100 Feet Road, Indiranagar',
      city: 'Bengaluru',
      state: 'KA',
      postalCode: '560038',
      countryCode: 'IN',
      isPrimary: true,
    },
  ],
  customerTags: [
    { id: 'tag-1', tagName: 'VIP', tagColor: '#8B5CF6' },
  ],
  customerTagAssignments: [
    { id: 'ta-1', tag: { id: 'tag-1', name: 'VIP', colorHex: '#8B5CF6' } },
  ],
};

const mockCustomer2: CustomerRecord = {
  ...mockCustomer1,
  id: CUST_2,
  customerCode: 'CUST-0002',
  fullName: 'Ananya S (Duplicate)',
  email: 'ananya.dup@client.in',
  phoneNumber: '9876500000',
  userId: null,
  user: null,
  customerPreferences: {
    marketingOptIn: false,
    allergyNotes: 'Latex glove sensitivity',
  },
};

const mockMetrics: CustomerLtvMetrics = {
  totalSpendAmount: 14500,
  grossSpendAmount: 16000,
  totalRefundedAmount: 1500,
  averageTicketAmount: 3625,
  settledFinancialTxCount: 4,
  activePaidTxCount: 4,
  totalVisits: 6,
  lastVisitDate: '2026-12-10',
  isVerified: false,
  pendingQuarantineCount: 1,
  currencyCode: 'INR',
  currencyDecimalPlaces: 0,
};

const mockSegment: CrmSegmentRecord = {
  id: SEG_1,
  name: 'Festive Package VIPs',
  description: 'High-spend package clients',
  segmentType: 'dynamic_rule',
  status: 'active',
  isSystemSegment: false,
  needsReview: false,
  computedSize: 42,
  marketableSize: 38,
  ruleCriteria: {
    version: 1,
    logic: 'AND',
    conditions: [{ field: 'totalSpendAmount', operator: 'gte', value: 5000 }],
  },
};

const activeClients: QueryClient[] = [];

async function seedAuth(
  user: AuthenticatedUser,
  options: { orgSelected?: boolean; branchSelected?: boolean } = {},
) {
  await act(async () => {
    useAuthStore.setState({
      status: 'AUTHENTICATED',
      user,
      authError: null,
      requiresOnboarding: false,
      requiresProfileLinkVerification: false,
    });

    useBranchStore.setState({
      availableOrganizations: user.organization
        ? [user.organization]
        : [{ id: ORG_ID, name: 'Aura Salon', status: 'active' }],
      selectedOrganization:
        options.orgSelected === false ? null : user.organization ?? null,
      availableBranches: [
        { id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01' },
      ],
      selectedBranch:
        options.branchSelected === false
          ? null
          : { id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01' },
    });
  });
}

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

describe('Modules 15–16 — Customers & CRM Mobile Suite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteParams = { id: CUST_1, segmentId: SEG_1 };

    jest.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url.startsWith('/branches')) {
        return {
          items: [{ id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01' }],
        };
      }
      if (url.startsWith('/service-packages/lookup/staff')) {
        return { items: [{ id: 'st-1', fullName: 'Rekha Stylist' }] };
      }
      if (url.startsWith('/services')) {
        return { items: [{ id: 'svc-1', name: 'Keratin Spa', baseDurationMinutes: 60 }] };
      }
      if (url.startsWith('/customers/duplicate-check')) {
        return { exactMatches: [], fuzzyPhoneWarnings: [] };
      }
      if (url.startsWith('/customers/tags/suggestions')) {
        return { items: [{ id: 'tag-2', name: 'Bridal' }] };
      }
      if (url.includes('/merge-preview/')) {
        return {
          canMerge: true,
          blockingReasons: [],
          surviving: mockCustomer1,
          merged: mockCustomer2,
        };
      }
      if (url.includes(`/customers/${CUST_1}/timeline`)) {
        return {
          items: [
            {
              id: 'ev-1',
              eventType: 'package_purchased',
              eventSummary: 'Purchased Bridal Glow Package',
              eventAmount: 8500,
              currencyCode: 'INR',
              currencyDecimalPlaces: 0,
              occurredAt: '2026-12-15T10:00:00.000Z',
              canExpand: false,
            },
          ],
          hasMore: false,
          summaryCounts: { packages: 1 },
        };
      }
      if (url.includes(`/customers/${CUST_1}/favorites`)) {
        return {
          services: [
            {
              id: 'fav-1',
              favoriteType: 'service',
              source: 'manual',
              service: { id: 'svc-1', name: 'Keratin Spa', baseDurationMinutes: 60 },
            },
          ],
          staff: [],
          suggestions: [],
        };
      }
      if (url.includes(`/customers/${CUST_1}/metrics`)) {
        return mockMetrics;
      }
      if (url.includes(`/customers/${CUST_1}/notes`)) {
        return {
          items: [
            {
              id: 'note-1',
              noteText: 'Prefers ammonia-free root touchup',
              visibility: 'all_staff',
              createdAt: '2026-12-12T09:00:00.000Z',
              createdByUser: { id: 'u-fd', displayName: 'Riya Front Desk' },
            },
          ],
          pagination: { currentPage: 1, pageSize: 30, totalRecords: 1, totalPages: 1 },
        };
      }
      if (url.startsWith(`/customers/${CUST_1}`)) {
        return mockCustomer1;
      }
      if (url.startsWith('/customers')) {
        return {
          items: [mockCustomer1, mockCustomer2],
          summary: { total: 2, active: 2, optedIn: 1 },
          pagination: {
            currentPage: 1,
            pageSize: 10,
            totalRecords: 2,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        };
      }
      if (url.startsWith(`/crm/segments/${SEG_1}/members`)) {
        return {
          items: [{ addedAt: '2026-12-01T00:00:00.000Z', customer: mockCustomer1 }],
          pagination: { currentPage: 1, pageSize: 10, totalRecords: 1, totalPages: 1 },
        };
      }
      if (url.startsWith(`/crm/segments/${SEG_1}`)) {
        return mockSegment;
      }
      if (url.startsWith('/crm/segments')) {
        return {
          items: [mockSegment],
          pagination: { currentPage: 1, pageSize: 10, totalRecords: 1, totalPages: 1 },
        };
      }
      if (url.startsWith('/crm/quarantine/refunds')) {
        return {
          items: [
            {
              id: 'quar-1',
              detectedIssue: 'Missing refund reversal ledger reference',
              purchase: {
                packageNameSnapshot: 'Bridal Package',
                pricePaidAmount: 5000,
                customer: { id: CUST_1, fullName: 'Ananya Sharma' },
              },
            },
          ],
          pagination: { currentPage: 1, pageSize: 10, totalRecords: 1, totalPages: 1 },
        };
      }
      if (url.startsWith('/customer-portal/profile')) {
        return {
          profile: mockCustomer1,
          branches: [{ id: BRANCH_ID, name: 'Indiranagar Flagship' }],
        };
      }
      if (url.startsWith('/customer-portal/crm/summary')) {
        return {
          activePackagesCount: 2,
          favoritesCount: 1,
          totalSpendAmount: 14500,
          currencyCode: 'INR',
          currencyDecimalPlaces: 0,
        };
      }
      if (url.startsWith('/customer-portal/crm/favorites/targets')) {
        return {
          services: [{ id: 'svc-1', name: 'Keratin Spa', baseDurationMinutes: 60 }],
          staff: [{ id: 'st-1', fullName: 'Rekha Stylist' }],
        };
      }
      if (url.startsWith('/customer-portal/crm/favorites')) {
        return { services: [], staff: [], suggestions: [] };
      }
      if (url.startsWith('/customer-portal/crm/timeline')) {
        return { items: [], hasMore: false };
      }
      return { items: [] };
    });

    jest.spyOn(apiClient, 'post').mockResolvedValue({ id: 'created-id' });
    jest.spyOn(apiClient, 'patch').mockResolvedValue({ id: CUST_1 });
    jest.spyOn(apiClient, 'put').mockResolvedValue({});
    jest.spyOn(apiClient, 'delete').mockResolvedValue({});
  });

  afterEach(() => {
    for (const qc of activeClients) {
      qc.clear();
    }
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('enforces RBAC route gates across customer screens', async () => {
    await seedAuth(portalCustomerUser);
    await renderWithProviders(<CustomerListScreen />);
    expect(screen.getByText('Permission Required')).toBeTruthy();

    await seedAuth(frontDeskUser);
    await renderWithProviders(<CustomerMergeScreen />);
    expect(screen.getByText('Permission Required')).toBeTruthy();

    await renderWithProviders(<CustomerSegmentsScreen />);
    expect(screen.getByText('Permission Required')).toBeTruthy();

    await seedAuth(marketingManagerUser);
    await renderWithProviders(<CustomerSegmentsScreen />);
    expect(await screen.findByText('Festive Package VIPs')).toBeTruthy();
  });

  it('prompts Super Admin to pick organization when none is selected', async () => {
    await seedAuth(superAdminUser, { orgSelected: false, branchSelected: false });
    await renderWithProviders(<CustomerListScreen />);
    expect(await screen.findByText('Select Salon Organization')).toBeTruthy();
  });

  it('renders StaffMoreScreen shortcuts for Customers & Segments cleanly', async () => {
    await seedAuth(ownerUser);
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.getByTestId('more-customers-button')).toBeTruthy();
    expect(screen.getByTestId('more-customer-segments-button')).toBeTruthy();
  });

  it('renders CustomerListScreen infinite directory, Quick Add modal & Archive dialog', async () => {
    await seedAuth(ownerUser);
    await renderWithProviders(<CustomerListScreen />);

    expect(await screen.findByText('Ananya Sharma')).toBeTruthy();
    expect(screen.getByText('Ananya S (Duplicate)')).toBeTruthy();
    expect(screen.getByTestId('customers-segments-button')).toBeTruthy();
    expect(screen.getByTestId('customers-merge-button')).toBeTruthy();
    expect(screen.getByTestId('customers-export-button')).toBeTruthy();

    // Open Quick Add Modal & submit
    await fireEvent.press(screen.getByTestId('customers-quick-add-button'));
    expect(screen.getByText('Quick-Add Walk-In Customer')).toBeTruthy();

    await fireEvent.changeText(
      screen.getByTestId('quick-add-fullname-input'),
      'Kavya Nair',
    );
    await fireEvent.changeText(
      screen.getByTestId('quick-add-phone-input'),
      '9888877777',
    );
    await fireEvent.press(screen.getByTestId('quick-add-submit-btn'));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/customers/quick-add',
        expect.objectContaining({
          fullName: 'Kavya Nair',
          phoneNumber: '9888877777',
        }),
        expect.any(Object),
      );
    });

    // Open action sheet -> Archive Customer red confirmation
    await fireEvent.press(screen.getByTestId(`customer-menu-${CUST_1}`));
    await fireEvent.press(await screen.findByText('Archive Customer'));
    expect(screen.getByText('Archive Customer Profile?')).toBeTruthy();
    await fireEvent.press(screen.getByText('Archive Profile'));

    await waitFor(() => {
      expect(apiClient.delete).toHaveBeenCalledWith(
        `/customers/${CUST_1}`,
        expect.any(Object),
      );
    });
  });

  it('validates and submits CustomerCreateScreen form cleanly', async () => {
    await seedAuth(frontDeskUser);
    await renderWithProviders(<CustomerCreateScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('create-customer-submit')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('create-customer-submit'));
    expect(await screen.findByText('Full name is required')).toBeTruthy();

    await fireEvent.changeText(
      screen.getByTestId('create-customer-fullname'),
      'Meera Joshi',
    );
    await fireEvent.changeText(
      screen.getByTestId('create-customer-email'),
      'meera@client.in',
    );
    await fireEvent.press(screen.getByTestId('create-customer-submit'));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/customers',
        expect.objectContaining({
          fullName: 'Meera Joshi',
          email: 'meera@client.in',
          registrationSource: 'walk_in',
          marketingOptIn: false,
          patchTestOnFile: false,
        }),
        expect.any(Object),
      );
    });
  });

  it('renders CustomerDetailScreen allergy banner, LTV strip & tabs, and hides LTV from SERVICE_STAFF', async () => {
    await seedAuth(ownerUser);
    await renderWithProviders(<CustomerDetailScreen />);

    expect(await screen.findByTestId('customer-allergy-banner')).toBeTruthy();
    expect(screen.getByText(/Avoid ammonia and PPD dye/)).toBeTruthy();
    expect(screen.getByText('UNVERIFIED_QUARANTINED_REFUND')).toBeTruthy();
    expect(screen.getByText('VIP')).toBeTruthy();

    // Switch to Timeline tab
    await fireEvent.press(screen.getByText('Timeline'));
    expect(
      await screen.findByText('Purchased Bridal Glow Package'),
    ).toBeTruthy();

    // Switch to Favorites tab
    await fireEvent.press(screen.getByText('Favorites'));
    expect(await screen.findByText('Keratin Spa')).toBeTruthy();

    // Switch to Notes tab
    await fireEvent.press(screen.getByText('Notes'));
    expect(
      await screen.findByText('Prefers ammonia-free root touchup'),
    ).toBeTruthy();

    // SERVICE_STAFF should still see allergy safety alert, but NOT financial LTV strip
    await seedAuth(serviceStaffUser);
    await renderWithProviders(<CustomerDetailScreen />);
    expect(await screen.findByTestId('customer-allergy-banner')).toBeTruthy();
    expect(screen.queryByText('Net Lifetime Spend')).toBeNull();
  });

  it('renders CustomerMergeScreen preview and executes atomic merge', async () => {
    mockRouteParams = {
      id: CUST_1,
      segmentId: SEG_1,
      survivingId: CUST_1,
      mergedId: CUST_2,
    };
    await seedAuth(ownerUser);
    await renderWithProviders(<CustomerMergeScreen />);

    expect(
      await screen.findByText(`Surviving Profile: ${mockCustomer1.fullName}`),
    ).toBeTruthy();
    expect(
      screen.getByText(`Absorbed Duplicate: ${mockCustomer2.fullName}`),
    ).toBeTruthy();

    await fireEvent.press(screen.getByTestId('execute-merge-button'));
    expect(
      await screen.findByText('Confirm Customer Profile Merge?'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText('Confirm Merge'));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/customers/merge',
        expect.objectContaining({
          survivingCustomerId: CUST_1,
          mergedCustomerId: CUST_2,
        }),
        expect.any(Object),
      );
    });
  });

  it('renders CustomerSegmentsScreen, quarantine alert & SegmentDetailScreen', async () => {
    await seedAuth(ownerUser);
    await renderWithProviders(<CustomerSegmentsScreen />);

    expect(await screen.findByText('Festive Package VIPs')).toBeTruthy();
    expect(
      screen.getByText(/Pending M12 Refund Quarantine \(1\)/),
    ).toBeTruthy();

    await renderWithProviders(<SegmentDetailScreen />);
    expect(await screen.findByText('Festive Package VIPs')).toBeTruthy();
    expect(await screen.findByText('Ananya Sharma')).toBeTruthy();
  });

  it('renders CustomerPortalProfileScreen and handles PORTAL_CUSTOMER_NOT_LINKED gracefully', async () => {
    await seedAuth(portalCustomerUser);
    await renderWithProviders(<CustomerPortalProfileScreen />);

    expect(await screen.findByDisplayValue('Ananya Sharma')).toBeTruthy();
    expect(screen.getByText('My Saved Addresses (1)')).toBeTruthy();
    expect(screen.getByTestId('customer-customize-theme-btn')).toBeTruthy();

    // Unlinked portal customer error state
    jest.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url.startsWith('/customer-portal/profile')) {
        throw new SmsApiError({
          message: 'Profile not linked',
          statusCode: 404,
          code: 'PORTAL_CUSTOMER_NOT_LINKED',
          isNetworkError: false,
          isTimeoutError: false,
          isAuthError: false,
          isForbidden: false,
          isRateLimited: false,
        });
      }
      return {};
    });

    await renderWithProviders(<CustomerPortalProfileScreen />);
    expect(
      await screen.findByText('Link Your Existing Salon Profile'),
    ).toBeTruthy();
  });
});
