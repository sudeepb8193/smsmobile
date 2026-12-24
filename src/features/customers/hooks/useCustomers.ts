import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { normalizeApiError } from '@/lib/api/errors';
import { useToast } from '@/hooks';
import { customersApi } from '../api/customers.api';
import type {
  CreateCustomerPayload,
  CrmSegmentRecord,
  CustomerAddressRecord,
  CustomerListQuery,
  CustomerPreferencesRecord,
  CustomerRecord,
  ExecuteCustomerMergePayload,
  PaginatedCustomerResponse,
  QuarantinedRefundRecord,
  QuickAddCustomerPayload,
  SegmentMemberRecord,
  UpdateCustomerPayload,
} from '../types';

export const DEFAULT_CUSTOMER_PAGE_LIMIT = 10;

// -----------------------------------------------------------------------------
// STAFF DIRECTORY QUERIES (INFINITE SCROLL + BOUNDED LOOKUP)
// -----------------------------------------------------------------------------

export function useInfiniteCustomersList(
  params: CustomerListQuery = {},
  orgId?: string | null,
  options: { enabled?: boolean } = {},
) {
  const {
    limit = DEFAULT_CUSTOMER_PAGE_LIMIT,
    search = '',
    status = '',
    registrationSource = '',
    registeredBranchId = '',
    marketingOptIn = '',
  } = params;

  const filterKey = {
    limit,
    search,
    status,
    registrationSource,
    registeredBranchId,
    marketingOptIn:
      marketingOptIn === undefined ? '' : String(marketingOptIn),
  };

  return useInfiniteQuery<PaginatedCustomerResponse<CustomerRecord>>({
    queryKey: queryKeys.customers.list(orgId, filterKey),
    queryFn: ({ pageParam = 1 }) =>
      customersApi.fetchCustomers(
        {
          page: Number(pageParam),
          limit,
          search: search || undefined,
          status: status || undefined,
          registrationSource: registrationSource || undefined,
          registeredBranchId: registeredBranchId || undefined,
          marketingOptIn:
            marketingOptIn !== '' && marketingOptIn !== undefined
              ? marketingOptIn
              : undefined,
        },
        orgId,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage
        ? (lastPage.pagination.currentPage ?? lastPage.page ?? 1) + 1
        : undefined,
    placeholderData: keepPreviousData,
    enabled: Boolean(orgId) && (options.enabled ?? true),
    staleTime: 30 * 1000,
  });
}

export function useCustomersList(
  params: CustomerListQuery = {},
  orgId?: string | null,
  options: { enabled?: boolean } = {},
) {
  return useQuery<PaginatedCustomerResponse<CustomerRecord>>({
    queryKey: queryKeys.customers.list(orgId, {
      ...params,
      mode: 'singlePage',
    }),
    queryFn: () => customersApi.fetchCustomers(params, orgId),
    enabled: Boolean(orgId) && (options.enabled ?? true),
    staleTime: 30 * 1000,
  });
}

export function useCustomerDetail(
  id: string | undefined,
  orgId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.customers.detail(orgId, id ?? ''),
    queryFn: () => customersApi.fetchCustomerById(id!, orgId),
    enabled: Boolean(id && orgId),
    staleTime: 20 * 1000,
  });
}

export function useDuplicateCheck(
  params: {
    email?: string;
    phoneNumber?: string;
    phoneCountryCode?: string;
    excludeId?: string;
    registeredBranchId?: string;
  },
  orgId?: string | null,
  options: { enabled?: boolean } = {},
) {
  const hasInput = Boolean(
    params.email?.trim() || params.phoneNumber?.trim(),
  );
  return useQuery({
    queryKey: queryKeys.customers.duplicateCheck(orgId, params),
    queryFn: () => customersApi.checkCustomerDuplicates(params, orgId),
    enabled: Boolean(orgId && hasInput && (options.enabled ?? true)),
    staleTime: 10 * 1000,
  });
}

export function useCustomerTagSuggestions(
  q = '',
  orgId?: string | null,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.customers.tagSuggestions(orgId, q),
    queryFn: () => customersApi.fetchTagSuggestions(q, orgId),
    enabled: Boolean(orgId) && (options.enabled ?? true),
    staleTime: 60 * 1000,
  });
}

