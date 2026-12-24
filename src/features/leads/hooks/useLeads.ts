import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { isSmsApiError, normalizeApiError } from '@/lib/api/errors';
import { useToast } from '@/hooks';
import { leadsApi } from '../api/leads.api';
import type {
  CreateLeadPayload,
  LeadKanbanColumn,
  LeadKanbanResponse,
  LeadListQuery,
  LeadRecord,
  LeadStatus,
  PaginatedLeadsResponse,
  UpdateLeadPayload,
} from '../types';

export const DEFAULT_LEAD_PAGE_LIMIT = 10;

// -----------------------------------------------------------------------------
// QUERIES
// -----------------------------------------------------------------------------

export function useLeadDashboard(
  branchId?: string,
  orgId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.leads.dashboard(orgId, branchId),
    queryFn: () =>
      leadsApi.getLeadDashboard(
        { branchId: branchId || undefined },
        orgId,
      ),
    enabled: Boolean(orgId),
  });
}

export function useInfiniteLeadsList(
  params: LeadListQuery = {},
  orgId?: string | null,
  options: { enabled?: boolean } = {},
) {
  const {
    limit = DEFAULT_LEAD_PAGE_LIMIT,
    search,
    status,
    leadSource,
    branchId,
    assignedStaffId,
    interestedServiceId,
    startDate,
    endDate,
    needsReassignment,
    sortBy,
    sortOrder,
  } = params;

  const filterKey = {
    limit,
    search: search ?? '',
    status: status ?? '',
    leadSource: leadSource ?? '',
    branchId: branchId ?? '',
    assignedStaffId: assignedStaffId ?? '',
    interestedServiceId: interestedServiceId ?? '',
    startDate: startDate ?? '',
    endDate: endDate ?? '',
    needsReassignment:
      needsReassignment === undefined ? '' : String(needsReassignment),
    sortBy: sortBy ?? 'createdAt',
    sortOrder: sortOrder ?? 'desc',
  };

  return useInfiniteQuery<PaginatedLeadsResponse<LeadRecord>>({
    queryKey: queryKeys.leads.list(orgId, filterKey),
    queryFn: ({ pageParam = 1 }) =>
      leadsApi.listLeads(
        {
          ...params,
          page: Number(pageParam),
          limit,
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
    staleTime: 25 * 1000,
  });
}

export function useLeadsKanban(
  params: LeadListQuery = {},
  orgId?: string | null,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.leads.kanban(orgId, { ...params }),
    queryFn: () => leadsApi.getLeadsKanban(params, orgId),
    enabled: Boolean(orgId) && (options.enabled ?? true),
  });
}

export function useInfiniteMyLeads(
  params: LeadListQuery = {},
  orgId?: string | null,
) {
  const { limit = DEFAULT_LEAD_PAGE_LIMIT, search = '', status = '', branchId = '' } =
    params;

  return useInfiniteQuery<PaginatedLeadsResponse<LeadRecord>>({
    queryKey: queryKeys.leads.myLeads(orgId, {
      limit,
      search,
      status,
      branchId,
    }),
    queryFn: ({ pageParam = 1 }) =>
      leadsApi.listMyLeads(
        {
          branchId: branchId || undefined,
          search: search || undefined,
          status: status || undefined,
          page: Number(pageParam),
          limit,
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

export function useDueFollowUps(
  params: {
    bucket?: string;
    branchId?: string;
    myLeads?: string | boolean;
    limit?: number;
  } = {},
  orgId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.leads.dueFollowUps(orgId, { ...params }),
    queryFn: () => leadsApi.getDueFollowUps(params, orgId),
    enabled: Boolean(orgId),
  });
}

export function useLeadDetail(
  id: string | undefined,
  orgId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.leads.detail(orgId, id ?? ''),
    queryFn: () => leadsApi.getLeadDetail(id!, orgId),
    enabled: Boolean(orgId && id),
  });
}

export function useLeadConversionPreview(
  id: string | undefined,
  enabled = false,
  orgId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.leads.conversionPreview(orgId, id ?? ''),
    queryFn: () => leadsApi.getLeadConversionPreview(id!, orgId),
    enabled: Boolean(orgId && id && enabled),
  });
}

