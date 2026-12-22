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
  ServiceCategoryScreen,
  serviceCategoryApi,
  type ServiceCategoryRecord,
} from '@/features/service-category';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
  }),
  useSegments: () => ['(staff)', 'service-categories'],
  Redirect: () => null,
}));

const ORG_ID = 'org-cat-1';
const BRANCH_MAIN = 'branch-main-1';
const CAT_HAIR = 'cat-hair-1';
const CAT_SUB_CUT = 'cat-sub-cut-1';
const CAT_EMPTY = 'cat-empty-2';

const ownerUser: AuthenticatedUser = {
  id: 'u-owner-1',
  email: 'owner@salon.in',
  displayName: 'Aarav Owner',
  role: 'OWNER',
  roleSlug: OFFICIAL_ROLE_SLUGS.OWNER,
  roles: ['OWNER'],
  permissions: [
    'service_categories.view',
    'service_categories.create',
    'service_categories.update',
    'service_categories.deactivate',
    'service_categories.delete',
    'service_categories.reorder',
    'service_categories.branch_settings',
    'service_categories.media',
  ],
  effectivePermissions: [],
  organizationId: ORG_ID,
  organizationName: 'Aura Salon',
  organizationLogo: null,
  businessType: 'salon',
  organization: { id: ORG_ID, name: 'Aura Salon', status: 'active' },
  status: 'active',
};

const marketingUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-mkt-1',
  email: 'mkt@salon.in',
  displayName: 'Maya Marketing',
  role: 'MARKETING_MANAGER',
  roleSlug: OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
  roles: ['MARKETING_MANAGER'],
  permissions: [
    'service_categories.view',
    'service_categories.media',
  ],
};

const serviceStaffUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-staff-1',
  email: 'stylist@salon.in',
  displayName: 'Ava Stylist',
  role: 'SERVICE_STAFF',
  roleSlug: OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
  roles: ['SERVICE_STAFF'],
  permissions: ['staff.view'],
};

