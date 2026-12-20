import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { staffDesignationApi } from './staffDesignation.api';
import type {
  BulkAssignServicesPayload,
  CreateOrUpdateCommissionOverridePayload,
  CreateOrUpdateDesignationPayload,
  CreateSkillPayload,
  SetBranchOverridePayload,
  StaffListFilters,
  UpdateServiceAssignmentPayload,
  UpdateSkillPayload,
  WorkspaceTabKey,
} from '../types';

export function useInfiniteStaffListQuery(
  filters: Omit<StaffListFilters, 'page'>,
  enabled = true,
) {
  const limit = filters.limit ?? 15;
  return useInfiniteQuery({
    queryKey: queryKeys.staff.list(filters.organizationId, {
      ...filters,
      mode: 'infinite',
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      staffDesignationApi.fetchStaffList({
        ...filters,
        page: pageParam,
        limit,
      }),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.pagination?.hasNextPage === true) {
        return (lastPage.pagination.currentPage ?? allPages.length) + 1;
      }
      const totalPages = lastPage.pagination?.totalPages ?? lastPage.totalPages ?? 1;
      return allPages.length < totalPages ? allPages.length + 1 : undefined;
    },
    enabled,
    staleTime: 30_000,
  });
}

export function useStaffMasterQuery(
  staffId?: string | null,
  organizationId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.staff.detail(organizationId, staffId),
    queryFn: () => staffDesignationApi.fetchStaffById(staffId ?? '', organizationId),
    enabled: Boolean(enabled && staffId && organizationId),
    staleTime: 60_000,
  });
}

export function useMyStaffProfileQuery(
  organizationId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.staff.me(organizationId),
    queryFn: () => staffDesignationApi.fetchMyProfile(organizationId),
    enabled: Boolean(enabled),
    staleTime: 60_000,
  });
}

export function useStaffDesignationsTabQuery(
  staffId: string,
  organizationId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.staffDesignation.tab('designations', staffId, organizationId),
    queryFn: () => staffDesignationApi.fetchDesignations(staffId, organizationId),
    enabled: Boolean(enabled && staffId && organizationId),
    staleTime: 60_000,
  });
}

export function useStaffSkillsTabQuery(
  staffId: string,
  organizationId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.staffDesignation.tab('skills', staffId, organizationId),
    queryFn: () => staffDesignationApi.fetchSkills(staffId, organizationId),
    enabled: Boolean(enabled && staffId && organizationId),
    staleTime: 60_000,
  });
}

export function useStaffServicesTabQuery(
  staffId: string,
  organizationId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.staffDesignation.tab('services', staffId, organizationId),
    queryFn: () => staffDesignationApi.fetchAssignedServices(staffId, organizationId),
    enabled: Boolean(enabled && staffId && organizationId),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useAvailableCatalogServicesInfiniteQuery(
  staffId: string,
  organizationId?: string | null,
  params: { search?: string; categoryId?: string; limit?: number } = {},
  enabled = true,
) {
  const limit = params.limit ?? 25;
  return useInfiniteQuery({
    queryKey: queryKeys.staffDesignation.tab('catalog', staffId, organizationId, {
      search: params.search ?? '',
      categoryId: params.categoryId ?? '',
      limit,
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      staffDesignationApi.fetchAvailableCatalogServices(
        staffId,
        {
          search: params.search,
          categoryId: params.categoryId,
          page: pageParam,
          limit,
        },
        organizationId,
      ),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.pagination?.hasNextPage === true) {
        return (lastPage.pagination.currentPage ?? allPages.length) + 1;
      }
      const totalPages = lastPage.pagination?.totalPages ?? lastPage.totalPages ?? 1;
      return allPages.length < totalPages ? allPages.length + 1 : undefined;
    },
    enabled: Boolean(enabled && staffId && organizationId),
    staleTime: 60_000,
  });
}

export function useStaffBranchAvailabilityTabQuery(
  staffId: string,
  organizationId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.staffDesignation.tab('branches', staffId, organizationId),
    queryFn: () =>
      staffDesignationApi.fetchBranchAvailability(staffId, null, organizationId),
    enabled: Boolean(enabled && staffId && organizationId),
    staleTime: 60_000,
  });
}

export function useStaffCommissionTabQuery(
  staffId: string,
  organizationId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.staffDesignation.tab('commission', staffId, organizationId),
    queryFn: () => staffDesignationApi.fetchCommissionConfig(staffId, organizationId),
    enabled: Boolean(enabled && staffId && organizationId),
    staleTime: 60_000,
  });
}

