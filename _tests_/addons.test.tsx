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
  AddonDetailScreen,
  AddonListScreen,
  addonsApi,
  slugifyAddonName,
  validateAddonCommission,
  validateAddonDuration,
  validateAddonPrice,
  type AddonBranchAvailabilityResponse,
  type AddonCommissionResponse,
  type AddonDetailRecord,
  type AddonRecord,
  type AddonServiceMappingsResponse,
} from '@/features/addons';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockRouteParams: { id?: string; tab?: string } = { id: 'addon-1' };

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
  }),
  useLocalSearchParams: () => mockRouteParams,
  useSegments: () => ['(staff)', 'addons'],
  Redirect: () => null,
}));

const ORG_ID = 'org-addon-1';
const BRANCH_MAIN = 'branch-main-1';
const BRANCH_WEST = 'branch-west-2';
const ADDON_1 = 'addon-1';
const SVC_1 = 'svc-haircut-1';

const ownerUser: AuthenticatedUser = {
  id: 'u-owner-1',
  email: 'owner@salon.in',
  displayName: 'Aarav Owner',
  role: 'OWNER',
  roleSlug: OFFICIAL_ROLE_SLUGS.OWNER,
  roles: ['OWNER'],
  permissions: [
    'addons.view',
    'addons.create',
    'addons.edit',
    'addons.delete',
    'addons.branch_availability',
    'addons.commission',
  ],
  effectivePermissions: [],
  organizationId: ORG_ID,
  organizationName: 'Aura Salon',
  organizationLogo: null,
  businessType: 'salon',
  organization: { id: ORG_ID, name: 'Aura Salon', status: 'active' },
  status: 'active',
};

const superAdminUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-sa-1',
  email: 'sa@platform.io',
  displayName: 'Platform Admin',
  role: 'SUPER_ADMIN',
  roleSlug: OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
  roles: ['SUPER_ADMIN'],
  permissions: ['organizations.view'],
};

const branchManagerUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-bm-1',
  email: 'bm@salon.in',
  displayName: 'Mira Branch Manager',
  role: 'BRANCH_MANAGER',
  roleSlug: OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
  roles: ['BRANCH_MANAGER'],
  permissions: ['addons.view', 'addons.branch_availability'],
  effectivePermissions: [
    {
      permissionKey: 'addons.branch_availability',
      moduleCode: 'addons',
      action: 'branch_availability',
      label: 'Branch Availability',
      scope: 'restricted_branches',
      allowedBranchIds: [BRANCH_MAIN],
      isAllBranches: false,
    },
  ],
};

const customerUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-cust-1',
  email: 'priya@client.in',
  displayName: 'Priya Client',
  role: 'CUSTOMER',
  roleSlug: OFFICIAL_ROLE_SLUGS.CUSTOMER,
  roles: ['CUSTOMER'],
  permissions: ['service_packages.customer_view'],
};