export function useCustomerNotes(
  customerId: string | undefined,
  params: { page?: number; limit?: number } = {},
  orgId?: string | null,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.customers.notes(orgId, customerId, params),
    queryFn: () => customersApi.fetchCustomerNotes(customerId!, params, orgId),
    enabled: Boolean(customerId && orgId && (options.enabled ?? true)),
  });
}

export function useCustomerMergePreview(
  survivingId: string | undefined,
  mergedId: string | undefined,
  orgId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.customers.mergePreview(orgId, survivingId, mergedId),
    queryFn: () =>
      customersApi.fetchMergePreview(survivingId!, mergedId!, orgId),
    enabled: Boolean(
      orgId && survivingId && mergedId && survivingId !== mergedId,
    ),
  });
}

export function useCustomerBranchesLookup(orgId?: string | null) {
  return useQuery({
    queryKey: ['customers', 'branchesLookup', orgId ?? 'default'],
    queryFn: () => customersApi.lookupBranches(orgId),
    enabled: Boolean(orgId),
    staleTime: 60 * 1000,
  });
}

export function useCustomerStaffLookup(
  branchId?: string | null,
  orgId?: string | null,
) {
  return useQuery({
    queryKey: ['customers', 'staffLookup', orgId ?? 'default', branchId ?? 'all'],
    queryFn: () => customersApi.lookupStaff(branchId, orgId),
    enabled: Boolean(orgId),
    staleTime: 60 * 1000,
  });
}

export function useCustomerServicesLookup(
  orgId?: string | null,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: ['customers', 'servicesLookup', orgId ?? 'default'],
    queryFn: () => customersApi.lookupServices(orgId),
    enabled: Boolean(orgId) && (options.enabled ?? true),
    staleTime: 60 * 1000,
  });
}

// -----------------------------------------------------------------------------
// CUSTOMER MUTATIONS
// -----------------------------------------------------------------------------

