import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AppointmentBranchRef,
  AppointmentPolicies,
  AppointmentQueryFilters,
  AppointmentRecord,
  AppointmentSummary,
  AvailabilitySlotsResult,
  BookingAddonOption,
  BookingCustomerOption,
  BookingResourcesResult,
  BookingServiceOption,
  BookingStaffOption,
  PaginatedAppointmentsResponse,
} from '../types';

function orgConfig(orgId?: string | null) {
  return orgId ? { headers: { 'x-organization-id': orgId } } : undefined;
}

function toQueryString(params: Record<string, unknown> = {}): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const appointmentsApi = {
  // ==================== Operational & Staff APIs ====================

  getSummary(params: { branchId?: string } = {}, orgId?: string | null) {
    return apiClient.get<AppointmentSummary>(
      `${API_ENDPOINTS.APPOINTMENTS.SUMMARY}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  listAppointments(params: AppointmentQueryFilters = {}, orgId?: string | null) {
    return apiClient.get<PaginatedAppointmentsResponse>(
      `${API_ENDPOINTS.APPOINTMENTS.LIST_CREATE}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  listMyAppointments(params: AppointmentQueryFilters = {}, orgId?: string | null) {
    return apiClient.get<PaginatedAppointmentsResponse>(
      `${API_ENDPOINTS.APPOINTMENTS.MY}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  getDetail(id: string, orgId?: string | null) {
    return apiClient.get<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.BY_ID(id),
      orgConfig(orgId),
    );
  },

  getHistory(id: string, orgId?: string | null) {
    return apiClient.get<{
      appointmentId: string;
      appointmentCode: string;
      statusLogs: AppointmentRecord['statusLogs'];
      rescheduleLogs: AppointmentRecord['rescheduleLogs'];
      cancellation: AppointmentRecord['cancellation'];
    }>(API_ENDPOINTS.APPOINTMENTS.HISTORY(id), orgConfig(orgId));
  },

  getPolicies(branchId?: string, orgId?: string | null) {
    return apiClient.get<AppointmentPolicies>(
      `${API_ENDPOINTS.APPOINTMENTS.POLICIES}${toQueryString({ branchId })}`,
      orgConfig(orgId),
    );
  },

  updatePolicies(payload: Record<string, unknown>, orgId?: string | null) {
    return apiClient.put<AppointmentPolicies>(
      API_ENDPOINTS.APPOINTMENTS.POLICIES,
      payload,
      orgConfig(orgId),
    );
  },

  // ==================== Booking Context & Centralized Availability ====================

  searchBookingCustomers(
    params: { search?: string; limit?: number } | string = {},
    orgId?: string | null,
  ) {
    const normalized = typeof params === 'string' ? { search: params } : params;
    return apiClient.get<BookingCustomerOption[]>(
      `${API_ENDPOINTS.APPOINTMENTS.CONTEXT_CUSTOMERS}${toQueryString({ ...normalized })}`,
      orgConfig(orgId),
    );
  },

  getBookingServices(
    params: { branchId: string; search?: string; date?: string; limit?: number },
    orgId?: string | null,
  ) {
    return apiClient.get<BookingServiceOption[]>(
      `${API_ENDPOINTS.APPOINTMENTS.CONTEXT_SERVICES}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  getBookingStaff(
    params: { branchId: string; serviceId: string },
    orgId?: string | null,
  ) {
    return apiClient.get<BookingStaffOption[]>(
      `${API_ENDPOINTS.APPOINTMENTS.CONTEXT_STAFF}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  getBookingAddons(
    params: { branchId: string; serviceId: string },
    orgId?: string | null,
  ) {
    return apiClient.get<{ items: BookingAddonOption[] }>(
      `${API_ENDPOINTS.APPOINTMENTS.CONTEXT_ADDONS}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  getBookingResources(
    params: { branchId: string; serviceId: string },
    orgId?: string | null,
  ) {
    return apiClient.get<BookingResourcesResult>(
      `${API_ENDPOINTS.APPOINTMENTS.CONTEXT_RESOURCES}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  checkAvailableSlots(payload: Record<string, unknown>, orgId?: string | null) {
    return apiClient.post<AvailabilitySlotsResult>(
      API_ENDPOINTS.APPOINTMENTS.AVAILABILITY_SLOTS,
      payload,
      orgConfig(orgId),
    );
  },

  // ==================== Mutations ====================

  createAppointment(payload: Record<string, unknown>, orgId?: string | null) {
    return apiClient.post<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.LIST_CREATE,
      payload,
      orgConfig(orgId),
    );
  },

  updateAppointmentNotes(
    id: string,
    payload: { notes?: string },
    orgId?: string | null,
  ) {
    return apiClient.patch<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.BY_ID(id),
      payload,
      orgConfig(orgId),
    );
  },

  addServiceLine(
    id: string,
    payload: { serviceId: string; staffId?: string },
    orgId?: string | null,
  ) {
    return apiClient.post<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.SERVICES(id),
      payload,
      orgConfig(orgId),
    );
  },

  removeServiceLine(id: string, lineItemId: string, orgId?: string | null) {
    return apiClient.delete<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.REMOVE_SERVICE(id, lineItemId),
      orgConfig(orgId),
    );
  },

  updateServiceLineStatus(
    id: string,
    lineItemId: string,
    payload: { status: string },
    orgId?: string | null,
  ) {
    return apiClient.patch<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.LINE_STATUS(id, lineItemId),
      payload,
      orgConfig(orgId),
    );
  },

  reassignResource(
    id: string,
    bookingId: string,
    payload: { newResourceId: string; note?: string },
    orgId?: string | null,
  ) {
    return apiClient.patch<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.REASSIGN_RESOURCE(id, bookingId),
      payload,
      orgConfig(orgId),
    );
  },

  checkIn(id: string, payload: Record<string, unknown> = {}, orgId?: string | null) {
    return apiClient.post<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.CHECK_IN(id),
      payload,
      orgConfig(orgId),
    );
  },

  transitionStatus(
    id: string,
    payload: { status: string; note?: string },
    orgId?: string | null,
  ) {
    return apiClient.patch<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.STATUS(id),
      payload,
      orgConfig(orgId),
    );
  },

  reschedule(id: string, payload: Record<string, unknown>, orgId?: string | null) {
    return apiClient.post<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.RESCHEDULE(id),
      payload,
      orgConfig(orgId),
    );
  },

  cancel(id: string, payload: Record<string, unknown>, orgId?: string | null) {
    return apiClient.post<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.CANCEL(id),
      payload,
      orgConfig(orgId),
    );
  },

  markNoShow(
    id: string,
    payload: Record<string, unknown> = {},
    orgId?: string | null,
  ) {
    return apiClient.post<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.NO_SHOW(id),
      payload,
      orgConfig(orgId),
    );
  },

  waiveFee(
    id: string,
    payload: { reason: string },
    orgId?: string | null,
  ) {
    return apiClient.post<AppointmentRecord>(
      API_ENDPOINTS.APPOINTMENTS.WAIVE_FEE(id),
      payload,
      orgConfig(orgId),
    );
  },

  // ==================== Customer Portal APIs ====================

  listPortalAppointments(
    params: AppointmentQueryFilters = {},
    orgId?: string | null,
  ) {
    return apiClient.get<PaginatedAppointmentsResponse>(
      `${API_ENDPOINTS.PORTAL_APPOINTMENTS.LIST_CREATE}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  getPortalDetail(id: string, orgId?: string | null) {
    return apiClient.get<AppointmentRecord>(
      API_ENDPOINTS.PORTAL_APPOINTMENTS.BY_ID(id),
      orgConfig(orgId),
    );
  },

  getPortalBranches(orgId?: string | null) {
    return apiClient.get<AppointmentBranchRef[]>(
      API_ENDPOINTS.PORTAL_APPOINTMENTS.BRANCHES,
      orgConfig(orgId),
    );
  },

  getPortalServices(
    params: { branchId: string; search?: string; date?: string; limit?: number },
    orgId?: string | null,
  ) {
    return apiClient.get<BookingServiceOption[]>(
      `${API_ENDPOINTS.PORTAL_APPOINTMENTS.SERVICES}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  getPortalStaff(
    params: { branchId: string; serviceId: string },
    orgId?: string | null,
  ) {
    return apiClient.get<BookingStaffOption[]>(
      `${API_ENDPOINTS.PORTAL_APPOINTMENTS.STAFF}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  getPortalAddons(
    params: { branchId: string; serviceId: string },
    orgId?: string | null,
  ) {
    return apiClient.get<{ items: BookingAddonOption[] }>(
      `${API_ENDPOINTS.PORTAL_APPOINTMENTS.ADDONS}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  checkPortalAvailableSlots(
    payload: Record<string, unknown>,
    orgId?: string | null,
  ) {
    return apiClient.post<AvailabilitySlotsResult>(
      API_ENDPOINTS.PORTAL_APPOINTMENTS.AVAILABILITY_SLOTS,
      payload,
      orgConfig(orgId),
    );
  },

  createPortalAppointment(
    payload: Record<string, unknown>,
    orgId?: string | null,
  ) {
    return apiClient.post<AppointmentRecord>(
      API_ENDPOINTS.PORTAL_APPOINTMENTS.LIST_CREATE,
      payload,
      orgConfig(orgId),
    );
  },

  confirmPortalAppointment(id: string, orgId?: string | null) {
    return apiClient.post<AppointmentRecord>(
      API_ENDPOINTS.PORTAL_APPOINTMENTS.CONFIRM(id),
      {},
      orgConfig(orgId),
    );
  },

  reschedulePortalAppointment(
    id: string,
    payload: Record<string, unknown>,
    orgId?: string | null,
  ) {
    return apiClient.post<AppointmentRecord>(
      API_ENDPOINTS.PORTAL_APPOINTMENTS.RESCHEDULE(id),
      payload,
      orgConfig(orgId),
    );
  },

  cancelPortalAppointment(
    id: string,
    payload: Record<string, unknown>,
    orgId?: string | null,
  ) {
    return apiClient.post<AppointmentRecord>(
      API_ENDPOINTS.PORTAL_APPOINTMENTS.CANCEL(id),
      payload,
      orgConfig(orgId),
    );
  },

  // ==================== Filter Lookups ====================

  lookupBranches(orgId?: string | null) {
    return apiClient.get<{ items?: AppointmentBranchRef[]; data?: AppointmentBranchRef[] } | AppointmentBranchRef[]>(
      `${API_ENDPOINTS.BRANCHES.LIST}?limit=50&status=active`,
      orgConfig(orgId),
    );
  },

  lookupBranchStaff(branchId?: string, orgId?: string | null) {
    return apiClient.get<
      | { items?: { id: string; fullName: string }[]; data?: { id: string; fullName: string }[] }
      | { id: string; fullName: string }[]
    >(
      `${API_ENDPOINTS.STAFF.LIST}${toQueryString({
        branchId,
        limit: 100,
        employmentStatus: 'active',
      })}`,
      orgConfig(orgId),
    );
  },

  lookupOrgServices(orgId?: string | null) {
    return apiClient.get<
      | { items?: { id: string; name: string }[]; data?: { id: string; name: string }[] }
      | { id: string; name: string }[]
    >(
      `${API_ENDPOINTS.SERVICES.LIST_CREATE}?limit=100&status=active`,
      orgConfig(orgId),
    );
  },
};
