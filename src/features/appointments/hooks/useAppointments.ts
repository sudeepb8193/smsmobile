import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { useAuth, useToast } from '@/hooks';
import { appointmentsApi } from '../api/appointments.api';
import type {
  AppointmentBranchRef,
  AppointmentQueryFilters,
} from '../types';
import { extractAppointmentErrMsg } from '../utils/appointmentConstants';

function unwrapArray<T>(raw: { items?: T[]; data?: T[] } | T[] | undefined): T[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.items)) return raw.items;
  if (Array.isArray(raw.data)) return raw.data;
  return [];
}

export function useAppointmentsSummary(
  branchId?: string,
  orgIdOverride?: string | null,
  enabled = true,
) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  return useQuery({
    queryKey: queryKeys.appointments.summary(orgId, branchId),
    queryFn: () => appointmentsApi.getSummary({ branchId }, orgId),
    enabled: Boolean(orgId) && enabled,
  });
}

export function useAppointmentsList(
  params: AppointmentQueryFilters = {},
  orgIdOverride?: string | null,
  options: { enabled?: boolean } = {},
) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  return useQuery({
    queryKey: queryKeys.appointments.list(orgId, { ...params }),
    queryFn: () => appointmentsApi.listAppointments(params, orgId),
    enabled: Boolean(orgId) && (options.enabled ?? true),
    placeholderData: keepPreviousData,
  });
}

export function useMyAppointments(
  params: AppointmentQueryFilters = {},
  orgIdOverride?: string | null,
) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  return useQuery({
    queryKey: queryKeys.appointments.my(orgId, { ...params }),
    queryFn: () => appointmentsApi.listMyAppointments(params, orgId),
    enabled: Boolean(orgId),
    placeholderData: keepPreviousData,
  });
}

export function useAppointmentDetail(
  id?: string | null,
  orgIdOverride?: string | null,
  isPortal = false,
) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  return useQuery({
    queryKey: isPortal
      ? queryKeys.appointments.portalDetail(orgId, id)
      : queryKeys.appointments.detail(orgId, id),
    queryFn: () =>
      isPortal
        ? appointmentsApi.getPortalDetail(id!, orgId)
        : appointmentsApi.getDetail(id!, orgId),
    enabled: Boolean(orgId && id),
  });
}

export function useAppointmentPolicies(
  branchId?: string,
  orgIdOverride?: string | null,
  enabled = true,
) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  return useQuery({
    queryKey: queryKeys.appointments.policies(orgId, branchId),
    queryFn: () => appointmentsApi.getPolicies(branchId, orgId),
    enabled: Boolean(orgId) && enabled,
  });
}

export function useBookingCustomers(
  search = '',
  orgIdOverride?: string | null,
  enabled = true,
) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  const trimmed = search.trim();
  const limit = trimmed ? 15 : 5;
  return useQuery({
    queryKey: queryKeys.appointments.contextCustomers(orgId, `${trimmed}:${limit}`),
    queryFn: () =>
      appointmentsApi.searchBookingCustomers({ search: trimmed, limit }, orgId),
    enabled: Boolean(orgId) && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useBookingServices(
  params: { branchId: string; search?: string; date?: string; limit?: number },
  orgIdOverride?: string | null,
  isPortal = false,
  enabled = true,
) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  const trimmedSearch = (params.search ?? '').trim();
  const normalizedParams = {
    ...params,
    search: trimmedSearch || undefined,
    limit: params.limit ?? (trimmedSearch ? 15 : 5),
  };
  return useQuery({
    queryKey: queryKeys.appointments.contextServices(orgId, {
      ...normalizedParams,
      isPortal,
    }),
    queryFn: () =>
      isPortal
        ? appointmentsApi.getPortalServices(normalizedParams, orgId)
        : appointmentsApi.getBookingServices(normalizedParams, orgId),
    enabled: Boolean(orgId && params.branchId) && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useBookingStaff(
  params: { branchId: string; serviceId: string },
  orgIdOverride?: string | null,
  isPortal = false,
  enabled = true,
) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  return useQuery({
    queryKey: queryKeys.appointments.contextStaff(orgId, { ...params, isPortal }),
    queryFn: () =>
      isPortal
        ? appointmentsApi.getPortalStaff(params, orgId)
        : appointmentsApi.getBookingStaff(params, orgId),
    enabled: Boolean(orgId && params.branchId && params.serviceId) && enabled,
  });
}

export function useBookingAddons(
  params: { branchId: string; serviceId: string },
  orgIdOverride?: string | null,
  isPortal = false,
  enabled = true,
) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  return useQuery({
    queryKey: queryKeys.appointments.contextAddons(orgId, { ...params, isPortal }),
    queryFn: () =>
      isPortal
        ? appointmentsApi.getPortalAddons(params, orgId)
        : appointmentsApi.getBookingAddons(params, orgId),
    enabled: Boolean(orgId && params.branchId && params.serviceId) && enabled,
  });
}

export function useBookingResources(
  params: { branchId: string; serviceId: string },
  orgIdOverride?: string | null,
  enabled = true,
) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  return useQuery({
    queryKey: queryKeys.appointments.contextResources(orgId, { ...params }),
    queryFn: () => appointmentsApi.getBookingResources(params, orgId),
    enabled: Boolean(orgId && params.branchId && params.serviceId) && enabled,
  });
}

export function usePortalBranches(orgIdOverride?: string | null, enabled = true) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  return useQuery({
    queryKey: queryKeys.appointments.portalBranches(orgId),
    queryFn: () => appointmentsApi.getPortalBranches(orgId),
    enabled: Boolean(orgId) && enabled,
  });
}

