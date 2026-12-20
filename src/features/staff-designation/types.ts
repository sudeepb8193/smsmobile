export type DesignationType =
  | 'stylist'
  | 'beautician'
  | 'makeup_artist'
  | 'hairdresser'
  | 'therapist'
  | 'nail_technician'
  | 'other';

export type ProficiencyLevel = 'beginner' | 'intermediate' | 'expert' | 'master';

export type SkillVerificationStatus = 'self_declared' | 'manager_verified';

export type CommissionType = 'percentage' | 'fixed';

export type WorkspaceTabKey =
  | 'designations'
  | 'skills'
  | 'services'
  | 'branches'
  | 'commission';

export interface StaffBranchSummary {
  id: string;
  name: string;
  code?: string | null;
  status?: string | null;
}

export interface StaffMasterProfile {
  id: string;
  organizationId: string;
  employeeCode: string;
  fullName: string;
  profilePhotoUrl?: string | null;
  employmentStatus: string;
  homeBranchId?: string | null;
  userId?: string | null;
  homeBranch?: StaffBranchSummary | null;
  currentEmployment?: {
    designation?: string | null;
    department?: string | null;
  } | null;
  staffBranchAssignments?: {
    branchId: string;
    branch?: StaffBranchSummary | null;
  }[];
}

export interface StaffListFilters {
  search?: string;
  branchId?: string;
  employmentStatus?: string;
  organizationId?: string | null;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface StaffListResponse {
  items: StaffMasterProfile[];
  total: number;
  totalPages: number;
  pagination?: {
    currentPage?: number;
    pageSize?: number;
    totalRecords?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
    page?: number;
    limit?: number;
    total?: number;
  };
}

export interface StaffDesignationItem {
  id: string;
  staffId: string;
  designationType: DesignationType;
  customLabel?: string | null;
  isPrimary: boolean;
  yearsOfExperience?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface StaffDesignationsResponse {
  staffId?: string;
  fullName?: string;
  employeeCode?: string;
  primaryDesignation: StaffDesignationItem | null;
  designations: StaffDesignationItem[];
}

export interface CreateOrUpdateDesignationPayload {
  designationType: DesignationType;
  customLabel?: string | null;
  yearsOfExperience?: number | null;
  isPrimary?: boolean;
}

export interface SkillVerifierUser {
  id: string;
  displayName?: string | null;
  email?: string | null;
}

export interface StaffSkillItem {
  id: string;
  staffId: string;
  skillName: string;
  proficiencyLevel: ProficiencyLevel;
  verificationStatus: SkillVerificationStatus;
  verifiedById?: string | null;
  verifiedBy?: SkillVerifierUser | null;
  verifiedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface StaffSkillsResponse {
  staffId?: string;
  fullName?: string;
  totalSkills: number;
  verifiedCount: number;
  skills: StaffSkillItem[];
}

export interface CreateSkillPayload {
  skillName: string;
  proficiencyLevel: ProficiencyLevel;
  verificationStatus?: SkillVerificationStatus;
  verificationNote?: string;
}

export interface UpdateSkillPayload {
  skillName?: string;
  proficiencyLevel?: ProficiencyLevel;
}

export interface StaffAssignedServiceItem {
  id: string;
  serviceId: string;
  serviceName: string;
  categoryName?: string | null;
  categoryId?: string | null;
  catalogDurationMinutes: number;
  durationOverrideMinutes?: number | null;
  effectiveDurationMinutes: number;
  basePriceAmount: number | string;
  isActive: boolean;
  serviceStatus?: string | null;
  assignedAt?: string | null;
  branchOverridesCount: number;
}

export interface StaffAssignedServicesResponse {
  staffId?: string;
  fullName?: string;
  totalAssigned: number;
  activeCount: number;
  assignments: StaffAssignedServiceItem[];
}

export interface AvailableCatalogServiceItem {
  id: string;
  name: string;
  categoryId?: string | null;
  categoryName?: string | null;
  baseDurationMinutes: number;
  basePriceAmount: number | string;
  isAssigned: boolean;
  isActive: boolean;
  isSuggested: boolean;
  suggestionReason?: string | null;
}

export interface AvailableCatalogServicesResponse {
  items: AvailableCatalogServiceItem[];
  total: number;
  totalPages: number;
  pagination?: {
    currentPage?: number;
    totalRecords?: number;
    totalPages?: number;
    hasNextPage?: boolean;
  };
}

export interface BulkAssignServicesPayload {
  serviceIds: string[];
  defaultDurationOverrideMinutes?: number;
}

export interface UpdateServiceAssignmentPayload {
  durationOverrideMinutes?: number | null;
  isActive?: boolean;
}

export interface AssignedBranchOption {
  id: string;
  name: string;
  code?: string | null;
  isHomeBranch?: boolean;
}

export interface BranchAvailabilitySlot {
  branchId: string;
  branchName: string;
  branchCode?: string | null;
  isHomeBranch: boolean;
  isAvailable: boolean;
  isOverride: boolean;
  overrideId?: string | null;
  reason?: string | null;
}

export interface BranchAvailabilityMatrixRow {
  staffServiceId: string;
  serviceId: string;
  serviceName: string;
  exceptionsCount: number;
  branchAvailability: BranchAvailabilitySlot[];
}

export interface StaffBranchAvailabilityResponse {
  staffId?: string;
  fullName?: string;
  assignedBranchesCount?: number;
  assignedBranches: AssignedBranchOption[];
  matrix: BranchAvailabilityMatrixRow[];
}

export interface SetBranchOverridePayload {
  branchId: string;
  isAvailable: boolean;
  reason?: string | null;
}

export interface CommissionOverrideItem {
  id: string;
  staffId: string;
  serviceId?: string | null;
  commissionType: CommissionType;
  commissionValue: number | string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isCommissionEligible?: boolean;
  service?: {
    id: string;
    name: string;
    categoryId?: string | null;
  } | null;
}

export interface ResolvedCommissionServiceItem {
  serviceId: string;
  serviceName: string;
  categoryName?: string | null;
  isEligible: boolean;
  effectiveType: CommissionType;
  effectiveValue: number;
  source: 'service_override' | 'staff_override' | 'org_default' | 'not_eligible';
  sourceLabel: string;
  isFuture?: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  overrideId?: string | null;
}

export interface StaffCommissionConfigResponse {
  staffId?: string;
  fullName?: string;
  isCommissionEligible: boolean;
  overrides: CommissionOverrideItem[];
  resolvedServices: ResolvedCommissionServiceItem[];
}

export interface CreateOrUpdateCommissionOverridePayload {
  serviceId?: string | null;
  commissionType: CommissionType;
  commissionValue: number;
  effectiveFrom: string;
  effectiveTo?: string | null;
}
