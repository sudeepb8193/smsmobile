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
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';
import { StaffMoreScreen } from '@/features/staff';
import {
  serviceCategoryApi,
  type ServiceCategoryRecord,
} from '@/features/service-category';
import {
  ServiceCreateScreen,
  ServiceDetailScreen,
  ServiceEditScreen,
  ServiceListScreen,
  servicesApi,
  type ServiceRecord,
} from '@/features/services';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockRouteParams: { id?: string; tab?: string } = { id: 'svc-1' };

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
  }),
  useLocalSearchParams: () => mockRouteParams,
  useSegments: () => ['(staff)', 'services'],
  Redirect: () => null,
}));

const ORG_ID = 'org-svc-1';
const BRANCH_MAIN = 'branch-main-1';
const BRANCH_WEST = 'branch-west-2';
const CAT_HAIR = 'cat-hair-1';
const SVC_1 = 'svc-1';

const ownerUser: AuthenticatedUser = {
  id: 'u-owner-1',
  email: 'owner@salon.in',
  displayName: 'Aarav Owner',
  role: 'OWNER',
  roleSlug: OFFICIAL_ROLE_SLUGS.OWNER,
  roles: ['OWNER'],
  permissions: [
    'services.view',
    'services.create',
    'services.edit',
    'services.delete',
  ],
  effectivePermissions: [],
  organizationId: ORG_ID,
  organizationName: 'Aura Salon',
  organizationLogo: null,
  businessType: 'salon',
  organization: { id: ORG_ID, name: 'Aura Salon', status: 'active' },
  status: 'active',
};

const unauthorizedStaffUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-inv-1',
  email: 'inventory@salon.in',
  displayName: 'Inv Manager',
  role: 'INVENTORY_MANAGER',
  roleSlug: OFFICIAL_ROLE_SLUGS.INVENTORY_MANAGER,
  roles: ['INVENTORY_MANAGER'],
  permissions: ['inventory.view'],
};

const mockCategories: ServiceCategoryRecord[] = [
  {
    id: CAT_HAIR,
    organizationId: ORG_ID,
    parentCategoryId: null,
    name: 'Hair Studio',
    slug: 'hair-studio',
    description: 'Hair treatments',
    iconKey: 'scissors',
    displayOrder: 1,
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    servicesCount: 1,
    branchSettings: {
      isVisible: true,
      branchDisplayOrder: null,
      isInherited: true,
    },
    media: [],
    services: [],
    children: [],
  },
];