export function usePortalAppointments(
  params: AppointmentQueryFilters = {},
  orgIdOverride?: string | null,
) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  return useQuery({
    queryKey: queryKeys.appointments.portalList(orgId, { ...params }),
    queryFn: () => appointmentsApi.listPortalAppointments(params, orgId),
    enabled: Boolean(orgId),
    placeholderData: keepPreviousData,
  });
}

export function useAppointmentFilterLookups(
  branchId?: string,
  orgIdOverride?: string | null,
  enabled = true,
) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;

  const branchesQuery = useQuery({
    queryKey: [...queryKeys.appointments.lookups(orgId, 'branches')],
    queryFn: () => appointmentsApi.lookupBranches(orgId),
    enabled: Boolean(orgId) && enabled,
    staleTime: 5 * 60 * 1000,
  });

  const staffQuery = useQuery({
    queryKey: [...queryKeys.appointments.lookups(orgId, branchId || 'all'), 'staff'],
    queryFn: () => appointmentsApi.lookupBranchStaff(branchId, orgId),
    enabled: Boolean(orgId) && enabled,
    staleTime: 2 * 60 * 1000,
  });

  const servicesQuery = useQuery({
    queryKey: [...queryKeys.appointments.lookups(orgId, 'services')],
    queryFn: () => appointmentsApi.lookupOrgServices(orgId),
    enabled: Boolean(orgId) && enabled,
    staleTime: 5 * 60 * 1000,
  });

  return {
    branches: unwrapArray<AppointmentBranchRef>(branchesQuery.data),
    staff: unwrapArray<{ id: string; fullName: string }>(staffQuery.data),
    services: unwrapArray<{ id: string; name: string }>(servicesQuery.data),
  };
}

