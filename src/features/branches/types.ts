import type { PaginatedLikeResponse } from '@/lib/query/pagination';

export type BranchStatusValue =
  | 'draft'
  | 'active'
  | 'temporarily_closed'
  | 'permanently_closed';

export type BranchTypeValue = 'flagship' | 'standard' | 'kiosk';

export interface BranchAddressInfo {
  id?: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  landmark?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  countryCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  mapsUrl?: string | null;
}

export interface BranchContactInfo {
  id?: string;
  phoneCountryCode?: string | null;
  phoneNumber?: string | null;
  whatsappNumber?: string | null;
  email?: string | null;
}

export interface BranchBusinessHourItem {
  id?: string;
  dayOfWeek: number;
  isOpen: boolean;
  openTime?: string | null;
  closeTime?: string | null;
}

export interface BranchSettingsInfo {
  onlineBookingEnabled?: boolean;
  maxConcurrentAppointments?: number;
  minBookingLeadMinutes?: number;
  maxBookingAdvanceDays?: number;
  walkinQueueEnabled?: boolean;
  giftCardsEnabled?: boolean;
  membershipSalesEnabled?: boolean;
  onlinePaymentsEnabled?: boolean;
  cancellationPolicyText?: string | null;
  noShowFeeAmount?: number | string | null;
  taxRateOverridePercentage?: number | string | null;
}

export interface BranchManagerAssignmentItem {
  id?: string;
  assignmentType?: string | null;
  user?: {
    id: string;
    displayName: string;
    email?: string | null;
  } | null;
  staff?: {
    id: string;
    fullName: string;
    employeeCode?: string | null;
    profilePhotoUrl?: string | null;
  } | null;
}

export interface BranchItem {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  branchType: BranchTypeValue;
  status: BranchStatusValue;
  coverImageUrl?: string | null;
  launchedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  organization?: {
    id: string;
    name: string;
    slug?: string | null;
  } | null;
  branchAddress?: BranchAddressInfo | null;
  branchContact?: BranchContactInfo | null;
  branchSettings?: BranchSettingsInfo | null;
  businessHours?: BranchBusinessHourItem[];
  branchManagerAssignments?: BranchManagerAssignmentItem[];
  createdBy?: {
    id: string;
    displayName: string;
    email: string;
  } | null;
  _count?: {
    staff?: number;
    customers?: number;
    resources?: number;
  };
}

export interface BranchListFilters {
  organizationId?: string | null;
  search?: string;
  status?: BranchStatusValue | 'all';
  branchType?: BranchTypeValue | 'all';
  page?: number;
  limit?: number;
  sortBy?: 'name' | 'code' | 'status' | 'branchType' | 'launchedAt' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
  includeDeleted?: boolean;
}

export type BranchListResponse = PaginatedLikeResponse<BranchItem>;

export interface CheckBranchCodeResponse {
  available: boolean;
  code: string;
  suggestedCode: string | null;
}

export interface BranchBlockersResponse {
  branchId: string;
  branchName: string;
  branchCode: string;
  status: BranchStatusValue;
  canDelete: boolean;
  totalDependencies: number;
  blockers: {
    homeStaffCount: number;
    assignedStaffCount: number;
    customerCount: number;
    resourceCount: number;
    packageCount: number;
  };
  recommendedAction: 'permanently_closed' | 'delete';
}

export interface CopyBranchSettingsPayload {
  sourceBranchId: string;
  previewOnly?: boolean;
  copyHours?: boolean;
  copySettings?: boolean;
}

export interface CopyBranchSettingsPreviewResponse {
  preview?: boolean;
  message?: string;
  sourceBranch?: { id: string; name: string; code: string };
  targetBranch?: { id: string; name: string; code: string };
  settingsToCopy?: {
    hasSettings: boolean;
    businessHoursDaysCount: number;
    settingsSummary?: {
      onlineBookingEnabled?: boolean;
      maxConcurrentAppointments?: number;
      minBookingLeadMinutes?: number;
      maxBookingAdvanceDays?: number;
      walkinQueueEnabled?: boolean;
      onlinePaymentsEnabled?: boolean;
    } | null;
  };
}

export interface CreateBranchPayload {
  name: string;
  code: string;
  branchType?: BranchTypeValue;
  coverImageUrl?: string | null;
  status?: BranchStatusValue;
  launchedAt?: string | null;
  organizationId?: string;
  copySettingsFromBranchId?: string;
  address?: {
    addressLine1: string;
    addressLine2?: string;
    landmark?: string;
    city: string;
    state: string;
    postalCode: string;
    countryCode?: string;
    mapsUrl?: string | null;
  };
  contact?: {
    phoneCountryCode?: string;
    phoneNumber?: string;
    whatsappNumber?: string;
    email?: string;
  };
  businessHours?: {
    dayOfWeek: number;
    isOpen: boolean;
    openTime?: string;
    closeTime?: string;
  }[];
}

export type UpdateBranchPayload = Partial<CreateBranchPayload>;