const mockService1: ServiceRecord = {
  id: SVC_1,
  organizationId: ORG_ID,
  categoryId: CAT_HAIR,
  name: 'Balayage Highlights',
  slug: 'balayage-highlights',
  description: 'Hand-painted highlights & blowdry',
  basePriceAmount: 2500,
  baseDurationMinutes: 90,
  isTaxInclusive: false,
  taxRateOverridePercentage: 18,
  defaultDiscountPercentage: 10,
  onlineBookingEnabled: true,
  status: 'active',
  effectiveThumbnail: null,
  hasBranchPricing: true,
  hasBranchRestrictions: false,
  effectiveBranchPrice: 2800,
  effectiveBranchDuration: 95,
  isBranchOverrideApplied: true,
  resolvedBranchPrice: {
    serviceId: SVC_1,
    branchId: BRANCH_MAIN,
    priceAmount: 2800,
    durationMinutes: 95,
    isOverride: true,
    overrideId: 'ov-1',
  },
  category: {
    id: CAT_HAIR,
    name: 'Hair Studio',
    slug: 'hair-studio',
    status: 'active',
    serviceCategoryMedia: [],
  },
  serviceMedia: [
    {
      id: 'med-gal-1',
      mediaType: 'gallery',
      mediaUrl: 'https://picsum.photos/seed/gal1/800/600',
      altText: 'Before & after 1',
      displayOrder: 0,
    },
    {
      id: 'med-gal-2',
      mediaType: 'gallery',
      mediaUrl: 'https://picsum.photos/seed/gal2/800/600',
      altText: 'Before & after 2',
      displayOrder: 1,
    },
  ],
  serviceBranchPricing: [],
  serviceBranchAvailability: [],
  serviceCommissionDefaults: {
    isCommissionEligible: true,
    commissionType: 'percentage',
    commissionValue: 15,
    effectiveFrom: '2026-01-01',
    effectiveTo: null,
  },
  _count: {
    serviceBranchPricing: 1,
    serviceBranchAvailability: 0,
    staffServices: 2,
    serviceRequiredProducts: 1,
    serviceRequiredResources: 1,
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

describe('Module 11 — Services Mobile Feature', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteParams = { id: SVC_1 };
    seedAuth(ownerUser);

    jest.spyOn(apiClient, 'get').mockResolvedValue({
      items: [
        {
          id: BRANCH_MAIN,
          name: 'Flagship Studio',
          code: 'MAIN',
          status: 'active',
        },
        {
          id: BRANCH_WEST,
          name: 'Westside Lounge',
          code: 'WEST',
          status: 'active',
        },
      ],
      meta: { total: 2, page: 1, limit: 25, totalPages: 1 },
    } as never);

    jest.spyOn(serviceCategoryApi, 'fetchCategoryTree').mockResolvedValue({
      items: mockCategories,
      meta: {
        total: 1,
        page: 1,
        limit: 100,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    jest.spyOn(servicesApi, 'fetchServices').mockResolvedValue({
      items: [mockService1],
      pagination: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });

    jest.spyOn(servicesApi, 'fetchServiceById').mockResolvedValue(mockService1);
    jest.spyOn(servicesApi, 'checkSlugAvailability').mockResolvedValue({
      available: true,
      slug: 'luxury-keratin',
    });
    jest.spyOn(servicesApi, 'createService').mockResolvedValue({
      ...mockService1,
      id: 'svc-new-2',
      name: 'Luxury Keratin',
      slug: 'luxury-keratin',
    });
    jest.spyOn(servicesApi, 'updateService').mockResolvedValue({
      ...mockService1,
      name: 'Balayage Signature',
    });
    jest.spyOn(servicesApi, 'quickEditPrice').mockResolvedValue({
      ...mockService1,
      basePriceAmount: 3000,
    });
    jest.spyOn(servicesApi, 'quickEditStatus').mockResolvedValue({
      ...mockService1,
      status: 'discontinued',
    });
    jest.spyOn(servicesApi, 'deleteService').mockResolvedValue({
      success: true,
      message: 'Service deleted successfully',
    });
  });

  afterEach(() => {
    for (const qc of activeClients) {
      qc.clear();
    }
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('enforces RBAC on More navigation and RoutePermissionGate', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    await fireEvent.press(screen.getByTestId('more-services-button'));
    expect(mockPush).toHaveBeenCalledWith('/(staff)/services');

    await act(async () => {
      seedAuth(unauthorizedStaffUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.queryByTestId('more-services-button')).toBeNull();

    await renderWithProviders(<ServiceListScreen />);
    expect(screen.getByText('Permission Required')).toBeTruthy();
  });

  it('lists services with default limit 10, infinite scroll, backend search, quick price/status, and delete confirmation', async () => {
    const page2Svc: ServiceRecord = {
      ...mockService1,
      id: 'svc-page-2',
      name: 'Keratin Smooth',
      slug: 'keratin-smooth',
      isBranchOverrideApplied: false,
      effectiveBranchPrice: 1800,
      basePriceAmount: 1800,
    };

    const fetchSpy = jest
      .spyOn(servicesApi, 'fetchServices')
      .mockImplementation(async (query) => {
        if (query?.page === 2) {
          return {
            items: [page2Svc],
            pagination: {
              total: 11,
              page: 2,
              limit: 10,
              totalPages: 2,
              hasNextPage: false,
              hasPrevPage: true,
            },
          };
        }
        return {
          items: [mockService1],
          pagination: {
            total: 11,
            page: 1,
            limit: 10,
            totalPages: 2,
            hasNextPage: true,
            hasPrevPage: false,
          },
        };
      });

    await renderWithProviders(<ServiceListScreen />);

    await waitFor(() => {
      expect(screen.getByTestId(`service-card-${SVC_1}`)).toBeTruthy();
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
          branchId: BRANCH_MAIN,
        }),
        ORG_ID,
      );
    });

    // Infinite scroll loads page 2
    await fireEvent(screen.getByTestId('services-infinite-list'), 'endReached');
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2, limit: 10 }),
        ORG_ID,
      );
      expect(screen.getByTestId('service-card-svc-page-2')).toBeTruthy();
    });

    // Debounced search hits backend
    await fireEvent.changeText(
      screen.getByTestId('service-search-input'),
      'Balayage',
    );
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Balayage', page: 1, limit: 10 }),
        ORG_ID,
      );
    });

    // Quick Edit Price
    await fireEvent.press(screen.getByTestId(`service-quick-price-${SVC_1}`));
    await waitFor(() => {
      expect(screen.getByTestId('quick-edit-price-modal')).toBeTruthy();
    });
    await fireEvent.changeText(screen.getByTestId('quick-price-input'), '3000');
    await fireEvent.press(screen.getByTestId('quick-price-save-btn'));
    await waitFor(() => {
      expect(servicesApi.quickEditPrice).toHaveBeenCalledWith(SVC_1, 3000, {
        organizationId: ORG_ID,
      });
    });

    // Action sheet -> Delete Service -> destructive confirm
    await fireEvent.press(screen.getByTestId(`service-actions-btn-${SVC_1}`));
    await waitFor(() => {
      expect(screen.getByTestId('service-action-delete')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('service-action-delete'));
    await waitFor(() => {
      expect(screen.getByTestId('service-delete-dialog')).toBeTruthy();
    });
    const deleteConfirmBtns = screen.getAllByText('Delete Service');
    await fireEvent.press(deleteConfirmBtns[deleteConfirmBtns.length - 1]!);
    await waitFor(() => {
      expect(servicesApi.deleteService).toHaveBeenCalledWith(SVC_1, {
        organizationId: ORG_ID,
      });
    });
  });

  it('creates a new service with auto-slug, validation, and live portal preview', async () => {
    await renderWithProviders(<ServiceCreateScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('service-name-input')).toBeTruthy();
      expect(screen.getByTestId('service-portal-preview')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('service-name-input'),
      'Luxury Keratin',
    );
    await waitFor(() => {
      expect(screen.getByTestId('service-slug-input').props.value).toBe(
        'luxury-keratin',
      );
    });

    // Pick category via dropdown
    await fireEvent.press(screen.getByTestId('service-category-select'));
    await waitFor(() => {
      expect(screen.getByText('Hair Studio')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Hair Studio'));

    await fireEvent.changeText(
      screen.getByTestId('service-price-input'),
      '4500',
    );
    await fireEvent.changeText(
      screen.getByTestId('service-duration-input'),
      '120',
    );

    await fireEvent.press(screen.getByTestId('service-form-submit-btn'));
    await waitFor(() => {
      expect(servicesApi.createService).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Luxury Keratin',
          slug: 'luxury-keratin',
          categoryId: CAT_HAIR,
          basePriceAmount: 4500,
          baseDurationMinutes: 120,
          onlineBookingEnabled: true,
          status: 'active',
        }),
        { organizationId: ORG_ID },
      );
      expect(mockReplace).toHaveBeenCalledWith('/(staff)/services/svc-new-2');
    });
  });

  it('edits an existing service including Discontinued status and Reset Slug', async () => {
    await renderWithProviders(<ServiceEditScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('service-name-input').props.value).toBe(
        'Balayage Highlights',
      );
    });

    await fireEvent.changeText(
      screen.getByTestId('service-name-input'),
      'Balayage Signature',
    );
    await fireEvent.press(screen.getByTestId('service-reset-slug-btn'));
    expect(screen.getByTestId('service-slug-input').props.value).toBe(
      'balayage-signature',
    );

    await fireEvent.press(screen.getByTestId('service-edit-status-discontinued'));
    await fireEvent.press(screen.getByTestId('service-form-submit-btn'));

    await waitFor(() => {
      expect(servicesApi.updateService).toHaveBeenCalledWith(
        SVC_1,
        expect.objectContaining({
          name: 'Balayage Signature',
          slug: 'balayage-signature',
          status: 'discontinued',
        }),
        { organizationId: ORG_ID },
      );
      expect(mockReplace).toHaveBeenCalledWith(`/(staff)/services/${SVC_1}`);
    });
  });

  it('supports Pricing (override & bulk adjust), Media, Availability, Commission, Products (BOM), and Resources tabs', async () => {
    jest.spyOn(servicesApi, 'fetchBranchPricing').mockResolvedValue({
      service: {
        id: SVC_1,
        name: 'Balayage Highlights',
        basePriceAmount: 2500,
        baseDurationMinutes: 90,
      },
      branchPricingSummary: [
        {
          branchId: BRANCH_MAIN,
          branchName: 'Flagship Studio',
          branchCode: 'MAIN',
          branchStatus: 'active',
          basePriceAmount: 2500,
          baseDurationMinutes: 90,
          effectivePriceAmount: 2800,
          effectiveDurationMinutes: 95,
          isOverridden: true,
          activeOverride: {
            id: 'ov-1',
            serviceId: SVC_1,
            branchId: BRANCH_MAIN,
            priceAmount: 2800,
            durationOverrideMinutes: 95,
            effectiveFrom: '2026-01-01',
            effectiveTo: null,
          },
          futureOverride: null,
          allOverrides: [],
        },
        {
          branchId: BRANCH_WEST,
          branchName: 'Westside Lounge',
          branchCode: 'WEST',
          branchStatus: 'active',
          basePriceAmount: 2500,
          baseDurationMinutes: 90,
          effectivePriceAmount: 2500,
          effectiveDurationMinutes: 90,
          isOverridden: false,
          activeOverride: null,
          futureOverride: null,
          allOverrides: [],
        },
      ],
    });

    jest.spyOn(servicesApi, 'bulkAdjustPrices').mockResolvedValue({
      previewOnly: true,
      totalItems: 1,
      percentageChange: 10,
      items: [
        {
          serviceId: SVC_1,
          serviceName: 'Balayage Highlights',
          branchId: BRANCH_MAIN,
          branchName: 'Flagship Studio',
          currentPrice: 2500,
          newPrice: 2750,
          difference: 250,
          percentageChange: 10,
          effectiveFrom: '2026-12-22',
        },
      ],
    });

    jest.spyOn(servicesApi, 'reorderGallery').mockResolvedValue({
      success: true,
      message: 'Gallery order updated',
    });

    jest.spyOn(servicesApi, 'fetchBranchAvailability').mockResolvedValue({
      serviceId: SVC_1,
      serviceName: 'Balayage Highlights',
      availableEverywhere: false,
      branches: [
        {
          branchId: BRANCH_MAIN,
          name: 'Flagship Studio',
          code: 'MAIN',
          status: 'active',
          isAvailable: true,
          assignedStaffCount: 2,
        },
        {
          branchId: BRANCH_WEST,
          name: 'Westside Lounge',
          code: 'WEST',
          status: 'active',
          isAvailable: false,
          assignedStaffCount: 1,
        },
      ],
    });

    jest.spyOn(servicesApi, 'updateBranchAvailability').mockResolvedValue({
      success: true,
      availableEverywhere: false,
      staffImpactWarnings: [
        { staffName: 'Ava Stylist', branchName: 'Westside Lounge' },
      ],
      message: 'Availability restricted',
    });

    jest.spyOn(servicesApi, 'fetchCommissionDefaults').mockResolvedValue({
      serviceId: SVC_1,
      serviceName: 'Balayage Highlights',
      defaults: {
        isCommissionEligible: true,
        commissionType: 'percentage',
        commissionValue: 15,
        effectiveFrom: '2026-01-01',
        effectiveTo: null,
      },
      staffOverridesCount: 1,
      staffOverrides: [
        {
          id: 'so-1',
          staffId: 'st-1',
          staffName: 'Ava Stylist',
          commissionType: 'percentage',
          commissionValue: 20,
          isCommissionEligible: true,
        },
      ],
    });

    jest.spyOn(servicesApi, 'updateCommissionDefaults').mockResolvedValue({
      isCommissionEligible: false,
      commissionType: 'percentage',
      commissionValue: 0,
      effectiveFrom: '2026-01-01',
      effectiveTo: null,
      staffOverrideWarning: '1 staff member has dormant overrides.',
    });

    jest.spyOn(servicesApi, 'fetchRequiredProducts').mockResolvedValue({
      serviceId: SVC_1,
      serviceName: 'Balayage Highlights',
      basePriceAmount: 2500,
      totalEstimatedProductCost: 60,
      estimatedMargin: 2440,
      marginPercentage: 97.6,
      items: [
        {
          id: 'bom-1',
          serviceId: SVC_1,
          productId: 'prod-uuid-1',
          quantityPerService: 30,
          unit: 'ml',
          isMandatory: true,
          unitCost: 2,
          estimatedLineCost: 60,
        },
      ],
    });

    jest.spyOn(servicesApi, 'addRequiredProduct').mockResolvedValue({
      id: 'bom-2',
      serviceId: SVC_1,
      productId: 'prod-uuid-2',
      quantityPerService: 15,
      unit: 'ml',
      isMandatory: true,
      unitCost: 2,
      estimatedLineCost: 30,
    });

    jest.spyOn(servicesApi, 'fetchResourceTypes').mockResolvedValue({
      items: [
        {
          id: 'rt-chair',
          name: 'Styling Chair',
          category: 'station',
          status: 'active',
        },
      ],
    });

    jest.spyOn(servicesApi, 'fetchRequiredResources').mockResolvedValue({
      serviceId: SVC_1,
      serviceName: 'Balayage Highlights',
      items: [],
      branchCompatibilityWarnings: [
        {
          branchId: BRANCH_WEST,
          branchName: 'Westside Lounge',
          missingResourceTypeId: 'rt-chair',
          missingResourceTypeName: 'Styling Chair',
          requirementLevel: 'required',
          quantityRequired: 1,
        },
      ],
    });

    jest.spyOn(servicesApi, 'addRequiredResource').mockResolvedValue({
      id: 'res-map-1',
      serviceId: SVC_1,
      resourceTypeId: 'rt-chair',
      quantityRequired: 1,
      requirementLevel: 'required',
      resourceType: { id: 'rt-chair', name: 'Styling Chair', category: 'station' },
    });

    // 1. Overview & Branch Pricing Bulk Preview
    await renderWithProviders(<ServiceDetailScreen initialTab="overview" />);
    await waitFor(() => {
      expect(screen.getByTestId('service-overview-tab')).toBeTruthy();
      expect(screen.getByTestId('service-portal-preview')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Branch Pricing'));
    await waitFor(() => {
      expect(screen.getByTestId(`pricing-branch-card-${BRANCH_MAIN}`)).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('pricing-bulk-adjust-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('pricing-bulk-modal')).toBeTruthy();
    });
    await fireEvent.changeText(
      screen.getByTestId('pricing-bulk-percent-input'),
      '10',
    );
    await fireEvent.press(screen.getByTestId('pricing-bulk-preview-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('pricing-bulk-preview-list')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Cancel'));

    // 2. Media Gallery Reorder
    await fireEvent.press(screen.getByText('Media & Gallery'));
    await waitFor(() => {
      expect(screen.getByTestId('media-gallery-card-med-gal-1')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('media-gallery-down-med-gal-1'));
    await waitFor(() => {
      expect(servicesApi.reorderGallery).toHaveBeenCalledWith(
        SVC_1,
        ['med-gal-2', 'med-gal-1'],
        { organizationId: ORG_ID },
      );
    });

    // 3. Branch Availability Save & Staff Impact Warning
    await fireEvent.press(screen.getByText('Availability'));
    await waitFor(() => {
      expect(screen.getByTestId('service-availability-tab')).toBeTruthy();
      expect(
        screen.getByTestId(`availability-branch-card-${BRANCH_MAIN}`),
      ).toBeTruthy();
      expect(
        screen.getByTestId(`availability-branch-card-${BRANCH_WEST}`),
      ).toBeTruthy();
    });
    await fireEvent(
      screen.getByTestId('availability-everywhere-switch'),
      'valueChange',
      true,
    );
    expect(screen.getByText('Included Locations (All 2)')).toBeTruthy();
    await fireEvent(
      screen.getByTestId('availability-everywhere-switch'),
      'valueChange',
      false,
    );
    await fireEvent.press(
      screen.getByTestId(`availability-branch-check-${BRANCH_WEST}`),
    );
    await fireEvent.press(screen.getByTestId('availability-save-btn'));
    await waitFor(() => {
      expect(servicesApi.updateBranchAvailability).toHaveBeenCalledWith(
        SVC_1,
        {
          availableEverywhere: false,
          availableBranchIds: [BRANCH_MAIN],
        },
        { organizationId: ORG_ID },
      );
      expect(screen.getByTestId('availability-impact-warnings')).toBeTruthy();
    });

    // 4. Commission Toggle Ineligible & Dormant Staff Warning
    await fireEvent.press(screen.getByText('Commission'));
    await waitFor(() => {
      expect(screen.getByTestId('commission-eligible-switch')).toBeTruthy();
    });
    await fireEvent(
      screen.getByTestId('commission-eligible-switch'),
      'valueChange',
      false,
    );
    await waitFor(() => {
      expect(screen.getByTestId('commission-ineligible-banner')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('commission-save-btn'));
    await waitFor(() => {
      expect(servicesApi.updateCommissionDefaults).toHaveBeenCalledWith(
        SVC_1,
        expect.objectContaining({
          isCommissionEligible: false,
          commissionValue: 0,
        }),
        { organizationId: ORG_ID },
      );
      expect(screen.getByTestId('commission-dormant-warning')).toBeTruthy();
    });

    // 5. Required Products (BOM)
    await fireEvent.press(screen.getByText('Products (BOM)'));
    await waitFor(() => {
      expect(screen.getByTestId('product-bom-row-bom-1')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('products-add-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('product-bom-modal')).toBeTruthy();
    });
    await fireEvent.changeText(screen.getByTestId('product-bom-qty-input'), '15');
    await fireEvent.press(screen.getByTestId('product-bom-save-btn'));
    await waitFor(() => {
      expect(servicesApi.addRequiredProduct).toHaveBeenCalledWith(
        SVC_1,
        expect.objectContaining({
          productId: 'prod-uuid-1',
          quantityPerService: 15,
          unit: 'ml',
          isMandatory: true,
        }),
        { organizationId: ORG_ID },
      );
    });

    // 6. Required Resources & Compatibility Warnings
    await fireEvent.press(screen.getByText('Resources'));
    await waitFor(() => {
      expect(
        screen.getByTestId('resources-compatibility-warnings'),
      ).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('resources-add-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('resource-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('resource-save-btn'));
    await waitFor(() => {
      expect(servicesApi.addRequiredResource).toHaveBeenCalledWith(
        SVC_1,
        {
          resourceTypeId: 'rt-chair',
          quantityRequired: 1,
          requirementLevel: 'required',
        },
        { organizationId: ORG_ID },
      );
    });
  });
});