export function useLeadCustomerMatch(
  params: {
    email?: string;
    phoneNumber?: string;
    phoneCountryCode?: string;
    branchId?: string;
  } = {},
  enabled = true,
  orgId?: string | null,
) {
  const hasContact = Boolean(
    params?.email?.trim() || params?.phoneNumber?.trim(),
  );
  return useQuery({
    queryKey: queryKeys.leads.customerMatch(orgId, { ...params }),
    queryFn: () => leadsApi.matchLeadCustomers(params, orgId),
    enabled: Boolean(orgId && hasContact && enabled),
  });
}

export function useLeadLookups(branchId?: string, orgId?: string | null) {
  const branchesQuery = useQuery({
    queryKey: [...queryKeys.leads.lookups(orgId, branchId), 'branches'],
    queryFn: () => leadsApi.lookupLeadBranches(orgId),
    enabled: Boolean(orgId),
    staleTime: 5 * 60 * 1000,
  });

  const servicesQuery = useQuery({
    queryKey: [...queryKeys.leads.lookups(orgId, branchId), 'services'],
    queryFn: () => leadsApi.lookupLeadServices(orgId),
    enabled: Boolean(orgId),
    staleTime: 5 * 60 * 1000,
  });

  const staffQuery = useQuery({
    queryKey: [...queryKeys.leads.lookups(orgId, branchId), 'staff'],
    queryFn: () => leadsApi.lookupLeadStaff(branchId || undefined, orgId),
    enabled: Boolean(orgId),
    staleTime: 60 * 1000,
  });

  return {
    branches: branchesQuery.data ?? [],
    services: servicesQuery.data ?? [],
    staff: staffQuery.data ?? [],
    isLoading:
      branchesQuery.isLoading ||
      servicesQuery.isLoading ||
      staffQuery.isLoading,
  };
}

// -----------------------------------------------------------------------------
// MUTATIONS
// -----------------------------------------------------------------------------

