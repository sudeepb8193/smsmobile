import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthenticatedUser } from '@/types';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useInfinitePagination } from '@/hooks';
import { SMSInfiniteList } from '@/components';
import {
  extractPageMeta,
  flattenInfinitePages,
  getNextPageParamFromMeta,
} from '@/lib/query/pagination';
import {
  OrganisationListScreen,
  superAdminOrganisationApi,
  type SuperAdminOrganisationItem,
} from '@/features/super-admin-organisations';

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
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

const superAdminUser: AuthenticatedUser = {
  id: 'sa-1',
  displayName: 'Platform SaaS Owner',
  email: 'superadmin@salonflow.in',
  organizationId: null,
  organizationName: null,
  organizationLogo: null,
  businessType: null,
  organization: null,
  status: 'active',
  role: 'Super Admin',
  roleSlug: 'super-admin',
  roles: ['super-admin'],
  permissions: ['organizations.view', 'organizations.create', 'organizations.edit'],
  effectivePermissions: [],
};

const makeOrg = (id: string, code: string, name: string): SuperAdminOrganisationItem => ({
  id,
  name,
  code,
  slug: code.toLowerCase(),
  businessType: 'salon',
  operatingMode: 'INDIVIDUAL_WEBSITE',
  status: 'active',
  createdAt: '2026-01-10T00:00:00.000Z',
  subscription: { planName: 'Pro', maxBranches: 3, maxUsers: 15, status: 'active' },
  _count: { branches: 1, users: 2 },
});

describe('App-Wide Infinite Scroll Pagination Foundation', () => {
  jest.setTimeout(15000);

  afterEach(() => {
    activeClients.forEach((c) => c.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('normalizes meta/pagination envelopes and deduplicates flattened pages by id', () => {
    const page1 = {
      data: [
        { id: '1', name: 'Alpha' },
        { id: '2', name: 'Beta' },
      ],
      meta: { page: 1, limit: 2, total: 3, totalPages: 2 },
    };
    const page2 = {
      data: [
        { id: '2', name: 'Beta Updated' },
        { id: '3', name: 'Gamma' },
      ],
      meta: { page: 2, limit: 2, total: 3, totalPages: 2 },
    };

    expect(extractPageMeta(page1)).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
      hasNextPage: true,
    });
    expect(getNextPageParamFromMeta(page1)).toBe(2);
    expect(getNextPageParamFromMeta(page2)).toBeUndefined();

    const flattened = flattenInfinitePages([page1, page2]);
    expect(flattened).toEqual([
      { id: '1', name: 'Alpha' },
      { id: '2', name: 'Beta' },
      { id: '3', name: 'Gamma' },
    ]);
  });

  it('loads subsequent pages on end-reached and handles inline next-page error retry in SMSInfiniteList', async () => {
    const fetchPage = jest
      .fn()
      .mockResolvedValueOnce({
        data: [{ id: 'item-1', label: 'First Service' }],
        meta: { page: 1, limit: 1, total: 2, totalPages: 2 },
      })
      .mockRejectedValueOnce(new Error('Temporary timeout'))
      .mockResolvedValueOnce({
        data: [{ id: 'item-2', label: 'Second Service' }],
        meta: { page: 2, limit: 1, total: 2, totalPages: 2 },
      });

    function DemoInfiniteScreen() {
      const pager = useInfinitePagination<{ id: string; label: string }>({
        queryKey: ['demo-infinite'],
        queryFn: (page) => fetchPage(page),
      });

      return (
        <SMSInfiniteList
          testID="demo-flatlist"
          data={pager.items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <Text>{item.label}</Text>}
          isLoading={pager.isLoading}
          isError={pager.isError}
          error={pager.error}
          isRefetching={pager.isRefetching}
          isFetchingNextPage={pager.isFetchingNextPage}
          isFetchNextPageError={pager.isFetchNextPageError}
          hasNextPage={pager.hasNextPage}
          totalCount={pager.total}
          onLoadMore={pager.loadMore}
          onRefresh={pager.refresh}
          onRetryNextPage={pager.retryNextPage}
        />
      );
    }

    await renderWithProviders(<DemoInfiniteScreen />);

    await waitFor(() => {
      expect(screen.getByText('First Service')).toBeTruthy();
    });

    await fireEvent(screen.getByTestId('demo-flatlist'), 'endReached');

    await waitFor(() => {
      expect(screen.getByTestId('infinite-list-next-error')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('infinite-list-retry-next-button'));

    await waitFor(() => {
      expect(screen.getByText('Second Service')).toBeTruthy();
      expect(screen.getByTestId('infinite-list-end')).toBeTruthy();
      expect(screen.getByText('Showing all 2 items')).toBeTruthy();
    });
    expect(fetchPage).toHaveBeenCalledTimes(3);
  });

  it('paginates OrganisationListScreen infinitely across pages via onEndReached', async () => {
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: superAdminUser });
    });

    const listSpy = jest
      .spyOn(superAdminOrganisationApi, 'list')
      .mockImplementation(async (filters) => {
        if ((filters?.page ?? 1) === 1) {
          return {
            data: [makeOrg('org-1', 'GLAM01', 'Glamour Salon')],
            meta: { total: 2, page: 1, limit: 1, totalPages: 2 },
          };
        }
        return {
          data: [makeOrg('org-2', 'LUNA02', 'Luna Wellness Spa')],
          meta: { total: 2, page: 2, limit: 1, totalPages: 2 },
        };
      });

    jest
      .spyOn(superAdminOrganisationApi, 'getMarketplaceSetting')
      .mockResolvedValue({ marketplaceEnabled: true });

    await renderWithProviders(<OrganisationListScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('organisation-card-GLAM01')).toBeTruthy();
    });

    await fireEvent(screen.getByTestId('organisations-list'), 'endReached');

    await waitFor(() => {
      expect(screen.getByTestId('organisation-card-LUNA02')).toBeTruthy();
      expect(screen.getByTestId('infinite-list-end')).toBeTruthy();
    });

    expect(listSpy).toHaveBeenCalledWith(expect.objectContaining({ page: 1 }));
    expect(listSpy).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
  });
});