export function useCustomerMutations(orgId?: string | null) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const notifySuccess = (message: string) =>
    showToast({ message, variant: 'success' });
  const notifyError = (err: unknown) =>
    showToast({ message: normalizeApiError(err).message, variant: 'error' });

  const invalidateDirectory = (customerId?: string) => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.customers.lists(orgId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.customers.all,
    });
    if (customerId) {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customers.detail(orgId, customerId),
      });
    }
  };

  const createCustomer = useMutation({
    mutationFn: (payload: CreateCustomerPayload) =>
      customersApi.createCustomer(payload, orgId),
    onSuccess: (created) => {
      invalidateDirectory(created?.id);
      notifySuccess('Customer profile created');
    },
    onError: notifyError,
  });

  const quickAdd = useMutation({
    mutationFn: (payload: QuickAddCustomerPayload) =>
      customersApi.quickAddCustomer(payload, orgId),
    onSuccess: (created) => {
      invalidateDirectory(created?.id);
      notifySuccess('Customer quick-added');
    },
    onError: notifyError,
  });

  const updateCustomer = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateCustomerPayload;
    }) => customersApi.updateCustomer(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateDirectory(vars.id);
      notifySuccess('Customer profile updated');
    },
    onError: notifyError,
  });

  const updateStatus = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { status: string; reason?: string };
    }) => customersApi.updateCustomerStatus(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateDirectory(vars.id);
      notifySuccess('Customer status updated');
    },
    onError: notifyError,
  });

  const archiveCustomer = useMutation({
    mutationFn: (id: string) => customersApi.archiveCustomer(id, orgId),
    onSuccess: () => {
      invalidateDirectory();
      notifySuccess('Customer archived');
    },
    onError: notifyError,
  });

  const updatePreferences = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<CustomerPreferencesRecord>;
    }) => customersApi.updateCustomerPreferences(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateDirectory(vars.id);
      notifySuccess('Customer preferences & allergies saved');
    },
    onError: notifyError,
  });

  const addAddress = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Omit<CustomerAddressRecord, 'id'>;
    }) => customersApi.addCustomerAddress(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateDirectory(vars.id);
      notifySuccess('Address added');
    },
    onError: notifyError,
  });

  const updateAddress = useMutation({
    mutationFn: ({
      id,
      addressId,
      payload,
    }: {
      id: string;
      addressId: string;
      payload: Partial<Omit<CustomerAddressRecord, 'id'>>;
    }) => customersApi.updateCustomerAddress(id, addressId, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateDirectory(vars.id);
      notifySuccess('Address updated');
    },
    onError: notifyError,
  });

  const deleteAddress = useMutation({
    mutationFn: ({ id, addressId }: { id: string; addressId: string }) =>
      customersApi.deleteCustomerAddress(id, addressId, orgId),
    onSuccess: (_, vars) => {
      invalidateDirectory(vars.id);
      notifySuccess('Address removed');
    },
    onError: notifyError,
  });

  const addNote = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { noteText: string; visibility: 'all_staff' | 'managers_only' };
    }) => customersApi.addCustomerNote(id, payload, orgId),
    onSuccess: (_, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customers.notes(orgId, vars.id),
      });
      invalidateDirectory(vars.id);
      notifySuccess('Note added');
    },
    onError: notifyError,
  });

  const assignTag = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { tagName: string; tagColor?: string };
    }) => customersApi.assignCustomerTag(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateDirectory(vars.id);
      notifySuccess('Tag assigned');
    },
    onError: notifyError,
  });

  const removeTag = useMutation({
    mutationFn: ({ id, tagId }: { id: string; tagId: string }) =>
      customersApi.removeCustomerTag(id, tagId, orgId),
    onSuccess: (_, vars) => {
      invalidateDirectory(vars.id);
      notifySuccess('Tag removed');
    },
    onError: notifyError,
  });

  const sendEmailVerify = useMutation({
    mutationFn: (id: string) => customersApi.sendEmailVerification(id, orgId),
    onSuccess: (res) => {
      notifySuccess(
        `Email verification issued (expires in ${res?.expiresInMinutes ?? 30}m)`,
      );
    },
    onError: notifyError,
  });

  const confirmEmailVerify = useMutation({
    mutationFn: (token: string) =>
      customersApi.confirmEmailVerification(token, orgId),
    onSuccess: () => {
      invalidateDirectory();
      notifySuccess('Email verified successfully');
    },
    onError: notifyError,
  });

  const sendPhoneVerify = useMutation({
    mutationFn: (id: string) => customersApi.sendPhoneVerification(id, orgId),
    onSuccess: (res) => {
      notifySuccess(
        `Phone verification OTP sent (expires in ${res?.expiresInMinutes ?? 10}m)`,
      );
    },
    onError: notifyError,
  });

  const confirmPhoneVerify = useMutation({
    mutationFn: ({ id, otp }: { id: string; otp: string }) =>
      customersApi.confirmPhoneVerification(id, otp, orgId),
    onSuccess: (_, vars) => {
      invalidateDirectory(vars.id);
      notifySuccess('Phone verified successfully');
    },
    onError: notifyError,
  });

  const mergeCustomers = useMutation({
    mutationFn: (payload: ExecuteCustomerMergePayload) =>
      customersApi.executeCustomerMerge(payload, orgId),
    onSuccess: (res) => {
      invalidateDirectory(res?.survivingCustomerId);
      notifySuccess('Customer profiles merged successfully');
    },
    onError: notifyError,
  });

  return {
    createCustomer,
    quickAdd,
    updateCustomer,
    updateStatus,
    archiveCustomer,
    updatePreferences,
    addAddress,
    updateAddress,
    deleteAddress,
    addNote,
    assignTag,
    removeTag,
    sendEmailVerify,
    confirmEmailVerify,
    sendPhoneVerify,
    confirmPhoneVerify,
    mergeCustomers,
  };
}

// -----------------------------------------------------------------------------
// MODULE 16: CRM QUERIES & MUTATIONS
// -----------------------------------------------------------------------------

