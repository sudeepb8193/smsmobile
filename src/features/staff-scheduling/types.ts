export type SchedulingTabKey =
  | 'overview'
  | 'templates'
  | 'weekly'
  | 'preferences'
  | 'overrides'
  | 'blocked';

export type ShiftColorTag =
  | 'default'
  | 'blue'
  | 'green'
  | 'amber'
  | 'purple'
  | 'rose'
  | 'teal'
  | 'indigo'
  | 'cyan'
  | 'emerald';

export type ShiftTemplateStatus = 'active' | 'inactive';

export type AvailabilityPreferenceType = 'preferred' | 'avoid' | 'unavailable';

export type ScheduleOverrideType =
  | 'extra_shift'
  | 'shift_change'
  | 'early_leave'
  | 'late_arrival'
  | 'day_off';

export type OverrideApprovalStatus =
  | 'not_required'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export type BlockedTimeReasonCategory =
  | 'training'
  | 'meeting'
  | 'personal'
  | 'other';

export interface SchedulingBranchRef {
  id: string;
  name: string;
  code?: string | null;
}

export interface SchedulingStaffRef {
  id: string;
  fullName: string;
  employeeCode?: string | null;
  profilePhotoUrl?: string | null;
  avatarUrl?: string | null;
  primaryDesignation?: string | null;
  homeBranchId?: string | null;
  homeBranch?: SchedulingBranchRef | null;
  user?: {
    id: string;
    email?: string | null;
    displayName?: string | null;
  } | null;
}

export interface ShiftTemplateRecord {
  id: string;
  organizationId: string;
  branchId?: string | null;
  name: string;
  startTime: string;
  endTime: string;
  breakStartTime?: string | null;
  breakEndTime?: string | null;
  colorTag: ShiftColorTag;
  status: ShiftTemplateStatus;
  usedInCount?: number;
  _count?: {
    weeklyDays?: number;
  };
  branch?: SchedulingBranchRef | null;
}

export interface CreateShiftTemplatePayload {
  name: string;
  startTime: string;
  endTime: string;
  breakStartTime?: string | null;
  breakEndTime?: string | null;
  colorTag?: ShiftColorTag;
  branchId?: string | null;
}

export interface UpdateShiftTemplatePayload {
  name?: string;
  startTime?: string;
  endTime?: string;
  breakStartTime?: string | null;
  breakEndTime?: string | null;
  colorTag?: ShiftColorTag;
  branchId?: string | null;
  status?: ShiftTemplateStatus;
}

export interface WeeklyScheduleDayRecord {
  id?: string;
  dayOfWeek: number;
  isWorking: boolean;
  isDayOff?: boolean;
  shiftTemplateId?: string | null;
  shiftTemplate?: {
    id: string;
    name: string;
    startTime: string;
    endTime: string;
    breakStartTime?: string | null;
    breakEndTime?: string | null;
    colorTag?: ShiftColorTag | string;
  } | null;
  customStartTime?: string | null;
  customEndTime?: string | null;
  customBreakStartTime?: string | null;
  customBreakEndTime?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  breakStartTime?: string | null;
  breakEndTime?: string | null;
}

export interface WeeklyScheduleVersion {
  staffId: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  days: WeeklyScheduleDayRecord[];
}

export interface SaveWeeklyScheduleDayItem {
  dayOfWeek: number;
  isWorking: boolean;
  shiftTemplateId?: string | null;
  customStartTime?: string | null;
  customEndTime?: string | null;
  customBreakStartTime?: string | null;
  customBreakEndTime?: string | null;
}

export interface SaveWeeklySchedulePayload {
  staffId: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  days: SaveWeeklyScheduleDayItem[];
}

export interface CopyWeeklySchedulePayload {
  sourceStaffId: string;
  targetStaffIds: string[];
  effectiveFrom: string;
  effectiveTo?: string | null;
}

export interface TeamScheduleDayCell {
  date: string;
  dayOfWeek: number;
  isWorking: boolean;
  startTime?: string | null;
  endTime?: string | null;
  breakStartTime?: string | null;
  breakEndTime?: string | null;
  templateId?: string | null;
  templateName?: string | null;
  colorTag?: string;
  override?: {
    type: ScheduleOverrideType;
    label: string;
    isPending?: boolean;
  } | null;
  blocksCount: number;
  preferences?: {
    id: string;
    type: AvailabilityPreferenceType;
    startTime?: string | null;
    endTime?: string | null;
    note?: string | null;
  }[];
}

