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
  CustomerPackagePortalScreen,
  PackageCreateScreen,
  PackageDetailScreen,
  PackageListScreen,
  PackagePurchasesScreen,
  servicePackagesApi,
  type PackagePurchaseDetailRecord,
  type PackagePurchaseRecord,
  type ServicePackageDetailRecord,
  type ServicePackageRecord,
} from '@/features/service-packages';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockRouteParams: { id?: string } = { id: 'pkg-1' };

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
  }),
  useLocalSearchParams: () => mockRouteParams,
  useSegments: () => ['(staff)', 'service-packages'],
  Redirect: () => null,
}));

const ORG_ID = 'org-pkg-1';
const BRANCH_MAIN = 'branch-main-1';
const BRANCH_WEST = 'branch-west-2';
const PKG_1 = 'pkg-1';
const PUR_1 = 'pur-1';
const SVC_1 = 'svc-haircut-1';
const SVC_2 = 'svc-spa-2';
const CUST_1 = 'cust-1';

const ownerUser: AuthenticatedUser = {
  id: 'u-owner-1',
  email: 'owner@salon.in',
  displayName: 'Aarav Owner',
  role: 'OWNER',
  roleSlug: OFFICIAL_ROLE_SLUGS.OWNER,
  roles: ['OWNER'],
  permissions: [
    'service_packages.view',
    'service_packages.create',
    'service_packages.edit',
    'service_packages.delete',
    'service_packages.branch_availability',
    'service_packages.sell',
    'service_packages.purchase_history',
    'service_packages.redeem',
    'service_packages.reverse_redemption',
    'service_packages.cancel_purchase',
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

const mockPkg1: ServicePackageRecord = {
  id: PKG_1,
  organizationId: ORG_ID,
  name: 'Bridal Glow Pack',
  slug: 'bridal-glow-pack',
  description: 'Complete bridal hair and spa sessions',
  packagePriceAmount: 3500,
  validityType: 'days_from_purchase',
  validityDays: 90,
  fixedExpiryDate: null,
  usageLimitType: 'fixed_count',
  availableEverywhere: false,
  enabledBranchCount: 1,
  imageUrl: null,
  status: 'active',
  activeCustomerPurchasesCount: 4,
  itemCount: 1,
  items: [
    {
      id: 'pi-1',
      serviceId: SVC_1,
      serviceName: 'Luxury Haircut',
      quantityIncluded: 3,
      basePriceAmount: 1500,
      baseDurationMinutes: 60,
    },
  ],
  metrics: {
    catalogValueAmount: 4500,
    packagePriceAmount: 3500,
    savingsAmount: 1000,
    savingsPercentage: 22.2,
    isCatalogLowerThanPackagePrice: false,
    estimatedTotalDurationMinutes: 180,
    totalSessionsIncluded: 3,
  },
};

const mockPkgDetail: ServicePackageDetailRecord = {
  ...mockPkg1,
  items: [
    {
      id: 'pi-1',
      serviceId: SVC_1,
      quantityIncluded: 3,
      service: {
        id: SVC_1,
        name: 'Luxury Haircut',
        basePriceAmount: 1500,
        baseDurationMinutes: 60,
        categoryName: 'Hair Studio',
      },
    },
  ],
  branchAvailability: [
    {
      branchId: BRANCH_MAIN,
      branchName: 'Flagship Studio',
      isAvailable: true,
    },
    {
      branchId: BRANCH_WEST,
      branchName: 'Westside Lounge',
      isAvailable: false,
    },
  ],
  mismatchWarnings: [],
  purchaseSummary: { active: 4 },
};

const mockPurchase: PackagePurchaseRecord = {
  id: PUR_1,
  packageId: PKG_1,
  packageName: 'Bridal Glow Pack',
  customerId: CUST_1,
  branchId: BRANCH_MAIN,
  purchaseDate: '2026-12-01',
  expiryDate: '2026-12-25',
  pricePaidAmount: 3500,
  catalogPriceSnapshot: 4500,
  usageLimitType: 'fixed_count',
  status: 'active',
  daysRemaining: 4,
  isExpiringSoon: true,
  customer: {
    id: CUST_1,
    fullName: 'Priya Client',
    phoneNumber: '+919876543210',
    email: 'priya@client.in',
  },
  branch: { id: BRANCH_MAIN, name: 'Flagship Studio', code: 'MAIN' },
  items: [
    {
      purchaseItemId: 'ppi-1',
      serviceId: SVC_1,
      serviceName: 'Luxury Haircut',
      servicePriceSnapshot: 1500,
      quantityIncluded: 3,
      quantityUsed: 1,
      quantityRemaining: 2,
    },
  ],
};

const mockPurchaseDetail: PackagePurchaseDetailRecord = {
  ...mockPurchase,
  settlement: {
    paidAmount: 3500,
    consumedValueAmount: 1500,
    maxRefundableAmount: 2000,
  },
  usageLogs: [
    {
      id: 'log-1',
      serviceId: SVC_1,
      serviceName: 'Luxury Haircut',
      quantityUsed: 1,
      usedAt: '2026-12-10T10:00:00.000Z',
      staffName: 'Ava Stylist',
      isReversed: false,
      branch: { id: BRANCH_MAIN, name: 'Flagship Studio' },
    },
  ],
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

describe('Module 12 — Service Packages Mobile Feature', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteParams = { id: PKG_1 };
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

    jest.spyOn(servicePackagesApi, 'listPackages').mockResolvedValue({
      items: [mockPkg1],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      pagination: { hasNextPage: false, hasPreviousPage: false },
    });

    jest.spyOn(servicePackagesApi, 'getExpiringPurchases').mockResolvedValue({
      items: [mockPurchase],
      total: 1,
      page: 1,
      limit: 1,
      totalPages: 1,
      pagination: { hasNextPage: false, hasPreviousPage: false },
    });

    jest
      .spyOn(servicePackagesApi, 'getPackageDetail')
      .mockResolvedValue(mockPkgDetail);
    jest
      .spyOn(servicePackagesApi, 'checkSlug')
      .mockResolvedValue({ available: true });
    jest.spyOn(servicePackagesApi, 'lookupServices').mockResolvedValue([
      {
        id: SVC_1,
        name: 'Luxury Haircut',
        basePriceAmount: 1500,
        baseDurationMinutes: 60,
      },
      {
        id: SVC_2,
        name: 'Keratin Spa',
        basePriceAmount: 2000,
        baseDurationMinutes: 90,
      },
    ]);
    jest.spyOn(servicePackagesApi, 'lookupBranches').mockResolvedValue([
      { id: BRANCH_MAIN, name: 'Flagship Studio', code: 'MAIN', status: 'active' },
      { id: BRANCH_WEST, name: 'Westside Lounge', code: 'WEST', status: 'active' },
    ]);
    jest.spyOn(servicePackagesApi, 'lookupCustomers').mockResolvedValue([
      {
        id: CUST_1,
        fullName: 'Priya Client',
        phoneNumber: '+919876543210',
        email: 'priya@client.in',
      },
    ]);
    jest.spyOn(servicePackagesApi, 'lookupStaff').mockResolvedValue([
      { id: 'st-1', employeeCode: 'EMP-01', displayName: 'Ava Stylist' },
    ]);
    jest
      .spyOn(servicePackagesApi, 'getBranchAvailability')
      .mockResolvedValue({
        availableEverywhere: false,
        branches: [
          {
            branchId: BRANCH_MAIN,
            branchName: 'Flagship Studio',
            isAvailable: true,
          },
        ],
      });
  });

  afterEach(() => {
    for (const qc of activeClients) {
      qc.clear();
    }
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('excludes Super Admin and enforces RBAC on StaffMoreScreen and PackageListScreen', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    await fireEvent.press(screen.getByTestId('more-service-packages-button'));
    expect(mockPush).toHaveBeenCalledWith('/(staff)/service-packages');

    await act(async () => {
      seedAuth(superAdminUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.queryByTestId('more-sa-service-packages-button')).toBeNull();
    expect(screen.queryByTestId('more-service-packages-button')).toBeNull();

    await renderWithProviders(<PackageListScreen />);
    expect(screen.getByText('Permission Required')).toBeTruthy();
  });

  it('lists packages with pagination (limit 10), expiring alert, status switch, and delete dialog', async () => {
    const page2Pkg: ServicePackageRecord = {
      ...mockPkg1,
      id: 'pkg-page-2',
      name: 'Page Two Spa Bundle',
      slug: 'page-two-spa-bundle',
    };

    const listSpy = jest
      .spyOn(servicePackagesApi, 'listPackages')
      .mockImplementation(async (params) => {
        if (params?.page === 2) {
          return {
            items: [page2Pkg],
            total: 11,
            page: 2,
            limit: 10,
            totalPages: 2,
            pagination: { hasNextPage: false, hasPreviousPage: true },
          };
        }
        return {
          items: [mockPkg1],
          total: 11,
          page: 1,
          limit: 10,
          totalPages: 2,
          pagination: { hasNextPage: true, hasPreviousPage: false },
        };
      });

    const statusSpy = jest
      .spyOn(servicePackagesApi, 'updatePackageStatus')
      .mockResolvedValue({ ...mockPkg1, status: 'inactive' });
    const deleteSpy = jest
      .spyOn(servicePackagesApi, 'deletePackage')
      .mockResolvedValue({ success: true });

    await renderWithProviders(<PackageListScreen />);

    await waitFor(() => {
      expect(screen.getByTestId(`package-card-${PKG_1}`)).toBeTruthy();
      expect(screen.getByTestId('packages-expiring-banner')).toBeTruthy();
      expect(listSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
          branchId: BRANCH_MAIN,
        }),
      );
    });

    await fireEvent(
      screen.getByTestId('service-packages-infinite-list'),
      'endReached',
    );
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2, limit: 10 }),
      );
      expect(screen.getByTestId('package-card-pkg-page-2')).toBeTruthy();
    });

    // Toggle package status inline
    await fireEvent(
      screen.getByTestId(`package-status-switch-${PKG_1}`),
      'valueChange',
      false,
    );
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(PKG_1, 'inactive');
    });

    // Open Action Sheet -> Delete Package
    await fireEvent.press(screen.getByTestId(`package-actions-btn-${PKG_1}`));
    await waitFor(() => {
      expect(screen.getByTestId('package-action-delete')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('package-action-delete'));
    await waitFor(() => {
      expect(screen.getByTestId('package-delete-dialog')).toBeTruthy();
    });
    const confirmBtns = screen.getAllByText('Delete Package');
    await fireEvent.press(confirmBtns[confirmBtns.length - 1]!);
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(PKG_1);
    });
  });

  it('creates a service package with service composition, savings calculation, and branch rules', async () => {
    const createSpy = jest
      .spyOn(servicePackagesApi, 'createPackage')
      .mockResolvedValue({ ...mockPkg1, id: 'pkg-created-2' });

    await renderWithProviders(<PackageCreateScreen />);

    await waitFor(() => {
      expect(screen.getByTestId(`package-add-svc-${SVC_1}`)).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('package-name-input'),
      'Weekend Glow Pack',
    );
    await fireEvent.press(screen.getByTestId(`package-add-svc-${SVC_1}`));
    await fireEvent.changeText(
      screen.getByTestId(`package-qty-input-${SVC_1}`),
      '2',
    );
    await fireEvent.changeText(
      screen.getByTestId('package-price-input'),
      '2499',
    );

    await fireEvent.press(screen.getByTestId('package-create-submit-btn'));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Weekend Glow Pack',
          packagePriceAmount: 2499,
          validityType: 'days_from_purchase',
          validityDays: 90,
          usageLimitType: 'fixed_count',
          availableEverywhere: true,
          status: 'active',
          items: [{ serviceId: SVC_1, quantityIncluded: 2 }],
        }),
      );
      expect(mockReplace).toHaveBeenCalledWith(
        '/(staff)/service-packages/pkg-created-2',
      );
    });
  });

  it('edits composition & branch availability on PackageDetailScreen and handles Sell / Redeem / Reverse / Cancel ledger', async () => {
    jest.spyOn(servicePackagesApi, 'listPurchases').mockResolvedValue({
      items: [mockPurchase],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      pagination: { hasNextPage: false, hasPreviousPage: false },
    });
    jest
      .spyOn(servicePackagesApi, 'getPurchaseDetail')
      .mockResolvedValue(mockPurchaseDetail);
    const replaceCompSpy = jest
      .spyOn(servicePackagesApi, 'replaceComposition')
      .mockResolvedValue({ success: true });
    const branchAvailSpy = jest
      .spyOn(servicePackagesApi, 'updateBranchAvailability')
      .mockResolvedValue({ success: true });
    const sellSpy = jest
      .spyOn(servicePackagesApi, 'sellPackage')
      .mockResolvedValue(mockPurchase);
    const redeemSpy = jest
      .spyOn(servicePackagesApi, 'redeemPackage')
      .mockResolvedValue({ idempotentReplay: false });
    const reverseSpy = jest
      .spyOn(servicePackagesApi, 'reverseRedemption')
      .mockResolvedValue({ success: true });
    const cancelPreviewSpy = jest
      .spyOn(servicePackagesApi, 'getCancellationPreview')
      .mockResolvedValue({
        paidAmount: 3500,
        consumedValueAmount: 1500,
        maxRefundableAmount: 2000,
      });
    const cancelSpy = jest
      .spyOn(servicePackagesApi, 'cancelPurchase')
      .mockResolvedValue({ success: true });

    await renderWithProviders(<PackageDetailScreen initialTab="overview" />);

    await waitFor(() => {
      expect(screen.getByTestId('package-composition-tab')).toBeTruthy();
    });

    // Edit Composition
    await fireEvent.press(screen.getByTestId('package-edit-composition-btn'));
    await waitFor(() => {
      expect(screen.getByTestId(`package-comp-qty-${SVC_1}`)).toBeTruthy();
    });
    await fireEvent.changeText(
      screen.getByTestId(`package-comp-qty-${SVC_1}`),
      '4',
    );
    await fireEvent.press(screen.getByTestId('package-comp-save-btn'));
    await waitFor(() => {
      expect(replaceCompSpy).toHaveBeenCalledWith(PKG_1, [
        { serviceId: SVC_1, quantityIncluded: 4 },
      ]);
    });

    // Branch Availability
    await fireEvent.press(screen.getByText('Branch Availability'));
    await waitFor(() => {
      expect(screen.getByTestId('package-branches-tab')).toBeTruthy();
    });
    await fireEvent(
      screen.getByTestId(`package-branch-switch-${BRANCH_WEST}`),
      'valueChange',
      true,
    );
    await fireEvent.press(screen.getByTestId('package-branch-save-btn'));
    await waitFor(() => {
      expect(branchAvailSpy).toHaveBeenCalledWith(
        PKG_1,
        expect.objectContaining({
          availableEverywhere: false,
          branches: [
            { branchId: BRANCH_MAIN, isAvailable: true },
            { branchId: BRANCH_WEST, isAvailable: true },
          ],
        }),
      );
    });

    // Sell Package
    await fireEvent.press(screen.getByTestId('package-detail-sell-btn'));
    await waitFor(() => {
      expect(screen.getByTestId(`sell-customer-option-${CUST_1}`)).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId(`sell-customer-option-${CUST_1}`));
    await fireEvent.press(screen.getByTestId('sell-submit-btn'));
    await waitFor(() => {
      expect(sellSpy).toHaveBeenCalledWith(
        PKG_1,
        expect.objectContaining({
          customerId: CUST_1,
          branchId: BRANCH_MAIN,
          pricePaidAmount: 3500,
        }),
      );
    });

    // Purchases Screen -> Redeem + Reverse + Cancel
    await renderWithProviders(<PackagePurchasesScreen initialMode="all" />);
    await waitFor(() => {
      expect(screen.getByTestId(`purchase-card-${PUR_1}`)).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId(`purchase-redeem-btn-${PUR_1}`));
    await waitFor(() => {
      expect(screen.getByTestId('redeem-package-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('redeem-submit-btn'));
    await waitFor(() => {
      expect(redeemSpy).toHaveBeenCalledWith(
        PUR_1,
        expect.objectContaining({
          serviceId: SVC_1,
          branchId: BRANCH_MAIN,
          quantityUsed: 1,
        }),
      );
    });

    await fireEvent.press(screen.getByTestId(`purchase-view-ledger-${PUR_1}`));
    await waitFor(() => {
      expect(screen.getByTestId('purchase-usage-log-log-1')).toBeTruthy();
    });

    // Reverse log
    await fireEvent.press(screen.getByTestId('purchase-reverse-btn-log-1'));
    await fireEvent.changeText(
      screen.getByTestId('purchase-reverse-reason-input'),
      'Wrong service clicked',
    );
    await fireEvent.press(screen.getByTestId('purchase-reverse-confirm-btn'));
    await waitFor(() => {
      expect(reverseSpy).toHaveBeenCalledWith(
        PUR_1,
        'log-1',
        'Wrong service clicked',
      );
    });

    // Cancel & settlement preview
    await fireEvent.press(screen.getByTestId('purchase-start-cancel-btn'));
    await waitFor(() => {
      expect(cancelPreviewSpy).toHaveBeenCalledWith(PUR_1);
      expect(screen.getByTestId('purchase-cancel-panel')).toBeTruthy();
    });
    await fireEvent.changeText(
      screen.getByTestId('purchase-cancel-reason-input'),
      'Customer relocation',
    );
    await fireEvent.press(screen.getByTestId('purchase-confirm-cancel-btn'));
    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledWith(
        PUR_1,
        expect.objectContaining({
          reason: 'Customer relocation',
          refundAmount: 2000,
        }),
      );
    });
  });

  it('supports Customer Portal profile verification and package usage history viewing', async () => {
    await act(async () => {
      seedAuth(customerUser);
    });

    let linked = false;
    jest
      .spyOn(servicePackagesApi, 'getMyPackages')
      .mockImplementation(async () => ({
        linked,
        customer: linked
          ? { id: CUST_1, fullName: 'Priya Client', email: 'priya@client.in' }
          : null,
        items: linked ? [mockPurchase] : [],
        total: linked ? 1 : 0,
        page: 1,
        limit: 10,
        totalPages: 1,
        pagination: { hasNextPage: false, hasPreviousPage: false },
      }));

    const initSpy = jest
      .spyOn(servicePackagesApi, 'initiateCustomerLink')
      .mockResolvedValue({
        challengeId: 'chl-1',
        maskedDestination: 'p***@client.in',
        devOtp: '123456',
      });
    const verifySpy = jest
      .spyOn(servicePackagesApi, 'verifyCustomerLink')
      .mockImplementation(async () => {
        linked = true;
        return { success: true };
      });
    jest
      .spyOn(servicePackagesApi, 'getMyPurchaseDetail')
      .mockResolvedValue(mockPurchaseDetail);

    await renderWithProviders(<CustomerPackagePortalScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('portal-link-profile-card')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('portal-identifier-input'),
      'priya@client.in',
    );
    await fireEvent.press(screen.getByTestId('portal-send-otp-btn'));
    await waitFor(() => {
      expect(initSpy).toHaveBeenCalledWith({ email: 'priya@client.in' });
      expect(screen.getByTestId('portal-otp-input')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('portal-otp-input'), '123456');
    await fireEvent.press(screen.getByTestId('portal-verify-otp-btn'));

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith({
        challengeId: 'chl-1',
        otpOrToken: '123456',
      });
      expect(screen.getByTestId('portal-verified-banner')).toBeTruthy();
      expect(screen.getByTestId(`portal-purchase-card-${PUR_1}`)).toBeTruthy();
    });

    await fireEvent.press(
      screen.getByTestId(`portal-toggle-history-${PUR_1}`),
    );
    await waitFor(() => {
      expect(screen.getByText(/Luxury Haircut × 1/)).toBeTruthy();
    });
  });
});