export function useCustomerMetrics(
  customerId: string | undefined,
  orgId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.customers.metrics(orgId, customerId),
    queryFn: () => customersApi.getCustomerMetrics(customerId!, orgId),
    enabled: Boolean(customerId && orgId && enabled),
  });
}

export function useCustomerFavorites(
  customerId: string | undefined,
  orgId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.customers.favorites(orgId, customerId),
    queryFn: () => customersApi.getCustomerFavorites(customerId!, orgId),
    enabled: Boolean(customerId && orgId && enabled),
  });
}

export function useInfiniteCrmSegmentsList(
  params: {
    search?: string;
    segmentType?: string;
    status?: string;
    limit?: number;
  } = {},
  orgId?: string | null,
) {
  const {
    search = '',
    segmentType = '',
    status = '',
    limit = DEFAULT_CUSTOMER_PAGE_LIMIT,
  } = params;

  const filterKey = { search, segmentType, status, limit };

  return useInfiniteQuery<PaginatedCustomerResponse<CrmSegmentRecord>>({
    queryKey: queryKeys.customers.segments(orgId, filterKey),
    queryFn: ({ pageParam = 1 }) =>
      customersApi.getCrmSegments(
        {
          page: Number(pageParam),
          limit,
          search: search || undefined,
          segmentType: segmentType || undefined,
          status: status || undefined,
        },
        orgId,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage
        ? (lastPage.pagination.currentPage ?? lastPage.page ?? 1) + 1
        : undefined,
    placeholderData: keepPreviousData,
    enabled: Boolean(orgId),
  });
}

export function useCrmSegmentDetail(
  segmentId: string | undefined,
  orgId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.customers.segmentDetail(orgId, segmentId),
    queryFn: () => customersApi.getCrmSegmentDetail(segmentId!, orgId),
    enabled: Boolean(segmentId && orgId),
  });
}

