export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'converted'
  | 'lost';

export type LeadSource =
  | 'website'
  | 'social_media'
  | 'phone'
  | 'walk_in'
  | 'referral'
  | 'other';

export type FollowUpType =
  | 'call'
  | 'email'
  | 'sms'
  | 'whatsapp'
  | 'in_person'
  | 'other';

export type FollowUpOutcome =
  | 'no_answer'
  | 'interested'
  | 'not_interested'
  | 'callback_requested'
  | 'converted'
  | 'other';

export type LostReasonCategory =
  | 'price'
  | 'timing'
  | 'chose_competitor'
  | 'unresponsive'
  | 'other';

export type DueBucket =
  | 'overdue'
  | 'due_today'
  | 'upcoming'
  | 'unscheduled';

export interface LeadBranchRef {
  id: string;
  name: string;
  code?: string | null;
}

export interface LeadServiceRef {
  id: string;
  name: string;
}

export interface LeadStaffRef {
  id: string;
  fullName: string;
  employeeCode?: string | null;
  profilePhotoUrl?: string | null;
  homeBranchName?: string | null;
  branchIds?: string[];
}

export interface LeadAssignmentRecord {
  id: string;
  staffId: string;
  isActive: boolean;
  isCrossBranch?: boolean;
  assignedAt: string;
  unassignedAt?: string | null;
  unassignedReason?: string | null;
  staff?: LeadStaffRef | null;
  assignedBy?: { id: string; displayName?: string | null } | null;
}

export interface LeadFollowUpRecord {
  id: string;
  followUpType: FollowUpType | string;
  outcome: FollowUpOutcome | string;
  notes?: string | null;
  performedAt: string;
  nextFollowUpAt?: string | null;
  performedBy?: { id: string; displayName?: string | null } | null;
}

export interface LeadStatusLogRecord {
  id: string;
  fromStatus?: LeadStatus | string | null;
  toStatus: LeadStatus | string;
  lostReasonCategory?: LostReasonCategory | string | null;
  lostReasonNotes?: string | null;
  changedAt: string;
  changedBy?: { id: string; displayName?: string | null } | null;
  convertedCustomer?: {
    id: string;
    fullName: string;
    customerCode: string;
  } | null;
}

export interface LeadCustomerMatchItem {
  id: string;
  fullName: string;
  customerCode: string;
  email?: string | null;
  phoneNumber?: string | null;
  phoneNormalized?: string | null;
  matchReason?: string;
}

export interface LeadCustomerMatchResult {
  exactMatches: LeadCustomerMatchItem[];
  fuzzyPhoneWarnings: LeadCustomerMatchItem[];
}