export function useAppointmentMutations(orgIdOverride?: string | null) {
  const { user, activeOrganization } = useAuth();
  const orgId = orgIdOverride ?? activeOrganization?.id ?? user?.organizationId ?? null;
  const qc = useQueryClient();
  const { showToast } = useToast();

  const invalidateAll = (appointmentId?: string) => {
    void qc.invalidateQueries({ queryKey: queryKeys.appointments.all });
    void qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    if (appointmentId && orgId) {
      void qc.invalidateQueries({
        queryKey: queryKeys.appointments.detail(orgId, appointmentId),
      });
      void qc.invalidateQueries({
        queryKey: queryKeys.appointments.portalDetail(orgId, appointmentId),
      });
    }
  };

  const checkSlots = useMutation({
    mutationFn: ({
      payload,
      isPortal,
    }: {
      payload: Record<string, unknown>;
      isPortal?: boolean;
    }) =>
      isPortal
        ? appointmentsApi.checkPortalAvailableSlots(payload, orgId)
        : appointmentsApi.checkAvailableSlots(payload, orgId),
  });

  const create = useMutation({
    mutationFn: ({
      payload,
      isPortal,
    }: {
      payload: Record<string, unknown>;
      isPortal?: boolean;
    }) =>
      isPortal
        ? appointmentsApi.createPortalAppointment(payload, orgId)
        : appointmentsApi.createAppointment(payload, orgId),
    onSuccess: (created) => {
      invalidateAll(created.id);
      showToast({
        variant: 'success',
        message: `Appointment ${created.appointmentCode} booked successfully.`,
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Failed to book appointment'),
      });
    },
  });

  const updateNotes = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { notes?: string } }) =>
      appointmentsApi.updateAppointmentNotes(id, payload, orgId),
    onSuccess: (updated) => {
      invalidateAll(updated.id);
      showToast({ variant: 'success', message: 'Appointment notes updated.' });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Failed to update notes'),
      });
    },
  });

  const addServiceLine = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { serviceId: string; staffId?: string };
    }) => appointmentsApi.addServiceLine(id, payload, orgId),
    onSuccess: (updated) => {
      invalidateAll(updated.id);
      showToast({
        variant: 'success',
        message: 'Service added and visit timing recalculated.',
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Failed to add service'),
      });
    },
  });

  const removeServiceLine = useMutation({
    mutationFn: ({ id, lineItemId }: { id: string; lineItemId: string }) =>
      appointmentsApi.removeServiceLine(id, lineItemId, orgId),
    onSuccess: (updated) => {
      invalidateAll(updated.id);
      showToast({
        variant: 'success',
        message: 'Service removed and visit timing recalculated.',
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Failed to remove service'),
      });
    },
  });

  const updateLineStatus = useMutation({
    mutationFn: ({
      id,
      lineItemId,
      payload,
    }: {
      id: string;
      lineItemId: string;
      payload: { status: string };
    }) => appointmentsApi.updateServiceLineStatus(id, lineItemId, payload, orgId),
    onSuccess: (updated) => {
      invalidateAll(updated.id);
      showToast({ variant: 'success', message: 'Service progress updated.' });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Failed to update service status'),
      });
    },
  });

  const reassignResource = useMutation({
    mutationFn: ({
      id,
      bookingId,
      payload,
    }: {
      id: string;
      bookingId: string;
      payload: { newResourceId: string; note?: string };
    }) => appointmentsApi.reassignResource(id, bookingId, payload, orgId),
    onSuccess: (updated) => {
      invalidateAll(updated.id);
      showToast({ variant: 'success', message: 'Resource reassigned successfully.' });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Failed to reassign resource'),
      });
    },
  });

  const checkIn = useMutation({
    mutationFn: ({
      id,
      payload = {},
    }: {
      id: string;
      payload?: Record<string, unknown>;
    }) => appointmentsApi.checkIn(id, payload, orgId),
    onSuccess: (res) => {
      invalidateAll(res.id);
      if (res.earlyCheckInWarning) {
        showToast({ variant: 'warning', message: res.earlyCheckInWarning });
      } else {
        showToast({
          variant: 'success',
          message: `Customer checked in for ${res.appointmentCode}.`,
        });
      }
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Check-in failed'),
      });
    },
  });

  const transitionStatus = useMutation({
    mutationFn: ({
      id,
      payload,
      isPortalConfirm,
    }: {
      id: string;
      payload?: { status: string; note?: string };
      isPortalConfirm?: boolean;
    }) =>
      isPortalConfirm
        ? appointmentsApi.confirmPortalAppointment(id, orgId)
        : appointmentsApi.transitionStatus(id, payload!, orgId),
    onSuccess: (res) => {
      invalidateAll(res.id);
      showToast({
        variant: 'success',
        message: `Appointment status updated to ${res.status.replace('_', ' ')}.`,
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Status transition failed'),
      });
    },
  });

  const reschedule = useMutation({
    mutationFn: ({
      id,
      payload,
      isPortal,
    }: {
      id: string;
      payload: Record<string, unknown>;
      isPortal?: boolean;
    }) =>
      isPortal
        ? appointmentsApi.reschedulePortalAppointment(id, payload, orgId)
        : appointmentsApi.reschedule(id, payload, orgId),
    onSuccess: (res) => {
      invalidateAll(res.id);
      showToast({
        variant: 'success',
        message: `Appointment ${res.appointmentCode} rescheduled.`,
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Reschedule failed'),
      });
    },
  });

  const cancel = useMutation({
    mutationFn: ({
      id,
      payload,
      isPortal,
    }: {
      id: string;
      payload: Record<string, unknown>;
      isPortal?: boolean;
    }) =>
      isPortal
        ? appointmentsApi.cancelPortalAppointment(id, payload, orgId)
        : appointmentsApi.cancel(id, payload, orgId),
    onSuccess: (res) => {
      invalidateAll(res.id);
      showToast({
        variant: 'success',
        message: `Appointment ${res.appointmentCode} cancelled.`,
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Cancellation failed'),
      });
    },
  });

  const markNoShow = useMutation({
    mutationFn: ({
      id,
      payload = {},
    }: {
      id: string;
      payload?: Record<string, unknown>;
    }) => appointmentsApi.markNoShow(id, payload, orgId),
    onSuccess: (res) => {
      invalidateAll(res.id);
      showToast({
        variant: 'success',
        message: `Appointment ${res.appointmentCode} marked as no-show.`,
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Failed to mark no-show'),
      });
    },
  });

  const waiveFee = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { reason: string };
    }) => appointmentsApi.waiveFee(id, payload, orgId),
    onSuccess: (res) => {
      invalidateAll(res.id);
      showToast({ variant: 'success', message: 'Fee waived and recorded.' });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Failed to waive fee'),
      });
    },
  });

  const updatePolicies = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      appointmentsApi.updatePolicies(payload, orgId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.appointments.all });
      showToast({ variant: 'success', message: 'Appointment policies saved.' });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractAppointmentErrMsg(err, 'Failed to update policies'),
      });
    },
  });

  return {
    checkSlots,
    create,
    updateNotes,
    addServiceLine,
    removeServiceLine,
    updateLineStatus,
    reassignResource,
    checkIn,
    transitionStatus,
    reschedule,
    cancel,
    markNoShow,
    waiveFee,
    updatePolicies,
  };
}