export function useLeadMutations(orgId?: string | null) {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const notifySuccess = (message: string) =>
    showToast({ message, variant: 'success' });
  const notifyError = (err: unknown) =>
    showToast({ message: normalizeApiError(err).message, variant: 'error' });

  const invalidateLeads = (leadId?: string) => {
    void qc.invalidateQueries({ queryKey: queryKeys.leads.all });
    if (leadId && orgId) {
      void qc.invalidateQueries({
        queryKey: queryKeys.leads.detail(orgId, leadId),
      });
    }
  };

  const createLead = useMutation({
    mutationFn: (payload: CreateLeadPayload) => leadsApi.createLead(payload, orgId),
    onSuccess: (res) => {
      invalidateLeads(res?.lead?.id ?? res?.id);
      notifySuccess(`Lead "${res?.lead?.fullName || res?.fullName || ''}" captured.`);
    },
    onError: notifyError,
  });

  const updateLead = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateLeadPayload }) =>
      leadsApi.updateLead(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateLeads(vars.id);
      notifySuccess('Lead details updated.');
    },
    onError: notifyError,
  });

  const deleteLead = useMutation({
    mutationFn: (id: string) => leadsApi.deleteLead(id, orgId),
    onSuccess: () => {
      invalidateLeads();
      notifySuccess('Lead archived.');
    },
    onError: notifyError,
  });

  const assignLead = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { staffId: string; confirmCrossBranch?: boolean };
    }) => leadsApi.assignLead(id, payload, orgId),
    onSuccess: (res, vars) => {
      invalidateLeads(vars.id);
      notifySuccess(
        res?.staffName
          ? `Lead assigned to ${res.staffName}.`
          : 'Lead assignment updated.',
      );
    },
    onError: (err) => {
      const code = isSmsApiError(err) ? err.code : '';
      if (code !== 'CROSS_BRANCH_ASSIGNMENT_CONFIRMATION_REQUIRED') {
        notifyError(err);
      }
    },
  });

  const bulkAssign = useMutation({
    mutationFn: (payload: {
      leadIds: string[];
      staffId: string;
      confirmCrossBranch?: boolean;
    }) => leadsApi.bulkAssignLeads(payload, orgId),
    onSuccess: (res) => {
      invalidateLeads();
      notifySuccess(
        `${res?.reassignedCount ?? 0} lead(s) assigned to ${res?.staffName || 'staff'}.`,
      );
    },
    onError: (err) => {
      const code = isSmsApiError(err) ? err.code : '';
      if (code !== 'CROSS_BRANCH_ASSIGNMENT_CONFIRMATION_REQUIRED') {
        notifyError(err);
      }
    },
  });

  const logFollowUp = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        followUpType: string;
        outcome: string;
        notes?: string;
        nextFollowUpAt?: string | null;
      };
    }) => leadsApi.logLeadFollowUp(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateLeads(vars.id);
      notifySuccess('Follow-up activity logged.');
    },
    onError: notifyError,
  });

  const transitionStatus = useMutation({
    mutationFn: ({ id, toStatus }: { id: string; toStatus: LeadStatus | string }) =>
      leadsApi.transitionLeadStatus(id, { toStatus }, orgId),
    onMutate: async ({ id, toStatus }) => {
      await qc.cancelQueries({ queryKey: [...queryKeys.leads.all, 'kanban'] });
      const previousKanbans = qc.getQueriesData<LeadKanbanResponse>({
        queryKey: [...queryKeys.leads.all, 'kanban'],
      });

      previousKanbans.forEach(([key, oldData]) => {
        if (!oldData?.columns) return;
        const nextColumns: Partial<Record<LeadStatus, LeadKanbanColumn>> = {};
        let movedCard: LeadRecord | null = null;
        for (const [colKey, colVal] of Object.entries(oldData.columns)) {
          if (!colVal) continue;
          const filtered = (colVal.items || []).filter((item) => {
            if (item.id === id) {
              movedCard = { ...item, status: toStatus };
              return false;
            }
            return true;
          });
          nextColumns[colKey as LeadStatus] = {
            ...colVal,
            items: filtered,
            totalCount:
              filtered.length < (colVal.items || []).length
                ? Math.max(0, colVal.totalCount - 1)
                : colVal.totalCount,
          };
        }
        const targetCol = nextColumns[toStatus as LeadStatus];
        if (movedCard && targetCol) {
          nextColumns[toStatus as LeadStatus] = {
            ...targetCol,
            items: [movedCard, ...(targetCol.items || [])],
            totalCount: targetCol.totalCount + 1,
          };
          qc.setQueryData(key, { ...oldData, columns: nextColumns });
        }
      });

      return { previousKanbans };
    },
    onError: (err, _vars, context) => {
      if (context?.previousKanbans) {
        context.previousKanbans.forEach(([key, data]) => {
          qc.setQueryData(key, data);
        });
      }
      notifyError(err);
    },
    onSuccess: (_, vars) => {
      invalidateLeads(vars.id);
      notifySuccess(`Lead moved to ${vars.toStatus}.`);
    },
  });

  const convertLead = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        linkExistingCustomerId?: string;
        confirmFuzzyDuplicate?: boolean;
        marketingOptIn?: boolean;
        branchId?: string;
      };
    }) => leadsApi.convertLeadToCustomer(id, payload, orgId),
    onSuccess: (res, vars) => {
      invalidateLeads(vars.id);
      void qc.invalidateQueries({ queryKey: queryKeys.customers.all });
      notifySuccess(
        res?.linkedExisting
          ? `Lead linked to existing customer ${res?.customer?.fullName || ''}.`
          : `Lead converted to customer ${res?.customer?.fullName || ''} (${res?.customer?.customerCode || ''}).`,
      );
    },
    onError: (err) => {
      const code = isSmsApiError(err) ? err.code : '';
      if (code !== 'EXISTING_CUSTOMER_MATCH') {
        notifyError(err);
      }
    },
  });

  const markLost = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { lostReasonCategory: string; lostReasonNotes?: string };
    }) => leadsApi.markLeadLost(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateLeads(vars.id);
      notifySuccess('Lead marked as Lost.');
    },
    onError: notifyError,
  });

  const reopenLead = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload?: { targetStatus?: string };
    }) => leadsApi.reopenLead(id, payload ?? {}, orgId),
    onSuccess: (_, vars) => {
      invalidateLeads(vars.id);
      notifySuccess('Lead reopened to Contacted.');
    },
    onError: notifyError,
  });

  const updateSettings = useMutation({
    mutationFn: (payload: { leadAutoAssignEnabled?: boolean }) =>
      leadsApi.updateLeadSettings(payload, orgId),
    onSuccess: () => {
      invalidateLeads();
      notifySuccess('Lead management settings saved.');
    },
    onError: notifyError,
  });

  return {
    createLead,
    updateLead,
    deleteLead,
    assignLead,
    bulkAssign,
    logFollowUp,
    transitionStatus,
    convertLead,
    markLost,
    reopenLead,
    updateSettings,
  };
}
