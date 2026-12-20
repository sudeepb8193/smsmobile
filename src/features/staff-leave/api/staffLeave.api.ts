import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AdjustBalancePayload,
  ApplyLeavePayload,
  BlackoutPeriodRecord,
  InitializeBalancesPayload,
  LeaveBalanceRecord,
  LeaveBalanceTransaction,
  LeaveCalendarEvent,
  LeaveRequestRecord,
  LeaveSummaryReportResponse,
  LeaveTypeRecord,
  PaginatedLeaveResponse,
  ProcessAccrualPayload,
  ProcessCarryForwardPayload,
  ReviewLeavePayload,
  SaveBlackoutPayload,
  SaveLeaveTypePayload,
} from '../types';

function cleanParams(
  params: Record<string, string | number | boolean | undefined | null> = {},
): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      out[key] = val;
    }
  }
  return out;
}

export const staffLeaveApi = {
  // Task 9.1: Leave Types & Policy
  // Note: organization context is injected by apiClient via x-organization-id header;
  // Query*Dto classes on backend reject extra query params under forbidNonWhitelisted.
  fetchLeaveTypes(
    params: { status?: string; search?: string; page?: number; limit?: number } = {},
  ) {
    return apiClient.get<
      LeaveTypeRecord[] | PaginatedLeaveResponse<LeaveTypeRecord>
    >(API_ENDPOINTS.STAFF_LEAVE.TYPES, { params: cleanParams(params) });
  },

  fetchLeaveTypeById(id: string) {
    return apiClient.get<LeaveTypeRecord>(
      API_ENDPOINTS.STAFF_LEAVE.TYPE_BY_ID(id),
    );
  },

  createLeaveType(payload: SaveLeaveTypePayload) {
    return apiClient.post<LeaveTypeRecord>(
      API_ENDPOINTS.STAFF_LEAVE.TYPES,
      payload,
    );
  },

  updateLeaveType(id: string, payload: Partial<SaveLeaveTypePayload>) {
    return apiClient.patch<LeaveTypeRecord>(
      API_ENDPOINTS.STAFF_LEAVE.TYPE_BY_ID(id),
      payload,
    );
  },

  updateLeaveTypeStatus(id: string, statusOrIsActive: string | boolean) {
    const status =
      typeof statusOrIsActive === 'string'
        ? statusOrIsActive
        : statusOrIsActive
          ? 'active'
          : 'inactive';
    return apiClient.patch<LeaveTypeRecord>(
      API_ENDPOINTS.STAFF_LEAVE.TYPE_STATUS(id),
      { status, isActive: status === 'active' },
    );
  },

  seedDefaultLeaveTypes() {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_LEAVE.TYPE_SEED_DEFAULTS,
      {},
    );
  },

  // Task 9.2: Leave Balance & Accrual
  fetchStaffBalances(
    params: {
      branchId?: string;
      leaveTypeId?: string;
      year?: number;
      search?: string;
      sortBy?: string;
      sortOrder?: string;
      page?: number;
      limit?: number;
    } = {},
  ) {
    return apiClient.get<
      LeaveBalanceRecord[] | PaginatedLeaveResponse<LeaveBalanceRecord>
    >(API_ENDPOINTS.STAFF_LEAVE.BALANCES, { params: cleanParams(params) });
  },

  async fetchMyLeaveBalances(
    params: { year?: number } = {},
  ): Promise<LeaveBalanceRecord[]> {
    try {
      const res = await apiClient.get<
        | LeaveBalanceRecord[]
        | {
            data?: LeaveBalanceRecord[];
            balances?: LeaveBalanceRecord[];
            items?: LeaveBalanceRecord[];
          }
      >(API_ENDPOINTS.STAFF_LEAVE.MY_BALANCES, { params: cleanParams(params) });
      if (Array.isArray(res)) return res;
      return res?.data ?? res?.balances ?? res?.items ?? [];
    } catch {
      return [];
    }
  },

  fetchBalanceTransactions(
    params: {
      staffId?: string;
      leaveTypeId?: string;
      year?: number;
      transactionType?: string;
      page?: number;
      limit?: number;
    } = {},
  ) {
    return apiClient.get<
      | LeaveBalanceTransaction[]
      | PaginatedLeaveResponse<LeaveBalanceTransaction>
    >(API_ENDPOINTS.STAFF_LEAVE.BALANCE_TRANSACTIONS, {
      params: cleanParams(params),
    });
  },

  initializeStaffBalances(payload: InitializeBalancesPayload) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_LEAVE.BALANCES_INITIALIZE,
      payload,
    );
  },

  adjustStaffBalance(payload: AdjustBalancePayload) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_LEAVE.BALANCES_ADJUST,
      payload,
    );
  },

  processMonthlyAccrual(payload: ProcessAccrualPayload) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_LEAVE.BALANCES_PROCESS_ACCRUAL,
      payload,
    );
  },

  processCarryForward(payload: ProcessCarryForwardPayload) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_LEAVE.BALANCES_CARRY_FORWARD,
      payload,
    );
  },

  // Task 9.3: Leave Application & Request Workflow
  applyForLeave(payload: ApplyLeavePayload) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_LEAVE.REQUESTS,
      payload,
    );
  },

  fetchLeaveRequests(
    params: {
      branchId?: string;
      status?: string;
      leaveTypeId?: string;
      search?: string;
      sortBy?: string;
      sortOrder?: string;
      page?: number;
      limit?: number;
    } = {},
  ) {
    return apiClient.get<
      LeaveRequestRecord[] | PaginatedLeaveResponse<LeaveRequestRecord>
    >(API_ENDPOINTS.STAFF_LEAVE.REQUESTS, { params: cleanParams(params) });
  },

  async fetchMyLeaveRequests(
    params: { page?: number; limit?: number } = {},
  ): Promise<LeaveRequestRecord[]> {
    try {
      const res = await apiClient.get<
        | LeaveRequestRecord[]
        | { data?: LeaveRequestRecord[]; items?: LeaveRequestRecord[] }
      >(API_ENDPOINTS.STAFF_LEAVE.MY_REQUESTS, { params: cleanParams(params) });
      if (Array.isArray(res)) return res;
      return res?.data ?? res?.items ?? [];
    } catch {
      return [];
    }
  },

  fetchLeaveRequestById(id: string) {
    return apiClient.get<LeaveRequestRecord>(
      API_ENDPOINTS.STAFF_LEAVE.REQUEST_BY_ID(id),
    );
  },

  cancelLeaveRequest(id: string, reason = '') {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_LEAVE.REQUEST_CANCEL(id),
      { reason },
    );
  },

  // Task 9.4: Leave Approval & Audit Trail
  fetchPendingApprovals(
    params: {
      branchId?: string;
      search?: string;
      sortBy?: string;
      sortOrder?: string;
      page?: number;
      limit?: number;
    } = {},
  ) {
    return apiClient.get<
      LeaveRequestRecord[] | PaginatedLeaveResponse<LeaveRequestRecord>
    >(API_ENDPOINTS.STAFF_LEAVE.APPROVALS_PENDING, {
      params: cleanParams(params),
    });
  },

  reviewLeaveRequest(id: string, payload: ReviewLeavePayload) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_LEAVE.APPROVAL_REVIEW(id),
      payload,
    );
  },

  fetchApprovalHistory(id: string) {
    return apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_LEAVE.APPROVAL_HISTORY(id),
    );
  },

  // Task 9.5: Leave Calendar & Blackout Periods
  fetchLeaveCalendar(params: {
    startDate: string;
    endDate: string;
    branchId?: string;
  }) {
    return apiClient.get<
      | LeaveCalendarEvent[]
      | {
          events?: LeaveCalendarEvent[];
          leaves?: LeaveCalendarEvent[];
          data?: LeaveCalendarEvent[];
        }
    >(API_ENDPOINTS.STAFF_LEAVE.CALENDAR, { params: cleanParams(params) });
  },

  fetchBlackoutPeriods(
    params: {
      branchId?: string;
      page?: number;
      limit?: number;
    } = {},
  ) {
    return apiClient.get<
      BlackoutPeriodRecord[] | PaginatedLeaveResponse<BlackoutPeriodRecord>
    >(API_ENDPOINTS.STAFF_LEAVE.BLACKOUT, { params: cleanParams(params) });
  },

  createBlackoutPeriod(payload: SaveBlackoutPayload) {
    return apiClient.post<BlackoutPeriodRecord>(
      API_ENDPOINTS.STAFF_LEAVE.BLACKOUT,
      payload,
    );
  },

  updateBlackoutPeriod(id: string, payload: Partial<SaveBlackoutPayload>) {
    return apiClient.put<BlackoutPeriodRecord>(
      API_ENDPOINTS.STAFF_LEAVE.BLACKOUT_BY_ID(id),
      payload,
    );
  },

  deleteBlackoutPeriod(id: string) {
    return apiClient.delete<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_LEAVE.BLACKOUT_BY_ID(id),
    );
  },

  // Leave Reports & CSV Export
  fetchLeaveSummaryReport(params: { year?: number; branchId?: string } = {}) {
    return apiClient.get<LeaveSummaryReportResponse>(
      API_ENDPOINTS.STAFF_LEAVE.REPORTS_SUMMARY,
      { params: cleanParams(params) },
    );
  },

  async exportLeaveCsv(
    params: { year?: number; branchId?: string } = {},
  ): Promise<string> {
    const res = await apiClient.get<string | { csv?: string }>(
      API_ENDPOINTS.STAFF_LEAVE.REPORTS_EXPORT_CSV,
      {
        params: cleanParams(params),
        headers: { Accept: 'text/csv, application/json' },
        responseType: 'text',
      },
    );
    if (typeof res === 'string') return res;
    return res?.csv ?? '';
  },
};