export function useInfiniteCrmSegmentMembers(
  segmentId: string | undefined,
  params: { search?: string; limit?: number } = {},
  orgId?: string | null,
) {
  const { search = '', limit = DEFAULT_CUSTOMER_PAGE_LIMIT } = params;

  return useInfiniteQuery<PaginatedCustomerResponse<SegmentMemberRecord>>({
    queryKey: queryKeys.customers.segmentMembers(orgId, segmentId, {
      search,
      limit,
    }),
    queryFn: ({ pageParam = 1 }) =>
      customersApi.getCrmSegmentMembers(
        segmentId!,
        { page: Number(pageParam), limit, search: search || undefined },
        orgId,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage
        ? (lastPage.pagination.currentPage ?? lastPage.page ?? 1) + 1
        : undefined,
    placeholderData: keepPreviousData,
    enabled: Boolean(segmentId && orgId),
  });
}

export function useQuarantinedRefunds(
  params: { reviewStatus?: string; page?: number; limit?: number } = {},
  orgId?: string | null,
  enabled = true,
) {
  return useQuery<PaginatedCustomerResponse<QuarantinedRefundRecord>>({
    queryKey: queryKeys.customers.quarantineRefunds(orgId, params),
    queryFn: () => customersApi.getQuarantinedRefunds(params, orgId),
    enabled: Boolean(orgId && enabled),
  });
}

export function useCrmMutations(orgId?: string | null) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const notifySuccess = (message: string) =>
    showToast({ message, variant: 'success' });
  const notifyError = (err: unknown) =>
    showToast({ message: normalizeApiError(err).message, variant: 'error' });

  const invalidateCustomerCrm = (customerId?: string) => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.customers.all,
    });
    if (customerId) {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customers.favorites(orgId, customerId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customers.metrics(orgId, customerId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customers.timeline(orgId, customerId),
      });
    }
  };

  const addFavorite = useMutation({
    mutationFn: ({
      customerId,
      payload,
    }: {
      customerId: string;
      payload: { favoriteType: 'service' | 'staff'; serviceId?: string; staffId?: string };
    }) => customersApi.addCustomerFavorite(customerId, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateCustomerCrm(vars.customerId);
      notifySuccess('Favorite added');
    },
    onError: notifyError,
  });

  const confirmSuggestion = useMutation({
    mutationFn: ({
      customerId,
      favoriteId,
    }: {
      customerId: string;
      favoriteId: string;
    }) =>
      customersApi.confirmCustomerFavoriteSuggestion(
        customerId,
        favoriteId,
        orgId,
      ),
    onSuccess: (_, vars) => {
      invalidateCustomerCrm(vars.customerId);
      notifySuccess('Favorite suggestion confirmed');
    },
    onError: notifyError,
  });

  const dismissSuggestion = useMutation({
    mutationFn: ({
      customerId,
      favoriteId,
    }: {
      customerId: string;
      favoriteId: string;
    }) =>
      customersApi.dismissCustomerFavoriteSuggestion(
        customerId,
        favoriteId,
        orgId,
      ),
    onSuccess: (_, vars) => {
      invalidateCustomerCrm(vars.customerId);
      notifySuccess('Suggestion dismissed');
    },
    onError: notifyError,
  });

  const removeFavorite = useMutation({
    mutationFn: ({
      customerId,
      favoriteId,
    }: {
      customerId: string;
      favoriteId: string;
    }) => customersApi.removeCustomerFavorite(customerId, favoriteId, orgId),
    onSuccess: (_, vars) => {
      invalidateCustomerCrm(vars.customerId);
      notifySuccess('Favorite removed');
    },
    onError: notifyError,
  });

  const reconcileMetrics = useMutation({
    mutationFn: (customerId: string) =>
      customersApi.recalculateCustomerMetrics(customerId, orgId),
    onSuccess: (_, customerId) => {
      invalidateCustomerCrm(customerId);
      notifySuccess('Customer LTV metrics recalculated');
    },
    onError: notifyError,
  });

  const createSegment = useMutation({
    mutationFn: (payload: {
      name: string;
      description?: string;
      segmentType: 'dynamic_rule' | 'manual';
      status?: 'active' | 'inactive';
      ruleCriteria?: unknown;
    }) => customersApi.createCrmSegment(payload, orgId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customers.all,
      });
      notifySuccess('Customer segment created');
    },
    onError: notifyError,
  });

  const updateSegment = useMutation({
    mutationFn: ({
      segmentId,
      payload,
    }: {
      segmentId: string;
      payload: {
        name?: string;
        description?: string;
        status?: 'active' | 'inactive';
        ruleCriteria?: unknown;
      };
    }) => customersApi.updateCrmSegment(segmentId, payload, orgId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customers.all,
      });
      notifySuccess('Segment updated');
    },
    onError: notifyError,
  });

  const deleteSegment = useMutation({
    mutationFn: (segmentId: string) =>
      customersApi.deleteCrmSegment(segmentId, orgId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customers.all,
      });
      notifySuccess('Segment deleted');
    },
    onError: notifyError,
  });

  const recalculateSegment = useMutation({
    mutationFn: (segmentId: string) =>
      customersApi.recalculateCrmSegment(segmentId, orgId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customers.all,
      });
      notifySuccess('Segment recalculated');
    },
    onError: notifyError,
  });

  const addSegmentMembers = useMutation({
    mutationFn: ({
      segmentId,
      customerIds,
    }: {
      segmentId: string;
      customerIds: string[];
    }) => customersApi.addCrmSegmentMembers(segmentId, customerIds, orgId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customers.all,
      });
      notifySuccess('Members added to segment');
    },
    onError: notifyError,
  });

  const removeSegmentMember = useMutation({
    mutationFn: ({
      segmentId,
      customerId,
    }: {
      segmentId: string;
      customerId: string;
    }) => customersApi.removeCrmSegmentMember(segmentId, customerId, orgId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customers.all,
      });
      notifySuccess('Member removed from segment');
    },
    onError: notifyError,
  });

  const resolveQuarantine = useMutation({
    mutationFn: ({
      quarantineId,
      payload,
    }: {
      quarantineId: string;
      payload: { approvedRefundAmount: number; resolutionNote: string };
    }) => customersApi.resolveQuarantinedRefund(quarantineId, payload, orgId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customers.all,
      });
      notifySuccess('Quarantined refund resolved');
    },
    onError: notifyError,
  });

  return {
    addFavorite,
    confirmSuggestion,
    dismissSuggestion,
    removeFavorite,
    reconcileMetrics,
    createSegment,
    updateSegment,
    deleteSegment,
    recalculateSegment,
    addSegmentMembers,
    removeSegmentMember,
    resolveQuarantine,
  };
}