const mockCategories: ServiceCategoryRecord[] = [
  {
    id: CAT_HAIR,
    organizationId: ORG_ID,
    parentCategoryId: null,
    name: 'Hair Studio',
    slug: 'hair-studio',
    description: 'Cutting, styling, and hair color',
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
    services: [
      {
        id: 'srv-1',
        name: 'Signature Haircut',
        slug: 'signature-haircut',
        basePriceAmount: 850,
        baseDurationMinutes: 45,
        status: 'active',
      },
    ],
    children: [
      {
        id: CAT_SUB_CUT,
        organizationId: ORG_ID,
        parentCategoryId: CAT_HAIR,
        name: 'Precision Cuts',
        slug: 'precision-cuts',
        description: null,
        iconKey: 'brush',
        displayOrder: 1,
        status: 'active',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        servicesCount: 0,
        branchSettings: {
          isVisible: true,
          branchDisplayOrder: null,
          isInherited: true,
        },
        media: [],
        children: [],
        services: [],
      },
    ],
  },
  {
    id: CAT_EMPTY,
    organizationId: ORG_ID,
    parentCategoryId: null,
    name: 'Bridal Lounge',
    slug: 'bridal-lounge',
    description: 'Pre-bridal wellness & makeup',
    iconKey: 'crown',
    displayOrder: 2,
    status: 'inactive',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    servicesCount: 0,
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

const activeClients: QueryClient[] = [];

function renderWithProviders(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  activeClients.push(queryClient);
  return render(
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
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
    selectedOrganization: { id: ORG_ID, name: 'Aura Salon', slug: 'aura-salon', status: 'active' },
    selectedBranch: { id: BRANCH_MAIN, name: 'Flagship Studio', code: 'MAIN', status: 'active' },
    availableOrganizations: [{ id: ORG_ID, name: 'Aura Salon', slug: 'aura-salon', status: 'active' }],
    availableBranches: [
      { id: BRANCH_MAIN, organizationId: ORG_ID, name: 'Flagship Studio', code: 'MAIN', status: 'active' },
    ],
  });
}

describe('Module 10 — Service Category Management Parity', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await act(async () => {
      seedAuth(ownerUser);
    });

    jest.spyOn(apiClient, 'get').mockResolvedValue({
      data: [
        {
          id: BRANCH_MAIN,
          organizationId: ORG_ID,
          name: 'Flagship Studio',
          code: 'MAIN',
          status: 'active',
        },
      ],
      meta: { total: 1, page: 1, limit: 25, totalPages: 1 },
    } as never);

    jest.spyOn(serviceCategoryApi, 'fetchCategoryTree').mockResolvedValue({
      items: mockCategories,
      meta: {
        total: mockCategories.length,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    jest.spyOn(serviceCategoryApi, 'checkSlugAvailability').mockResolvedValue({
      isAvailable: true,
      slug: 'skin-care',
      suggestedSlug: 'skin-care',
    });
    jest.spyOn(serviceCategoryApi, 'createCategory').mockResolvedValue({
      ...mockCategories[1]!,
      id: 'cat-created-3',
      name: 'Skin Care',
      slug: 'skin-care',
    });
    jest.spyOn(serviceCategoryApi, 'updateCategory').mockResolvedValue({
      ...mockCategories[0]!,
      name: 'Hair Studio Pro',
    });
    jest.spyOn(serviceCategoryApi, 'updateCategoryStatus').mockResolvedValue({
      category: { ...mockCategories[0]!, status: 'inactive' },
      affectedServicesCount: 1,
      message: 'Category status updated',
    });
    jest.spyOn(serviceCategoryApi, 'deleteCategory').mockResolvedValue({
      success: true,
      message: 'Deleted successfully',
    });
    jest.spyOn(serviceCategoryApi, 'reorderCategories').mockResolvedValue({
      success: true,
      updatedCount: 2,
    });
    jest.spyOn(serviceCategoryApi, 'updateBranchSettings').mockResolvedValue({
      settings: {
        id: 'bs-1',
        categoryId: CAT_HAIR,
        branchId: BRANCH_MAIN,
        isVisible: false,
        branchDisplayOrder: 2,
        isInherited: false,
      },
      warning: {
        code: 'ACTIVE_STAFF_ASSIGNMENTS',
        message: '1 staff member has active assignments at this branch.',
        affectedStaffCount: 1,
        affectedServicesCount: 1,
        affectedStaff: [{ id: 'st-1', name: 'Ava Stylist' }],
      },
      message: 'Branch settings updated',
    });
    jest.spyOn(serviceCategoryApi, 'uploadCategoryMedia').mockResolvedValue({
      id: 'media-1',
      mediaType: 'thumbnail',
      mediaUrl: 'https://picsum.photos/seed/cat/600/600',
      altText: 'Hair Studio thumbnail',
      displayOrder: 0,
    });
  });

  afterEach(async () => {
    for (const qc of activeClients) {
      qc.clear();
    }
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('enforces RBAC on More navigation and RoutePermissionGate', async () => {
    await act(async () => {
      seedAuth(marketingUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    await fireEvent.press(screen.getByTestId('more-service-categories-button'));
    expect(mockPush).toHaveBeenCalledWith('/(staff)/service-categories');

    await act(async () => {
      seedAuth(serviceStaffUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.queryByTestId('more-service-categories-button')).toBeNull();

    await renderWithProviders(<ServiceCategoryScreen />);
    expect(screen.getByText('Permission Required')).toBeTruthy();
  });

  it('always renders Grid view with subcategories, Services modal, Reorder & Delete Safeguard', async () => {
    await renderWithProviders(<ServiceCategoryScreen />);

    await waitFor(() => {
      expect(screen.getByTestId(`category-grid-card-${CAT_HAIR}`)).toBeTruthy();
      expect(screen.getByTestId(`subcategory-row-${CAT_SUB_CUT}`)).toBeTruthy();
    });

    expect(screen.queryByTestId('service-category-view-list')).toBeNull();
    expect(screen.queryByTestId('service-category-view-grid')).toBeNull();

    // Open assigned services modal
    await fireEvent.press(screen.getByTestId(`grid-view-services-btn-${CAT_HAIR}`));
    await waitFor(() => {
      expect(screen.getByTestId('category-services-modal')).toBeTruthy();
      expect(screen.getByTestId('category-service-row-srv-1')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('category-services-close-btn'));

    // Reorder global hierarchy
    await fireEvent.press(screen.getByTestId(`grid-move-down-${CAT_HAIR}`));
    await waitFor(() => {
      expect(serviceCategoryApi.reorderCategories).toHaveBeenCalledWith(
        [
          { id: CAT_EMPTY, displayOrder: 1 },
          { id: CAT_HAIR, displayOrder: 2 },
        ],
        { organizationId: ORG_ID },
      );
    });

    // Delete safeguard blocks non-empty category with Close / Deactivate Instead buttons
    await fireEvent.press(screen.getByTestId(`grid-delete-btn-${CAT_HAIR}`));
    await waitFor(() => {
      expect(screen.getByTestId('grid-delete-confirm-dialog')).toBeTruthy();
      expect(screen.getByTestId('grid-delete-cancel-btn')).toBeTruthy();
      expect(screen.queryByTestId('grid-delete-confirm-btn')).toBeNull();
    });
    await fireEvent.press(screen.getByTestId('grid-delete-cancel-btn'));
    expect(serviceCategoryApi.deleteCategory).not.toHaveBeenCalled();

    // Empty category shows red Delete Category button and deletes
    await fireEvent.press(screen.getByTestId(`grid-delete-btn-${CAT_EMPTY}`));
    await waitFor(() => {
      expect(screen.getByTestId('grid-delete-confirm-btn')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('grid-delete-confirm-btn'));
    await waitFor(() => {
      expect(serviceCategoryApi.deleteCategory).toHaveBeenCalledWith(CAT_EMPTY, {
        organizationId: ORG_ID,
      });
    });

    // Single status toggle triggers updateCategoryStatus exactly once without double toggling
    await fireEvent(
      screen.getByTestId(`grid-status-toggle-${CAT_HAIR}`),
      'valueChange',
      false,
    );
    await waitFor(() => {
      expect(serviceCategoryApi.updateCategoryStatus).toHaveBeenCalledTimes(1);
      expect(serviceCategoryApi.updateCategoryStatus).toHaveBeenCalledWith(
        CAT_HAIR,
        'inactive',
        { organizationId: ORG_ID },
      );
    });
  });

  it('creates a new category with auto-slug, live availability check, and curated icon picker', async () => {
    await renderWithProviders(<ServiceCategoryScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('service-category-new-btn')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('service-category-new-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('category-form-modal')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('category-name-input'),
      'Skin Care',
    );
    await waitFor(() => {
      expect(screen.getByTestId('category-slug-input').props.value).toBe(
        'skin-care',
      );
    });

    // Open curated icon picker and select 'flower'
    await fireEvent.press(screen.getByTestId('category-icon-selector-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('category-icon-picker')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('icon-option-flower'));

    await fireEvent.press(screen.getByTestId('category-form-submit-btn'));
    await waitFor(() => {
      expect(serviceCategoryApi.createCategory).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Skin Care',
          slug: 'skin-care',
          iconKey: 'flower',
          status: 'active',
        }),
        { organizationId: ORG_ID },
      );
    });
  });

  it('updates branch visibility, displays active staff warning, and saves branch rank', async () => {
    await renderWithProviders(
      <ServiceCategoryScreen initialTab="branch-availability" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId(`branch-category-row-${CAT_HAIR}`)).toBeTruthy();
    });

    await fireEvent.press(
      screen.getByTestId(`branch-visibility-toggle-${CAT_HAIR}`),
    );
    await waitFor(() => {
      expect(serviceCategoryApi.updateBranchSettings).toHaveBeenCalledWith(
        CAT_HAIR,
        BRANCH_MAIN,
        { isVisible: false },
        { organizationId: ORG_ID },
      );
      expect(screen.getByTestId('branch-availability-warning')).toBeTruthy();
      expect(screen.getByText(/Ava Stylist/)).toBeTruthy();
    });

    // Edit localized rank override
    await fireEvent.press(
      screen.getByTestId(`branch-rank-edit-btn-${CAT_HAIR}`),
    );
    await fireEvent.changeText(
      screen.getByTestId(`branch-rank-input-${CAT_HAIR}`),
      '3a',
    );
    expect(
      screen.getByTestId(`branch-rank-input-${CAT_HAIR}`).props.value,
    ).toBe('3');
    await fireEvent.press(screen.getByTestId(`branch-rank-save-${CAT_HAIR}`));
    await waitFor(() => {
      expect(serviceCategoryApi.updateBranchSettings).toHaveBeenCalledWith(
        CAT_HAIR,
        BRANCH_MAIN,
        { branchDisplayOrder: 3 },
        { organizationId: ORG_ID },
      );
    });
  });

  it('saves portal appearance thumbnail and updates live customer preview', async () => {
    await renderWithProviders(
      <ServiceCategoryScreen initialTab="portal-appearance" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('portal-appearance-tab')).toBeTruthy();
      expect(screen.getByTestId('category-portal-preview')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('portal-shuffle-thumb-btn'));
    await fireEvent.changeText(
      screen.getByTestId('portal-thumbnail-alt-input'),
      'Luxury Hair Studio Thumbnail',
    );

    await fireEvent.press(screen.getByTestId('portal-save-appearance-btn'));
    await waitFor(() => {
      expect(serviceCategoryApi.uploadCategoryMedia).toHaveBeenCalledWith(
        CAT_HAIR,
        expect.objectContaining({
          mediaType: 'thumbnail',
          altText: 'Luxury Hair Studio Thumbnail',
        }),
        { organizationId: ORG_ID },
      );
    });
  });

  it('uses backend pagination (limit 10), status filter, debounced search, and infinite scroll', async () => {
    const page2Category = {
      ...mockCategories[1]!,
      id: 'cat-page-2',
      name: 'Page Two Spa',
      slug: 'page-two-spa',
      displayOrder: 11,
    };

    const fetchSpy = jest
      .spyOn(serviceCategoryApi, 'fetchCategoryTree')
      .mockImplementation(async (query) => {
        if (query?.page === 2) {
          return {
            items: [page2Category],
            meta: {
              total: 11,
              page: 2,
              limit: 10,
              totalPages: 2,
              hasNextPage: false,
              hasPreviousPage: true,
            },
          };
        }
        return {
          items: mockCategories,
          meta: {
            total: 11,
            page: 1,
            limit: 10,
            totalPages: 2,
            hasNextPage: true,
            hasPreviousPage: false,
          },
        };
      });

    await renderWithProviders(<ServiceCategoryScreen />);

    await waitFor(() => {
      expect(screen.getByTestId(`category-grid-card-${CAT_HAIR}`)).toBeTruthy();
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
          status: 'all',
          organizationId: ORG_ID,
          branchId: BRANCH_MAIN,
        }),
      );
    });

    // Infinite scroll triggers page 2 fetch with limit 10
    await fireEvent(screen.getByTestId('category-grid-list'), 'endReached');
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 2,
          limit: 10,
        }),
      );
      expect(screen.getByTestId('category-grid-card-cat-page-2')).toBeTruthy();
    });

    // Backend status filter triggers page 1 fetch with status='inactive'
    await fireEvent.press(screen.getByTestId('service-category-status-inactive'));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
          status: 'inactive',
        }),
      );
    });

    // Debounced search sends search query to backend
    await fireEvent.changeText(
      screen.getByTestId('service-category-search-input'),
      'Hair',
    );
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
          status: 'inactive',
          search: 'Hair',
        }),
      );
    });
  });
});
