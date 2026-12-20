import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  ApprovePeriodPayload,
  AttendanceOverviewResponse,
  AttendancePolicyRecord,
  CheckInOutPayload,
  CorrectionsListResponse,
  CurrentlyCheckedInResponse,
  DailyAttendanceResponse,
  KioskPunchPayload,
  KioskPunchResponse,
  ManualAttendancePayload,
  MonthlySummaryResponse,
  MyAttendanceResponse,
  PeriodReviewResponse,
  ReopenPeriodPayload,
  ReviewCorrectionPayload,
  SaveAttendancePolicyPayload,
  SubmitCorrectionPayload,
} from '../types';

function buildParams(
  organizationId?: string | null,
  extra: Record<string, string | number | undefined | null> = {},
): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (organizationId) {
    params.organizationId = organizationId;
  }
  for (const [key, val] of Object.entries(extra)) {
    if (val !== undefined && val !== null && val !== '') {
      params[key] = val;
    }
  }
  return params;
}

export const staffAttendanceApi = {
  // Task 8.1: Punching & Daily Attendance
  checkInStaff(payload: CheckInOutPayload, organizationId?: string | null) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_ATTENDANCE.CHECK_IN,
      payload,
      { params: buildParams(organizationId) },
    );
  },

  checkOutStaff(payload: CheckInOutPayload, organizationId?: string | null) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_ATTENDANCE.CHECK_OUT,
      payload,
      { params: buildParams(organizationId) },
    );
  },

  punchKiosk(payload: KioskPunchPayload) {
    return apiClient.post<KioskPunchResponse>(
      API_ENDPOINTS.STAFF_ATTENDANCE.KIOSK_PUNCH,
      payload,
    );
  },

  submitManualAttendance(
    payload: ManualAttendancePayload,
    organizationId?: string | null,
  ) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_ATTENDANCE.MANUAL_ENTRY,
      payload,
      { params: buildParams(organizationId) },
    );
  },

  fetchDailyAttendance(
    params: {
      branchId?: string;
      date?: string;
      status?: string;
      search?: string;
      page?: number;
      limit?: number;
    } = {},
    organizationId?: string | null,
  ) {
    return apiClient.get<DailyAttendanceResponse>(
      API_ENDPOINTS.STAFF_ATTENDANCE.DAILY,
      { params: buildParams(organizationId, params) },
    );
  },

  fetchCurrentlyCheckedIn(
    branchId?: string | null,
    organizationId?: string | null,
  ) {
    return apiClient.get<CurrentlyCheckedInResponse>(
      API_ENDPOINTS.STAFF_ATTENDANCE.CURRENTLY_CHECKED_IN,
      { params: buildParams(organizationId, { branchId: branchId ?? undefined }) },
    );
  },

  fetchMyAttendance(
    params: {
      startDate?: string;
      endDate?: string;
      page?: number;
      limit?: number;
    } = {},
    organizationId?: string | null,
  ) {
    return apiClient.get<MyAttendanceResponse>(
      API_ENDPOINTS.STAFF_ATTENDANCE.ME,
      { params: buildParams(organizationId, params) },
    );
  },

  // Task 8.2: Attendance Policies
  fetchEffectivePolicy(
    branchId?: string | null,
    organizationId?: string | null,
  ) {
    return apiClient.get<AttendancePolicyRecord>(
      API_ENDPOINTS.STAFF_ATTENDANCE.POLICY_EFFECTIVE,
      { params: buildParams(organizationId, { branchId: branchId ?? undefined }) },
    );
  },

  saveOrganizationPolicy(
    payload: SaveAttendancePolicyPayload,
    organizationId?: string | null,
  ) {
    return apiClient.post<AttendancePolicyRecord>(
      API_ENDPOINTS.STAFF_ATTENDANCE.POLICY_ORGANIZATION,
      payload,
      { params: buildParams(organizationId) },
    );
  },

  saveBranchPolicy(
    branchId: string,
    payload: SaveAttendancePolicyPayload,
    organizationId?: string | null,
  ) {
    return apiClient.post<AttendancePolicyRecord>(
      API_ENDPOINTS.STAFF_ATTENDANCE.POLICY_BRANCH(branchId),
      payload,
      { params: buildParams(organizationId) },
    );
  },

  deleteBranchPolicy(branchId: string, organizationId?: string | null) {
    return apiClient.delete<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_ATTENDANCE.POLICY_BRANCH(branchId),
      { params: buildParams(organizationId) },
    );
  },

  // Task 8.3: Attendance Corrections
  submitCorrectionRequest(
    payload: SubmitCorrectionPayload,
    organizationId?: string | null,
  ) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_ATTENDANCE.CORRECTIONS_REQUEST,
      payload,
      { params: buildParams(organizationId) },
    );
  },

  fetchPendingCorrections(
    params: {
      branchId?: string;
      search?: string;
      page?: number;
      limit?: number;
    } = {},
    organizationId?: string | null,
  ) {
    return apiClient.get<CorrectionsListResponse>(
      API_ENDPOINTS.STAFF_ATTENDANCE.CORRECTIONS_PENDING,
      { params: buildParams(organizationId, params) },
    );
  },

  fetchMyCorrections(
    params: { page?: number; limit?: number } = {},
    organizationId?: string | null,
  ) {
    return apiClient.get<CorrectionsListResponse>(
      API_ENDPOINTS.STAFF_ATTENDANCE.CORRECTIONS_MY,
      { params: buildParams(organizationId, params) },
    );
  },

  approveCorrection(
    correctionId: string,
    payload: ReviewCorrectionPayload = {},
    organizationId?: string | null,
  ) {
    return apiClient.patch<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_ATTENDANCE.CORRECTION_APPROVE(correctionId),
      payload,
      { params: buildParams(organizationId) },
    );
  },

  rejectCorrection(
    correctionId: string,
    payload: ReviewCorrectionPayload = {},
    organizationId?: string | null,
  ) {
    return apiClient.patch<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_ATTENDANCE.CORRECTION_REJECT(correctionId),
      payload,
      { params: buildParams(organizationId) },
    );
  },

  // Task 8.4: Pay-Period Approval & Lock
  fetchPeriodReview(
    branchId: string,
    periodStart: string,
    periodEnd: string,
    organizationId?: string | null,
  ) {
    return apiClient.get<PeriodReviewResponse>(
      API_ENDPOINTS.STAFF_ATTENDANCE.APPROVAL_PERIOD_REVIEW,
      { params: buildParams(organizationId, { branchId, periodStart, periodEnd }) },
    );
  },

  approvePeriod(payload: ApprovePeriodPayload, organizationId?: string | null) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_ATTENDANCE.APPROVAL_PERIOD_APPROVE,
      payload,
      { params: buildParams(organizationId) },
    );
  },

  approveAllClean(
    branchId: string,
    periodStart: string,
    periodEnd: string,
    organizationId?: string | null,
  ) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_ATTENDANCE.APPROVAL_PERIOD_APPROVE_ALL_CLEAN,
      undefined,
      { params: buildParams(organizationId, { branchId, periodStart, periodEnd }) },
    );
  },

  reopenPeriod(
    approvalId: string,
    payload: ReopenPeriodPayload,
    organizationId?: string | null,
  ) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_ATTENDANCE.APPROVAL_PERIOD_REOPEN(approvalId),
      payload,
      { params: buildParams(organizationId) },
    );
  },

  fetchPayrollReadyAttendance(
    branchId: string,
    periodStart: string,
    periodEnd: string,
    organizationId?: string | null,
  ) {
    return apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_ATTENDANCE.APPROVAL_PAYROLL_READY,
      { params: buildParams(organizationId, { branchId, periodStart, periodEnd }) },
    );
  },

  // Task 8.5: Monthly Summary & Reports
  fetchAttendanceOverview(
    params: { branchId?: string; date?: string } = {},
    organizationId?: string | null,
  ) {
    return apiClient.get<AttendanceOverviewResponse>(
      API_ENDPOINTS.STAFF_ATTENDANCE.SUMMARY_OVERVIEW,
      { params: buildParams(organizationId, params) },
    );
  },

  fetchMonthlySummary(
    branchId: string,
    year: number,
    month: number,
    organizationId?: string | null,
  ) {
    return apiClient.get<MonthlySummaryResponse>(
      API_ENDPOINTS.STAFF_ATTENDANCE.SUMMARY_MONTHLY,
      { params: buildParams(organizationId, { branchId, year, month }) },
    );
  },

  recalculateMonthlySummary(
    branchId: string,
    year: number,
    month: number,
    organizationId?: string | null,
  ) {
    return apiClient.post<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.STAFF_ATTENDANCE.SUMMARY_MONTHLY_RECALCULATE,
      undefined,
      { params: buildParams(organizationId, { branchId, year, month }) },
    );
  },

  async exportMonthlySummaryCsv(
    branchId: string,
    year: number,
    month: number,
    organizationId?: string | null,
  ): Promise<string> {
    const res = await apiClient.get<string | { csv?: string }>(
      API_ENDPOINTS.STAFF_ATTENDANCE.SUMMARY_MONTHLY_EXPORT,
      {
        params: buildParams(organizationId, { branchId, year, month }),
        headers: { Accept: 'text/csv, application/json' },
        responseType: 'text',
      },
    );
    if (typeof res === 'string') return res;
    return res?.csv ?? '';
  },
};
