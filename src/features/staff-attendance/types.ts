export type AttendanceTabKey =
  | 'overview'
  | 'daily'
  | 'my-attendance'
  | 'kiosk'
  | 'corrections'
  | 'approvals'
  | 'reports'
  | 'settings';

export type AttendanceStatus =
  | 'present'
  | 'late'
  | 'early_exit'
  | 'half_day'
  | 'absent'
  | 'on_leave'
  | 'holiday';

export type CheckInMethod = 'biometric' | 'geofenced_app' | 'manual' | 'admin_entry';

export type ApprovalStatus = 'pending' | 'approved' | 'reopened';

export interface AttendanceBranchRef {
  id: string;
  name: string;
  code?: string | null;
}

export interface AttendanceOverviewResponse {
  date: string;
  totalStaff: number;
  presentToday: number;
  currentlyCheckedIn: number;
  lateToday: number;
  absentToday: number;
  onLeaveToday: number;
  halfDayToday: number;
  punctualityRate: number;
  pendingCorrections: number;
  pendingApprovals: number;
  totalWorkedHoursToday: string;
  totalOvertimeHoursToday: string;
}

export interface CurrentlyCheckedInItem {
  attendanceId: string;
  staffId: string;
  employeeCode: string;
  fullName: string;
  profilePhotoUrl?: string | null;
  branch?: AttendanceBranchRef | null;
  checkInAt: string;
  checkInMethod?: string | null;
  currentDurationMinutes: number;
  currentDurationFormatted: string;
  status: AttendanceStatus;
}

export interface CurrentlyCheckedInResponse {
  count: number;
  data: CurrentlyCheckedInItem[];
}

export interface DailyAttendanceRow {
  staffId: string;
  attendanceId?: string | null;
  employeeCode: string;
  fullName: string;
  profilePhotoUrl?: string | null;
  designation: string;
  homeBranch?: AttendanceBranchRef | null;
  scheduledShift: string;
  checkInAt?: string | null;
  checkOutAt?: string | null;
  checkInMethod?: string | null;
  checkOutMethod?: string | null;
  workedMinutes: number | null;
  overtimeMinutes: number;
  status: AttendanceStatus;
  isCurrentlyIn?: boolean;
  isLocked?: boolean;
  hasPendingCorrection?: boolean;
}

export interface DailyAttendanceResponse {
  date: string;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: DailyAttendanceRow[];
}

export interface AttendanceHistoryRecord {
  id: string;
  staffId: string;
  branchId: string;
  attendanceDate: string;
  checkInAt?: string | null;
  checkOutAt?: string | null;
  checkInMethod?: string | null;
  checkOutMethod?: string | null;
  workedMinutes: number | null;
  overtimeMinutes: number;
  status: AttendanceStatus;
  isLocked?: boolean;
  branch?: AttendanceBranchRef | null;
}

export interface MyAttendanceScheduledShift {
  startTime: string;
  endTime: string;
  breakDurationMinutes?: number;
}

export interface MyAttendanceResponse {
  staff: {
    id: string;
    fullName: string;
    employeeCode: string;
    homeBranchId: string;
  };
  today: {
    date: string;
    attendance?: AttendanceHistoryRecord | null;
    attendanceRecord?: AttendanceHistoryRecord | null;
    scheduledShift?: MyAttendanceScheduledShift | null;
    isOnLeave?: boolean;
    isHoliday?: boolean;
    isCurrentlyIn?: boolean;
  };
  history:
    | {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        data: AttendanceHistoryRecord[];
      }
    | AttendanceHistoryRecord[];
}

export interface KioskPunchPayload {
  branchId: string;
  employeeCode: string;
  pin: string;
}

export interface KioskPunchResponse {
  action: 'check_in' | 'check_out';
  staffName: string;
  employeeCode: string;
  profilePhotoUrl?: string | null;
  message?: string;
}

export interface CheckInOutPayload {
  branchId: string;
  staffId?: string;
  method: CheckInMethod;
  latitude?: number;
  longitude?: number;
  notes?: string;
}

export interface ManualAttendancePayload {
  staffId: string;
  branchId: string;
  attendanceDate: string;
  checkInAt?: string;
  checkOutAt?: string;
  status?: 'present' | 'late' | 'early_exit' | 'half_day' | 'absent';
  reason?: string;
}

