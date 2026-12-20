import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { staffApi } from './staff.api';
import type {
  AddBranchAssignmentPayload,
  CreateDocumentPayload,
  CreateEmergencyContactPayload,
  CreateEmploymentChangePayload,
  CreateQualificationPayload,
  CreateStaffPayload,
  EmploymentStatus,
  StaffDirectoryFilters,
  TransferHomeBranchPayload,
  UpdateMyProfilePayload,
  UpsertContactsPayload,
} from '../types';

export function useInfiniteStaffDirectoryQuery(
  filters: Omit<StaffDirectoryFilters, 'page'>,
  enabled = true,
) {
  const limit = filters.limit ?? 15;
  return useInfiniteQuery({
    queryKey: queryKeys.staff.list(filters.organizationId, {
      ...filters,
      scope: 'directory',
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      staffApi.fetchStaffList({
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
    staleTime: 60_000,
  });
}

export function useStaffDetailQuery(
  staffId: string,
  organizationId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.staff.detail(organizationId, staffId),
    queryFn: () => staffApi.fetchStaffById(staffId, organizationId),
    enabled: Boolean(enabled && staffId && organizationId),
    staleTime: 30_000,
  });
}

export function useMyStaffSelfProfileQuery(
  organizationId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.staff.me(organizationId),
    queryFn: () => staffApi.fetchMyProfile(organizationId),
    enabled: Boolean(enabled),
    staleTime: 30_000,
  });
}

export function useStaffMutations(
  organizationId?: string | null,
  staffId?: string | null,
) {
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.staff.all });
  };

  const createStaff = useMutation({
    mutationFn: (payload: CreateStaffPayload) =>
      staffApi.createStaff(payload, organizationId),
    onSuccess: invalidateAll,
  });

  const updateMyProfile = useMutation({
    mutationFn: (payload: UpdateMyProfilePayload) =>
      staffApi.updateMyProfile(payload, organizationId),
    onSuccess: invalidateAll,
  });

  const updateStatus = useMutation({
    mutationFn: ({
      targetStaffId,
      status,
      reason,
    }: {
      targetStaffId: string;
      status: EmploymentStatus;
      reason?: string;
    }) =>
      staffApi.updateStaffStatus(targetStaffId, status, reason, organizationId),
    onSuccess: invalidateAll,
  });

  const linkUser = useMutation({
    mutationFn: ({
      targetStaffId,
      userId,
    }: {
      targetStaffId: string;
      userId: string;
    }) => staffApi.linkUser(targetStaffId, userId, organizationId),
    onSuccess: invalidateAll,
  });

  const unlinkUser = useMutation({
    mutationFn: (targetStaffId: string) =>
      staffApi.unlinkUser(targetStaffId, organizationId),
    onSuccess: invalidateAll,
  });

  const deleteStaff = useMutation({
    mutationFn: (targetStaffId: string) =>
      staffApi.deleteStaff(targetStaffId, organizationId),
    onSuccess: invalidateAll,
  });

  const upsertContacts = useMutation({
    mutationFn: (payload: UpsertContactsPayload) =>
      staffApi.upsertContacts(staffId ?? '', payload, organizationId),
    onSuccess: invalidateAll,
  });

  const createEmergencyContact = useMutation({
    mutationFn: (payload: CreateEmergencyContactPayload) =>
      staffApi.createEmergencyContact(staffId ?? '', payload, organizationId),
    onSuccess: invalidateAll,
  });

  const updateEmergencyContact = useMutation({
    mutationFn: ({
      contactId,
      payload,
    }: {
      contactId: string;
      payload: Partial<CreateEmergencyContactPayload>;
    }) =>
      staffApi.updateEmergencyContact(
        staffId ?? '',
        contactId,
        payload,
        organizationId,
      ),
    onSuccess: invalidateAll,
  });

  const deleteEmergencyContact = useMutation({
    mutationFn: (contactId: string) =>
      staffApi.deleteEmergencyContact(staffId ?? '', contactId, organizationId),
    onSuccess: invalidateAll,
  });

  const createEmploymentHistory = useMutation({
    mutationFn: (payload: CreateEmploymentChangePayload) =>
      staffApi.createEmploymentHistory(staffId ?? '', payload, organizationId),
    onSuccess: invalidateAll,
  });

  const createQualification = useMutation({
    mutationFn: (payload: CreateQualificationPayload) =>
      staffApi.createQualification(staffId ?? '', payload, organizationId),
    onSuccess: invalidateAll,
  });

  const deleteQualification = useMutation({
    mutationFn: (qualificationId: string) =>
      staffApi.deleteQualification(
        staffId ?? '',
        qualificationId,
        organizationId,
      ),
    onSuccess: invalidateAll,
  });

  const createDocument = useMutation({
    mutationFn: (payload: CreateDocumentPayload) =>
      staffApi.createStaffDocument(staffId ?? '', payload, organizationId),
    onSuccess: invalidateAll,
  });

  const deleteDocument = useMutation({
    mutationFn: (documentId: string) =>
      staffApi.deleteStaffDocument(staffId ?? '', documentId, organizationId),
    onSuccess: invalidateAll,
  });

  const addSecondaryBranch = useMutation({
    mutationFn: (payload: AddBranchAssignmentPayload) =>
      staffApi.addSecondaryBranch(staffId ?? '', payload, organizationId),
    onSuccess: invalidateAll,
  });

  const endSecondaryBranch = useMutation({
    mutationFn: (assignmentId: string) =>
      staffApi.endSecondaryBranch(staffId ?? '', assignmentId, organizationId),
    onSuccess: invalidateAll,
  });

  const transferHomeBranch = useMutation({
    mutationFn: (payload: TransferHomeBranchPayload) =>
      staffApi.transferHomeBranch(staffId ?? '', payload, organizationId),
    onSuccess: invalidateAll,
  });

  return {
    createStaff,
    updateMyProfile,
    updateStatus,
    linkUser,
    unlinkUser,
    deleteStaff,
    upsertContacts,
    createEmergencyContact,
    updateEmergencyContact,
    deleteEmergencyContact,
    createEmploymentHistory,
    createQualification,
    deleteQualification,
    createDocument,
    deleteDocument,
    addSecondaryBranch,
    endSecondaryBranch,
    transferHomeBranch,
  };
}