export function useStaffDesignationMutations(
  staffId: string,
  organizationId?: string | null,
) {
  const queryClient = useQueryClient();

  const invalidateTab = (tabName: WorkspaceTabKey | 'catalog') =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.staffDesignation.tab(tabName, staffId, organizationId),
    });

  const addDesignation = useMutation({
    mutationFn: (payload: CreateOrUpdateDesignationPayload) =>
      staffDesignationApi.createDesignation(staffId, payload, organizationId),
    onSuccess: () => invalidateTab('designations'),
  });

  const updateDesignation = useMutation({
    mutationFn: ({
      designationId,
      payload,
    }: {
      designationId: string;
      payload: CreateOrUpdateDesignationPayload;
    }) =>
      staffDesignationApi.updateDesignation(
        staffId,
        designationId,
        payload,
        organizationId,
      ),
    onSuccess: () => invalidateTab('designations'),
  });

  const setPrimaryDesignation = useMutation({
    mutationFn: (designationId: string) =>
      staffDesignationApi.setPrimaryDesignation(staffId, designationId, organizationId),
    onSuccess: () => invalidateTab('designations'),
  });

  const deleteDesignation = useMutation({
    mutationFn: (designationId: string) =>
      staffDesignationApi.deleteDesignation(staffId, designationId, organizationId),
    onSuccess: () => invalidateTab('designations'),
  });

  const addSkill = useMutation({
    mutationFn: (payload: CreateSkillPayload) =>
      staffDesignationApi.createSkill(staffId, payload, organizationId),
    onSuccess: () => invalidateTab('skills'),
  });

  const updateSkill = useMutation({
    mutationFn: ({
      skillId,
      payload,
    }: {
      skillId: string;
      payload: UpdateSkillPayload;
    }) => staffDesignationApi.updateSkill(staffId, skillId, payload, organizationId),
    onSuccess: () => invalidateTab('skills'),
  });

  const verifySkill = useMutation({
    mutationFn: ({ skillId, note }: { skillId: string; note?: string }) =>
      staffDesignationApi.verifySkill(staffId, skillId, note, organizationId),
    onSuccess: () => invalidateTab('skills'),
  });

  const rejectSkill = useMutation({
    mutationFn: ({ skillId, reason }: { skillId: string; reason?: string }) =>
      staffDesignationApi.rejectSkill(staffId, skillId, reason, organizationId),
    onSuccess: () => invalidateTab('skills'),
  });

  const deleteSkill = useMutation({
    mutationFn: (skillId: string) =>
      staffDesignationApi.deleteSkill(staffId, skillId, organizationId),
    onSuccess: () => invalidateTab('skills'),
  });

  const assignBulk = useMutation({
    mutationFn: (payload: BulkAssignServicesPayload) =>
      staffDesignationApi.bulkAssignServices(staffId, payload, organizationId),
    onSuccess: () => {
      void invalidateTab('services');
      void invalidateTab('catalog');
    },
  });

  const updateAssignment = useMutation({
    mutationFn: ({
      assignmentId,
      payload,
    }: {
      assignmentId: string;
      payload: UpdateServiceAssignmentPayload;
    }) =>
      staffDesignationApi.updateAssignedService(
        staffId,
        assignmentId,
        payload,
        organizationId,
      ),
    onSuccess: () => {
      void invalidateTab('services');
      void invalidateTab('branches');
      void invalidateTab('commission');
    },
  });

  const unassign = useMutation({
    mutationFn: (assignmentId: string) =>
      staffDesignationApi.unassignService(staffId, assignmentId, organizationId),
    onSuccess: () => {
      void invalidateTab('services');
      void invalidateTab('catalog');
      void invalidateTab('branches');
      void invalidateTab('commission');
    },
  });

  const setBranchOverride = useMutation({
    mutationFn: ({
      staffServiceId,
      payload,
    }: {
      staffServiceId: string;
      payload: SetBranchOverridePayload;
    }) =>
      staffDesignationApi.setBranchOverride(
        staffId,
        staffServiceId,
        payload,
        organizationId,
      ),
    onSuccess: () => {
      void invalidateTab('branches');
      void invalidateTab('services');
    },
  });

  const removeBranchOverride = useMutation({
    mutationFn: ({
      staffServiceId,
      branchId,
    }: {
      staffServiceId: string;
      branchId: string;
    }) =>
      staffDesignationApi.deleteBranchOverride(
        staffId,
        staffServiceId,
        branchId,
        organizationId,
      ),
    onSuccess: () => {
      void invalidateTab('branches');
      void invalidateTab('services');
    },
  });

  const setCommissionEligible = useMutation({
    mutationFn: (isEligible: boolean) =>
      staffDesignationApi.setCommissionEligibility(
        staffId,
        isEligible,
        organizationId,
      ),
    onSuccess: () => invalidateTab('commission'),
  });

  const createCommOverride = useMutation({
    mutationFn: (payload: CreateOrUpdateCommissionOverridePayload) =>
      staffDesignationApi.createCommissionOverride(staffId, payload, organizationId),
    onSuccess: () => invalidateTab('commission'),
  });

  const updateCommOverride = useMutation({
    mutationFn: ({
      overrideId,
      payload,
    }: {
      overrideId: string;
      payload: Partial<CreateOrUpdateCommissionOverridePayload>;
    }) =>
      staffDesignationApi.updateCommissionOverride(
        staffId,
        overrideId,
        payload,
        organizationId,
      ),
    onSuccess: () => invalidateTab('commission'),
  });

  const deleteCommOverride = useMutation({
    mutationFn: (overrideId: string) =>
      staffDesignationApi.deleteCommissionOverride(
        staffId,
        overrideId,
        organizationId,
      ),
    onSuccess: () => invalidateTab('commission'),
  });

  return {
    addDesignation,
    updateDesignation,
    setPrimaryDesignation,
    deleteDesignation,
    addSkill,
    updateSkill,
    verifySkill,
    rejectSkill,
    deleteSkill,
    assignBulk,
    updateAssignment,
    unassign,
    setBranchOverride,
    removeBranchOverride,
    setCommissionEligible,
    createCommOverride,
    updateCommOverride,
    deleteCommOverride,
  };
}