export interface AttendancePolicyRecord {
  id?: string;
  lateGraceMinutes: number;
  earlyExitGraceMinutes: number;
  halfDayThresholdMinutes: number;
  overtimeThresholdMinutes: number;
  overtimeRequiresApproval: boolean;
  absentCutoffMinutes: number;
  allowedCheckinMethods: string;
  isBranchOverride?: boolean;
  effectiveScope?: string;
}

export interface SaveAttendancePolicyPayload {
  branchId?: string;
  lateGraceMinutes: number;
  earlyExitGraceMinutes: number;
  halfDayThresholdMinutes: number;
  overtimeThresholdMinutes: number;
  overtimeRequiresApproval: boolean;
  absentCutoffMinutes: number;
  allowedCheckinMethods: string;
}

export interface AttendanceCorrectionRecord {
  id: string;
  attendanceId?: string | null;
  staffId: string;
  correctionDate: string;
  requestedCheckInAt?: string | null;
  requestedCheckOutAt?: string | null;
  reason: string;
  supportingDocumentUrl?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  reviewNotes?: string | null;
  staff?: {
    id: string;
    fullName: string;
    employeeCode: string;
    profilePhotoUrl?: string | null;
    homeBranch?: AttendanceBranchRef | null;
  } | null;
  attendance?: {
    checkInAt?: string | null;
    checkOutAt?: string | null;
    status?: AttendanceStatus | null;
  } | null;
}

export interface CorrectionsListResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: AttendanceCorrectionRecord[];
}

export interface SubmitCorrectionPayload {
  attendanceId?: string;
  staffId?: string;
  correctionDate: string;
  requestedCheckInAt?: string;
  requestedCheckOutAt?: string;
  reason: string;
  supportingDocumentUrl?: string;
}

export interface ReviewCorrectionPayload {
  reviewNotes?: string;
}

export interface PeriodReviewRow {
  staffId: string;
  employeeCode: string;
  fullName: string;
  profilePhotoUrl?: string | null;
  designation: string;
  homeBranch?: AttendanceBranchRef | null;
  totalRecordedDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  halfDays: number;
  leaveDays: number;
  holidayDays: number;
  totalWorkedMinutes: number;
  totalWorkedHoursFormatted: string;
  totalOvertimeMinutes: number;
  totalOvertimeHoursFormatted: string;
  pendingCorrectionCount: number;
  isClean: boolean;
  approvalId?: string | null;
  approvalStatus: ApprovalStatus;
  isLocked: boolean;
  approvedBy?: string | null;
  approvedAt?: string | null;
  reopenedReason?: string | null;
  reopenedBy?: string | null;
  reopenedAt?: string | null;
}

export interface PeriodReviewResponse {
  branchId: string;
  periodStart?: string;
  periodEnd?: string;
  data: PeriodReviewRow[];
}

export interface ApprovePeriodPayload {
  branchId: string;
  staffId?: string;
  staffIds?: string[];
  periodStart: string;
  periodEnd: string;
}

export interface ReopenPeriodPayload {
  reason: string;
}

export interface MonthlySummaryRow {
  id: string;
  staffId: string;
  employeeCode: string;
  fullName: string;
  profilePhotoUrl?: string | null;
  designation: string;
  branch?: AttendanceBranchRef | null;
  totalWorkingDays: number;
  year: number;
  month: number;
  totalPresentDays: number;
  totalAbsentDays: number;
  totalLateDays: number;
  totalHalfDays: number;
  totalLeaveDays: number;
  totalWorkedMinutes: number;
  totalWorkedHoursFormatted: string;
  totalOvertimeMinutes: number;
  totalOvertimeHoursFormatted: string;
  isFinal: boolean;
  generatedAt: string;
}

export interface MonthlySummaryResponse {
  branchId: string;
  year: number;
  month: number;
  isFinal: boolean;
  statusLabel: string;
  totalEmployees: number;
  data: MonthlySummaryRow[];
}

export interface CorrectionModalTarget {
  attendanceId?: string | null;
  prefilledDate?: string;
  attendanceDate?: string;
  staffId?: string;
}

export interface AttendanceStaffOption {
  id: string;
  fullName: string;
  employeeCode: string;
}