// -----------------------------------------------------------------------------
// PORTAL PROFILE & PORTAL CRM
// -----------------------------------------------------------------------------

export function usePortalProfile(options: { enabled?: boolean } = {}) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const notifySuccess = (message: string) =>
    showToast({ message, variant: 'success' });
  const notifyError = (err: unknown) =>
    showToast({ message: normalizeApiError(err).message, variant: 'error' });

  const profileQuery = useQuery({
    queryKey: queryKeys.customers.portalProfile(),
    queryFn: customersApi.getPortalProfile,
    enabled: options.enabled ?? true,
    retry: false,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.customers.portalProfile(),
    });

  const updateProfile = useMutation({
    mutationFn: customersApi.updatePortalProfile,
    onSuccess: () => {
      void invalidate();
      notifySuccess('Your profile has been updated');
    },
    onError: notifyError,
  });

  const addAddress = useMutation({
    mutationFn: customersApi.addPortalAddress,
    onSuccess: () => {
      void invalidate();
      notifySuccess('Address saved');
    },
    onError: notifyError,
  });

  const updateAddress = useMutation({
    mutationFn: ({
      addressId,
      payload,
    }: {
      addressId: string;
      payload: Partial<Omit<CustomerAddressRecord, 'id'>>;
    }) => customersApi.updatePortalAddress(addressId, payload),
    onSuccess: () => {
      void invalidate();
      notifySuccess('Address updated');
    },
    onError: notifyError,
  });

  const removeAddress = useMutation({
    mutationFn: customersApi.deletePortalAddress,
    onSuccess: () => {
      void invalidate();
      notifySuccess('Address removed');
    },
    onError: notifyError,
  });

  return {
    profileQuery,
    updateProfile,
    addAddress,
    updateAddress,
    removeAddress,
  };
}

export function usePortalCrm(enabled = true, orgId?: string | null) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const notifySuccess = (message: string) =>
    showToast({ message, variant: 'success' });
  const notifyError = (err: unknown) =>
    showToast({ message: normalizeApiError(err).message, variant: 'error' });

  const favoritesQuery = useQuery({
    queryKey: queryKeys.customers.portalFavorites(orgId),
    queryFn: customersApi.getPortalCrmFavorites,
    enabled,
  });

  const summaryQuery = useQuery({
    queryKey: queryKeys.customers.portalSummary(orgId),
    queryFn: customersApi.getPortalCrmSummary,
    enabled,
  });

  const invalidatePortalCrm = () => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.customers.portalFavorites(orgId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.customers.portalSummary(orgId),
    });
  };

  const addFavorite = useMutation({
    mutationFn: customersApi.addPortalCrmFavorite,
    onSuccess: () => {
      invalidatePortalCrm();
      notifySuccess('Favorite added');
    },
    onError: notifyError,
  });

  const confirmSuggestion = useMutation({
    mutationFn: customersApi.confirmPortalFavoriteSuggestion,
    onSuccess: () => {
      invalidatePortalCrm();
      notifySuccess('Favorite confirmed');
    },
    onError: notifyError,
  });

  const dismissSuggestion = useMutation({
    mutationFn: customersApi.dismissPortalFavoriteSuggestion,
    onSuccess: () => {
      invalidatePortalCrm();
      notifySuccess('Suggestion dismissed');
    },
    onError: notifyError,
  });

  const removeFavorite = useMutation({
    mutationFn: customersApi.removePortalCrmFavorite,
    onSuccess: () => {
      invalidatePortalCrm();
      notifySuccess('Favorite removed');
    },
    onError: notifyError,
  });

  return {
    favoritesQuery,
    summaryQuery,
    addFavorite,
    confirmSuggestion,
    dismissSuggestion,
    removeFavorite,
  };
}