export interface LeadRecord {
  id: string;
  fullName: string;
  phoneCountryCode?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  leadSource: LeadSource | string;
  sourceDetail?: string | null;
  status: LeadStatus | string;
  branchId?: string | null;
  branch?: LeadBranchRef | null;
  interestedServiceId?: string | null;
  interestedService?: LeadServiceRef | null;
  needsContactInfo?: boolean;
  contactValidationNote?: string | null;
  needsReassignment?: boolean;
  nextFollowUpAt?: string | null;
  convertedCustomerId?: string | null;
  activeAssignment?: LeadAssignmentRecord | null;
  createdBy?: { id: string; displayName?: string | null } | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface LeadDetailRecord extends LeadRecord {
  leadFollowUps?: LeadFollowUpRecord[];
  leadAssignments?: LeadAssignmentRecord[];
  leadStatusLogs?: LeadStatusLogRecord[];
  permittedTransitions?: LeadStatus[];
  customerMatches?: LeadCustomerMatchResult;
  conversion?: {
    convertedAt?: string | null;
    convertedBy?: { id: string; displayName?: string | null } | null;
    customer?: {
      id: string;
      fullName: string;
      customerCode: string;
    } | null;
  } | null;
  lostReason?: {
    category: LostReasonCategory | string;
    notes?: string | null;
    lostAt?: string | null;
    lostBy?: { id: string; displayName?: string | null } | null;
  } | null;
}

export interface LeadPaginationMeta {
  currentPage: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedLeadsResponse<T> {
  items: T[];
  data?: T[];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  pagination: LeadPaginationMeta;
}

export interface LeadKanbanColumn {
  totalCount: number;
  items: LeadRecord[];
}

export interface LeadKanbanResponse {
  columns: Partial<Record<LeadStatus, LeadKanbanColumn>>;
  timezone?: string;
}

export interface LeadDashboardResponse {
  totalLeads: number;
  conversionRate: number;
  needsReassignmentCount: number;
  needsContactInfoCount: number;
  leadAutoAssignEnabled?: boolean;
  timezone?: string;
  byStatus: Partial<Record<LeadStatus, number>>;
  dueFollowUps: {
    totalDue: number;
    overdue: number;
    dueToday?: number;
  };
  sourceDistribution: {
    source: string;
    count: number;
    percentage: number;
  }[];
  lostReasonDistribution: {
    reason: string;
    count: number;
  }[];
  recentLeads: LeadRecord[];
}

export interface DueFollowUpItem {
  leadId: string;
  fullName: string;
  phoneCountryCode?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  status: LeadStatus | string;
  leadSource: LeadSource | string;
  branch?: LeadBranchRef | null;
  scheduledAt?: string | null;
  assignedStaff?: LeadStaffRef | null;
  latestFollowUp?: {
    outcome?: FollowUpOutcome | string | null;
  } | null;
}

export interface DueFollowUpsResponse {
  counts: {
    overdue: number;
    due_today: number;
    upcoming: number;
    unscheduled: number;
  };
  overdue: DueFollowUpItem[];
  due_today: DueFollowUpItem[];
  upcoming: DueFollowUpItem[];
  unscheduled: DueFollowUpItem[];
  timezone?: string;
  localDate?: string;
}

export interface LeadConversionPreviewResponse {
  alreadyConverted?: boolean;
  convertedCustomer?: LeadCustomerMatchItem | null;
  lead?: LeadRecord;
  customerMatches?: LeadCustomerMatchResult;
}

export interface LeadListQuery {
  page?: number;
  limit?: number;
  perColumnLimit?: number;
  search?: string;
  status?: string;
  leadSource?: string;
  branchId?: string;
  assignedStaffId?: string;
  interestedServiceId?: string;
  startDate?: string;
  endDate?: string;
  needsReassignment?: boolean | string;
  needsContactInfo?: boolean | string;
  unassignedOnly?: boolean | string;
  myLeads?: boolean | string;
  sortBy?: 'createdAt' | 'updatedAt' | 'fullName' | 'status' | 'leadSource';
  sortOrder?: 'asc' | 'desc';
}

export interface CreateLeadPayload {
  fullName: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
  email?: string;
  leadSource: LeadSource | string;
  sourceDetail?: string;
  branchId?: string;
  interestedServiceId?: string;
  assignedStaffId?: string;
  confirmCrossBranchAssignment?: boolean;
}

export interface UpdateLeadPayload {
  fullName?: string;
  phoneCountryCode?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  leadSource?: LeadSource | string;
  sourceDetail?: string | null;
  branchId?: string | null;
  interestedServiceId?: string | null;
}

export interface LeadConvertResponse {
  linkedExisting?: boolean;
  ingestedFollowUpsCount?: number;
  customer?: {
    id: string;
    fullName: string;
    customerCode: string;
    phoneCountryCode?: string | null;
    phoneNumber?: string | null;
    email?: string | null;
  };
}

export interface BulkAssignPreviewResponse {
  isCrossBranch?: boolean;
  mismatchedCount?: number;
  staffName?: string;
}

export type LeadWorkspaceTab = 'dashboard' | 'all' | 'my' | 'follow-ups';
export type LeadDetailTab =
  | 'overview'
  | 'followups'
  | 'assignments'
  | 'status-history';

export interface LeadPermissions {
  canView?: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canAssign: boolean;
  canBulkAssign: boolean;
  canFollowUp: boolean;
  canConvert: boolean;
  canMarkLost: boolean;
  canReopen: boolean;
  canManage: boolean;
}
