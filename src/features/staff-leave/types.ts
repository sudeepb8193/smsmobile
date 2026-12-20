export type LeaveTabKey =
  | 'overview'
  | 'requests'
  | 'approvals'
  | 'balances'
  | 'calendar'
  | 'my-leave'
  | 'policies'
  | 'blackout'
  | 'adjustments'
  | 'reports';

export type LeaveRequestStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export type LeaveAccrualMethod = 'annual_grant' | 'monthly_accrual' | 'none';

export type LeaveGenderScope = 'all' | 'female' | 'male';

export type BlackoutRestrictionType = 'block_all' | 'limit_percentage';

export interface LeaveBranchRef {
  id: string;
  name: string;
  code?: string | null;
}

export interface LeaveStaffRef {
  id: string;
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  employeeCode?: string | null;
  profilePhotoUrl?: string | null;
  homeBranchId?: string | null;
  homeBranch?: LeaveBranchRef | null;
  branch?: LeaveBranchRef | null;
}

export interface LeaveTypeRecord {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  isPaid: boolean;
  accrualMethod: LeaveAccrualMethod | string;
  annualEntitlementDays?: number;
  annualEntitlement?: number;
  monthlyAccrualDays?: number | null;
  monthlyAccrualRate?: number | null;
  maxCarryForwardDays?: number;
  minNoticeDays?: number;
  documentRequiredAfterDays?: number | null;
  documentRequiredThreshold?: number | null;
  isDocumentRequired?: boolean;
  applicableGender?: LeaveGenderScope | string;
  genderApplicability?: LeaveGenderScope | string;
  colorCode?: string | null;
  status?: 'active' | 'inactive' | string;
  isActive?: boolean;
}

export interface SaveLeaveTypePayload {
  name: string;
  code: string;
  description?: string;
  isPaid: boolean;
  accrualMethod: string;
  annualEntitlementDays: number;
  monthlyAccrualDays?: number;
  maxCarryForwardDays: number;
  minNoticeDays: number;
  documentRequiredAfterDays?: number;
  applicableGender: string;
  colorCode?: string;
  status: 'active' | 'inactive';
}

export interface LeaveBalanceRecord {
  id: string;
  staffId: string;
  leaveTypeId: string;
  balanceYear?: number;
  entitledDays?: number;
  openingBalanceDays?: number;
  accruedDays?: number;
  usedDays?: number;
  pendingDays?: number;
  availableDays?: number;
  closingBalanceDays?: number;
  staff?: LeaveStaffRef | null;
  leaveType?: Partial<LeaveTypeRecord> | null;
}

export interface LeaveBalanceTransaction {
  id: string;
  staffId: string;
  leaveTypeId: string;
  staffName?: string | null;
  leaveTypeName?: string | null;
  transactionType: string;
  adjustmentDays?: number;
  amount?: number;
  previousBalance?: number | null;
  beforeBalance?: number | null;
  newBalance?: number | null;
  afterBalance?: number | null;
  reason?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface AdjustBalancePayload {
  staffId: string;
  leaveTypeId: string;
  balanceYear: number;
  year: number;
  adjustmentDays: number;
  reason: string;
  notes?: string;
}

export interface InitializeBalancesPayload {
  staffId: string;
  leaveTypeId?: string;
  balanceYear?: number;
  year?: number;
  branchId?: string;
}

export interface ProcessAccrualPayload {
  year: number;
  month: number;
  branchId?: string;
}

export interface ProcessCarryForwardPayload {
  fromYear: number;
  toYear: number;
  branchId?: string;
}

export interface LeaveRequestRecord {
  id: string;
  staffId: string;
  leaveTypeId: string;
  branchId?: string | null;
  startDate: string;
  endDate: string;
  totalDays?: number;
  durationDays?: number;
  isHalfDay?: boolean;
  halfDayPeriod?: string | null;
  reason?: string | null;
  emergencyContactPhone?: string | null;
  coveringStaffId?: string | null;
  supportingDocumentUrl?: string | null;
  status: LeaveRequestStatus | string;
  appliedAt?: string | null;
  createdAt?: string | null;
  staff?: LeaveStaffRef | null;
  branch?: LeaveBranchRef | null;
  leaveType?: Partial<LeaveTypeRecord> | null;
  balanceMetrics?: {
    availableBalance?: number;
    availableDays?: number;
  } | null;
}

export interface ApplyLeavePayload {
  staffId?: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  isHalfDay: boolean;
  halfDayPeriod?: 'morning' | 'afternoon';
  reason: string;
  emergencyContactPhone?: string;
  coveringStaffId?: string;
  supportingDocumentUrl?: string;
  notes?: string;
}

export interface ReviewLeavePayload {
  action: 'approve' | 'reject';
  rejectionReason?: string;
  notes?: string;
}

export interface BlackoutPeriodRecord {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  restrictionType: BlackoutRestrictionType | string;
  maxAllowedLeavePercentage?: number | null;
  maxPercentageStaffOnLeave?: number | null;
  branchId?: string | null;
  applicableBranchIds?: string[];
  exemptLeaveTypeIds?: string[];
  reason?: string | null;
  notes?: string | null;
  isActive?: boolean;
}

export interface SaveBlackoutPayload {
  name: string;
  startDate: string;
  endDate: string;
  restrictionType: string;
  maxAllowedLeavePercentage?: number;
  maxPercentageStaffOnLeave?: number;
  branchId?: string;
  applicableBranchIds?: string[];
  exemptLeaveTypeIds?: string[];
  reason?: string;
  notes?: string;
  isActive: boolean;
}

export interface LeaveCalendarEvent {
  id?: string;
  staffName?: string | null;
  title?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  date?: string | null;
  colorCode?: string | null;
}

export interface LeaveReportBreakdownRow {
  leaveTypeId?: string;
  name: string;
  code: string;
  isPaid?: boolean;
  totalRequests?: number;
  totalDays?: number;
  avgDaysPerRequest?: number | string | null;
}

export interface LeaveSummaryReportResponse {
  summary?: {
    totalDaysTaken?: number;
    totalPaidDays?: number;
    totalUnpaidDays?: number;
    employeesOnLeaveCount?: number;
  };
  breakdown?: LeaveReportBreakdownRow[] | { data?: LeaveReportBreakdownRow[] };
}

export interface PaginatedLeaveResponse<T> {
  total?: number;
  count?: number;
  page?: number;
  limit?: number;
  meta?: { total?: number; page?: number; limit?: number; totalPages?: number };
  data?: T[];
  items?: T[];
}