const mockAddon1: AddonRecord = {
  id: ADDON_1,
  organizationId: ORG_ID,
  addonType: 'service_addon',
  name: 'Scalp Massage Boost',
  slug: 'scalp-massage-boost',
  description: 'Relaxing rosemary oil scalp massage',
  imageUrl: null,
  priceAmount: 350,
  durationMinutes: 15,
  linkedProductId: null,
  linkedProduct: null,
  hasDiscontinuedProductWarning: false,
  onlineBookingEnabled: true,
  status: 'active',
  isUniversalServiceMapping: true,
  serviceMappingsCount: 0,
  hasBranchRestrictions: false,
  branchRestrictionsCount: 0,
  commissionSummary: {
    isCommissionEligible: true,
    commissionType: 'percentage',
    commissionValue: 15,
  },
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const mockAddonDetail: AddonDetailRecord = {
  ...mockAddon1,
  organizationId: ORG_ID,
  discontinuedProductWarning: null,
  productCatalogAvailable: false,
  createdBy: { id: 'u-owner-1', displayName: 'Aarav Owner' },
  commissionConfigured: true,
  commissionDefaults: {
    id: 'comm-1',
    isCommissionEligible: true,
    commissionType: 'percentage',
    commissionValue: 15,
    effectiveFrom: '2026-12-01',
    effectiveTo: null,
  },
};

const mockMappingsResponse: AddonServiceMappingsResponse = {
  addonId: ADDON_1,
  addonName: 'Scalp Massage Boost',
  isUniversal: false,
  totalMappings: 1,
  items: [
    {
      id: 'map-1',
      addonId: ADDON_1,
      serviceId: SVC_1,
      isRecommended: true,
      createdAt: '2026-12-01T10:00:00.000Z',
      service: {
        id: SVC_1,
        name: 'Luxury Haircut',
        slug: 'luxury-haircut',
        status: 'active',
        basePriceAmount: 1500,
        baseDurationMinutes: 60,
        categoryName: 'Hair',
      },
    },
  ],
};

const mockBranchAvailability: AddonBranchAvailabilityResponse = {
  addonId: ADDON_1,
  addonName: 'Scalp Massage Boost',
  addonType: 'service_addon',
  linkedProductId: null,
  isStockSyncApplicable: false,
  inventoryIntegrationAvailable: false,
  availableEverywhere: false,
  branches: [
    {
      branchId: BRANCH_MAIN,
      branchName: 'Flagship Studio',
      branchCode: 'MAIN',
      isAvailable: true,
      autoSyncWithStock: false,
      effectiveAvailable: true,
    },
    {
      branchId: BRANCH_WEST,
      branchName: 'Westside Lounge',
      branchCode: 'WEST',
      isAvailable: false,
      autoSyncWithStock: false,
      effectiveAvailable: false,
    },
  ],
};

const mockCommissionResponse: AddonCommissionResponse = {
  addonId: ADDON_1,
  addonName: 'Scalp Massage Boost',
  addonType: 'service_addon',
  priceAmount: 350,
  timezone: 'Asia/Kolkata',
  isConfigured: true,
  config: {
    id: 'comm-1',
    addonId: ADDON_1,
    isCommissionEligible: true,
    commissionType: 'percentage',
    commissionValue: 15,
    effectiveFrom: '2026-12-01',
    effectiveTo: null,
  },
};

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

function seedAuth(user: AuthenticatedUser) {
  useAuthStore.setState({
    status: 'AUTHENTICATED',
    user,
  });

  useBranchStore.setState({
    selectedOrganization: {
      id: ORG_ID,
      name: 'Aura Salon',
      slug: 'aura-salon',
      status: 'active',
    },
    selectedBranch: {
      id: BRANCH_MAIN,
      name: 'Flagship Studio',
      code: 'MAIN',
      status: 'active',
    },
    availableOrganizations: [
      { id: ORG_ID, name: 'Aura Salon', slug: 'aura-salon', status: 'active' },
    ],
    availableBranches: [
      {
        id: BRANCH_MAIN,
        organizationId: ORG_ID,
        name: 'Flagship Studio',
        code: 'MAIN',
        status: 'active',
      },
      {
        id: BRANCH_WEST,
        organizationId: ORG_ID,
        name: 'Westside Lounge',
        code: 'WEST',
        status: 'active',
      },
    ],
  });
}

describe('Module 13 — Add-on Management Mobile Feature', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteParams = { id: ADDON_1 };
    seedAuth(ownerUser);

    jest.spyOn(apiClient, 'get').mockResolvedValue({
      items: [
        {
          id: BRANCH_MAIN,
          name: 'Flagship Studio',
          code: 'MAIN',
          status: 'active',
        },
      ],
      meta: { total: 1, page: 1, limit: 25, totalPages: 1 },
    } as never);

    jest.spyOn(addonsApi, 'listAddons').mockResolvedValue({
      items: [mockAddon1],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      pagination: { hasNextPage: false, hasPreviousPage: false },
    });

    jest.spyOn(addonsApi, 'getAddonById').mockResolvedValue(mockAddonDetail);
    jest
      .spyOn(addonsApi, 'checkSlug')
      .mockResolvedValue({ slug: 'scalp-massage-boost', available: true });
    jest.spyOn(addonsApi, 'searchCatalogProducts').mockResolvedValue({
      available: false,
      items: [],
    });
    jest.spyOn(addonsApi, 'searchCompatibleServices').mockResolvedValue([
      {
        id: SVC_1,
        name: 'Luxury Haircut',
        slug: 'luxury-haircut',
        status: 'active',
        basePriceAmount: 1500,
        baseDurationMinutes: 60,
      },
      {
        id: 'svc-spa-2',
        name: 'Keratin Spa',
        slug: 'keratin-spa',
        status: 'active',
        basePriceAmount: 2000,
        baseDurationMinutes: 90,
      },
    ]);
    jest
      .spyOn(addonsApi, 'getServiceMappings')
      .mockResolvedValue(mockMappingsResponse);
    jest
      .spyOn(addonsApi, 'getBranchAvailability')
      .mockResolvedValue(mockBranchAvailability);
    jest
      .spyOn(addonsApi, 'getCommission')
      .mockResolvedValue(mockCommissionResponse);
  });

  afterEach(() => {
    for (const qc of activeClients) {
      qc.clear();
    }
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('validates add-on helpers matching web contract', () => {
    expect(slugifyAddonName('Scalp Massage (Express!)')).toBe(
      'scalp-massage-express',
    );
    expect(validateAddonPrice('0')).toBe('');
    expect(validateAddonPrice('-5')).toContain('valid number');
    expect(validateAddonDuration('15', true)).toBe('');
    expect(validateAddonDuration('', true)).toContain('required');
    expect(
      validateAddonCommission({
        isCommissionEligible: true,
        commissionType: 'percentage',
        commissionValue: '120',
        effectiveFrom: '2026-12-01',
      }),
    ).toContain('100%');
    expect(
      validateAddonCommission({
        isCommissionEligible: false,
        commissionType: 'percentage',
        commissionValue: '0',
        effectiveFrom: '2026-12-10',
        effectiveTo: '2026-12-01',
      }),
    ).toContain('precede');
  });

  it('excludes Super Admin and Customers and routes authorized staff on StaffMoreScreen', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    await fireEvent.press(screen.getByTestId('more-addons-button'));
    expect(mockPush).toHaveBeenCalledWith('/(staff)/addons');

    await act(async () => {
      seedAuth(superAdminUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.queryByTestId('more-addons-button')).toBeNull();
    await renderWithProviders(<AddonListScreen />);
    expect(screen.getByText('Permission Required')).toBeTruthy();

    await act(async () => {
      seedAuth(customerUser);
    });
    await renderWithProviders(<AddonListScreen />);
    expect(screen.getByText('Permission Required')).toBeTruthy();
  });

  it('lists add-ons with infinite scroll (limit 10), create modal flow, status switch, and referenced-delete deactivate suggestion', async () => {
    const page2Addon: AddonRecord = {
      ...mockAddon1,
      id: 'addon-page-2',
      addonType: 'product_addon',
      name: 'Travel Argan Serum',
      slug: 'travel-argan-serum',
      durationMinutes: null,
      priceAmount: 499,
    };

    const listSpy = jest
      .spyOn(addonsApi, 'listAddons')
      .mockImplementation(async (params) => {
        if (params?.page === 2) {
          return {
            items: [page2Addon],
            total: 11,
            page: 2,
            limit: 10,
            totalPages: 2,
            pagination: { hasNextPage: false, hasPreviousPage: true },
          };
        }
        return {
          items: [mockAddon1],
          total: 11,
          page: 1,
          limit: 10,
          totalPages: 2,
          pagination: { hasNextPage: true, hasPreviousPage: false },
        };
      });

    const createSpy = jest
      .spyOn(addonsApi, 'createAddon')
      .mockResolvedValue({ ...mockAddonDetail, id: 'addon-created-2' });
    const statusSpy = jest
      .spyOn(addonsApi, 'updateAddonStatus')
      .mockResolvedValue({ ...mockAddonDetail, status: 'inactive' });
    const deleteSpy = jest
      .spyOn(addonsApi, 'deleteAddon')
      .mockRejectedValue(
        new SmsApiError({
          message: 'Add-on is referenced by historical appointments',
          code: 'CANNOT_DELETE_REFERENCED_ADDON',
          statusCode: 409,
          isNetworkError: false,
          isTimeoutError: false,
          isAuthError: false,
          isForbidden: false,
          isRateLimited: false,
        }),
      );

    await renderWithProviders(<AddonListScreen />);

    await waitFor(() => {
      expect(screen.getByTestId(`addon-card-${ADDON_1}`)).toBeTruthy();
      expect(listSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
          branchId: BRANCH_MAIN,
        }),
      );
    });

    // Infinite scroll page 2
    await fireEvent(screen.getByTestId('addons-infinite-list'), 'endReached');
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2, limit: 10 }),
      );
      expect(screen.getByTestId('addon-card-addon-page-2')).toBeTruthy();
    });

    // Create Service Add-on via Type Select -> Form Modal
    await fireEvent.press(screen.getByTestId('add-new-addon-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('select-addon-type-service_addon')).toBeTruthy();
    });
    await fireEvent.press(
      screen.getByTestId('select-addon-type-service_addon'),
    );
    await waitFor(() => {
      expect(screen.getByTestId('addon-name-input')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('addon-name-input'),
      'Hot Towel Ritual',
    );
    await fireEvent.changeText(screen.getByTestId('addon-price-input'), '250');
    await fireEvent.changeText(
      screen.getByTestId('addon-duration-input'),
      '10',
    );
    await fireEvent.press(screen.getByTestId('addon-form-submit-btn'));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          addonType: 'service_addon',
          name: 'Hot Towel Ritual',
          slug: 'hot-towel-ritual',
          priceAmount: 250,
          durationMinutes: 10,
          onlineBookingEnabled: true,
          status: 'active',
        }),
      );
    });

    // Inline status switch
    await fireEvent(
      screen.getByTestId(`addon-status-switch-${ADDON_1}`),
      'valueChange',
      false,
    );
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(ADDON_1, 'inactive');
    });

    // Referenced Delete -> offers Set Inactive confirmation
    await fireEvent.press(screen.getByTestId(`addon-actions-btn-${ADDON_1}`));
    await waitFor(() => {
      expect(screen.getByTestId('addon-action-delete')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('addon-action-delete'));
    await waitFor(() => {
      expect(screen.getByTestId('addon-delete-dialog')).toBeTruthy();
    });
    await fireEvent.press(screen.getAllByText('Delete Add-on').pop()!);
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(ADDON_1);
      expect(
        screen.getByTestId('addon-referenced-deactivate-dialog'),
      ).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Set Inactive'));
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(ADDON_1, 'inactive');
    });
  });

  it('manages Compatible Services, Branch Availability, and Independent Commission on AddonDetailScreen', async () => {
    const addMappingSpy = jest
      .spyOn(addonsApi, 'addServiceMappings')
      .mockResolvedValue({ success: true });
    const toggleRecSpy = jest
      .spyOn(addonsApi, 'updateServiceMappingRecommended')
      .mockResolvedValue({ success: true });
    const removeMappingSpy = jest
      .spyOn(addonsApi, 'removeServiceMapping')
      .mockResolvedValue({ success: true });
    const saveBranchesSpy = jest
      .spyOn(addonsApi, 'updateBranchAvailability')
      .mockResolvedValue(mockBranchAvailability);
    const saveCommissionSpy = jest
      .spyOn(addonsApi, 'updateCommission')
      .mockResolvedValue(mockCommissionResponse);
    const evalCommissionSpy = jest
      .spyOn(addonsApi, 'evaluateCommission')
      .mockResolvedValue({
        addonId: ADDON_1,
        organizationId: ORG_ID,
        isCommissionEligible: true,
        commissionType: 'percentage',
        commissionValue: 15,
        unitPriceAmount: 350,
        quantity: 2,
        eligibleAmount: 700,
        calculatedCommissionAmount: 105,
        calculatedCommissionPaise: '10500',
      });

    await renderWithProviders(<AddonDetailScreen initialTab="overview" />);

    await waitFor(() => {
      expect(screen.getByTestId('addon-overview-tab')).toBeTruthy();
    });

    // Switch to Compatible Services tab
    await fireEvent.press(screen.getByText('Compatible Services'));
    await waitFor(() => {
      expect(screen.getByTestId('addon-compatible-services-tab')).toBeTruthy();
      expect(screen.getByTestId('addon-select-svc-svc-spa-2')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('addon-select-svc-svc-spa-2'));
    await fireEvent.press(screen.getByTestId('addon-add-mappings-btn'));
    await waitFor(() => {
      expect(addMappingSpy).toHaveBeenCalledWith(ADDON_1, [
        { serviceId: 'svc-spa-2', isRecommended: false },
      ]);
    });

    await fireEvent.press(
      screen.getByTestId(`addon-toggle-recommended-${SVC_1}`),
    );
    await waitFor(() => {
      expect(toggleRecSpy).toHaveBeenCalledWith(ADDON_1, SVC_1, false);
    });

    // Removing last mapping prompts Make Universal warning
    await fireEvent.press(
      screen.getByTestId(`addon-remove-mapping-${SVC_1}`),
    );
    await waitFor(() => {
      expect(screen.getByTestId('addon-remove-mapping-dialog')).toBeTruthy();
      expect(screen.getByText('Make Universal & Remove')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Make Universal & Remove'));
    await waitFor(() => {
      expect(removeMappingSpy).toHaveBeenCalledWith(ADDON_1, SVC_1);
    });

    // Switch to Branch Availability tab
    await fireEvent.press(screen.getByText('Branch Availability'));
    await waitFor(() => {
      expect(screen.getByTestId('addon-branch-availability-tab')).toBeTruthy();
      expect(
        screen.getByTestId(`addon-branch-switch-${BRANCH_WEST}`),
      ).toBeTruthy();
    });

    await fireEvent(
      screen.getByTestId(`addon-branch-switch-${BRANCH_WEST}`),
      'valueChange',
      true,
    );
    await fireEvent.press(screen.getByTestId('addon-branch-save-btn'));
    await waitFor(() => {
      expect(saveBranchesSpy).toHaveBeenCalledWith(
        ADDON_1,
        expect.objectContaining({
          availableEverywhere: false,
          branches: [
            { branchId: BRANCH_MAIN, isAvailable: true },
            { branchId: BRANCH_WEST, isAvailable: true },
          ],
        }),
      );
    });

    // Switch to Commission tab
    await fireEvent.press(screen.getByText('Commission'));
    await waitFor(() => {
      expect(screen.getByTestId('addon-commission-tab')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('addon-commission-eval-qty'),
      '2',
    );
    await fireEvent.press(screen.getByTestId('addon-commission-simulate-btn'));
    await waitFor(() => {
      expect(evalCommissionSpy).toHaveBeenCalledWith(ADDON_1, {
        quantity: 2,
      });
      expect(screen.getByTestId('addon-commission-eval-result')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('addon-commission-value-input'),
      '20',
    );
    await fireEvent.press(screen.getByTestId('addon-commission-save-btn'));
    await waitFor(() => {
      expect(saveCommissionSpy).toHaveBeenCalledWith(
        ADDON_1,
        expect.objectContaining({
          isCommissionEligible: true,
          commissionType: 'percentage',
          commissionValue: 20,
          effectiveFrom: '2026-12-01',
          effectiveTo: null,
        }),
      );
    });

    // Branch Manager scoping hides Owner-only Available Everywhere toggle
    await act(async () => {
      seedAuth(branchManagerUser);
    });
    await renderWithProviders(
      <AddonDetailScreen initialTab="availability" />,
    );
    await waitFor(() => {
      expect(screen.getByTestId('addon-branch-availability-tab')).toBeTruthy();
    });
    expect(
      screen.queryByTestId('addon-available-everywhere-switch'),
    ).toBeNull();
  });
});