export interface TeamScheduleRow {
  staff: SchedulingStaffRef;
  days: TeamScheduleDayCell[];
}

export interface TeamScheduleResponse {
  branchId: string;
  weekStartDate: string;
  weekEndDate: string;
  totalStaff: number;
  teamGrid: TeamScheduleRow[];
}

export interface AvailabilityPreferenceRecord {
  id: string;
  staffId: string;
  dayOfWeek?: number | null;
  startTime?: string | null;
  endTime?: string | null;
  preferenceType: AvailabilityPreferenceType;
  note?: string | null;
  staff?: SchedulingStaffRef | null;
}

export interface CreateAvailabilityPreferencePayload {
  staffId?: string;
  dayOfWeek?: number | null;
  startTime?: string | null;
  endTime?: string | null;
  preferenceType: AvailabilityPreferenceType;
  note?: string | null;
}

export interface UpdateAvailabilityPreferencePayload {
  dayOfWeek?: number | null;
  startTime?: string | null;
  endTime?: string | null;
  preferenceType?: AvailabilityPreferenceType;
  note?: string | null;
}

export interface ScheduleOverrideRecord {
  id: string;
  staffId: string;
  overrideDate: string;
  overrideType: ScheduleOverrideType;
  startTime?: string | null;
  endTime?: string | null;
  reason: string;
  approvalStatus: OverrideApprovalStatus;
  staff?: SchedulingStaffRef | null;
  reviewer?: {
    id: string;
    fullName?: string | null;
    displayName?: string | null;
  } | null;
}

export interface CreateScheduleOverridePayload {
  staffId: string;
  overrideDate: string;
  overrideType: ScheduleOverrideType;
  startTime?: string | null;
  endTime?: string | null;
  reason: string;
  approvalStatus?: 'not_required' | 'pending' | 'approved' | 'rejected';
}

export interface CreateShiftSwapPayload {
  staffAId: string;
  staffBId: string;
  dateA: string;
  dateB?: string;
  reason: string;
}

export interface ReviewOverridePayload {
  status: 'approved' | 'rejected';
  reviewNote?: string;
}

export interface BlockedTimeRecord {
  id: string;
  staffId: string;
  branchId: string;
  blockDate: string;
  startTime: string;
  endTime: string;
  reasonCategory: BlockedTimeReasonCategory;
  note?: string | null;
  isRecurring?: boolean;
  recurrenceEndDate?: string | null;
  staff?: SchedulingStaffRef | null;
  creator?: {
    id: string;
    fullName?: string | null;
    displayName?: string | null;
  } | null;
}

export interface CreateBlockedTimePayload {
  staffId: string;
  branchId: string;
  blockDate: string;
  startTime: string;
  endTime: string;
  reasonCategory?: BlockedTimeReasonCategory;
  note?: string | null;
  isRecurring?: boolean;
  recurrenceEndDate?: string | null;
}

export interface BulkCreateBlockedTimePayload {
  staffIds: string[];
  branchId: string;
  blockDate: string;
  startTime: string;
  endTime: string;
  reasonCategory?: BlockedTimeReasonCategory;
  note?: string | null;
  isRecurring?: boolean;
  recurrenceEndDate?: string | null;
}

export interface SchedulingOverviewResponse {
  date: string;
  organizationId: string;
  branchId?: string | null;
  kpis: {
    totalActiveStaff: number;
    scheduledToday: number;
    currentlyWorking: number;
    onDayOffToday: number;
    overridesTodayCount: number;
    blockedTimeTodayCount: number;
    upcomingChangesCount: number;
  };
  recentOverrides: {
    id: string;
    staffName: string;
    type: ScheduleOverrideType;
    reason?: string | null;
    startTime?: string | null;
    endTime?: string | null;
    date?: string;
    overrideDate?: string;
  }[];
  recentBlocks?: {
    id: string;
    staffName: string;
    category: BlockedTimeReasonCategory;
    startTime: string;
    endTime: string;
    note?: string | null;
    isRecurring?: boolean;
  }[];
  upcomingChanges?: {
    staffId: string;
    staffName: string;
    effectiveFrom: string;
  }[];
  branchCoverage: {
    branchId: string;
    branchName: string;
    branchCode?: string | null;
    totalStaff: number;
    scheduledToday: number;
    coveragePercent?: number;
  }[];
  availabilityTrend: {
    day: string;
    dayOfWeek?: number;
    working: number;
    onLeave: number;
  }[];
}
