import type {
  BusinessTypeValue,
  OrganizationLifecycleStatus,
} from '@/features/onboarding';

export type OperatingModeValue = 'INDIVIDUAL_WEBSITE' | 'CENTRAL_MARKETPLACE';
export type SubscriptionStatusValue = 'active' | 'inactive' | 'suspended';

export interface OrganisationSubscriptionSummary {
  id?: string;
  planName: string;
  startDate?: string | null;
  endDate?: string | null;
  maxBranches: number;
  maxUsers: number;
  status: string;
}

export interface OrganisationUserRow {
  id: string;
  displayName: string;
  email: string;
  phoneNumber?: string | null;
  status: string;
  createdAt?: string;
  userRolesAssignedToMe?: {
    role?: { id: string; name: string; slug: string } | null;
  }[];
}

export interface OrganisationBranchRow {
  id: string;
  name: string;
  code: string;
  branchType?: string | null;
  status: string;
  createdAt?: string;
}

export interface SuperAdminOrganisationItem {
  id: string;
  name: string;
  code: string;
  slug: string;
  businessType: BusinessTypeValue;
  operatingMode?: OperatingModeValue | null;
  marketplaceListingStatus?: string | null;
  logoUrl?: string | null;
  logoSquareUrl?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  description?: string | null;
  status: OrganizationLifecycleStatus;
  onboardingStep?: number;
  createdAt: string;
  subscription?: OrganisationSubscriptionSummary | null;
  organizationContacts?: {
    id?: string;
    contactType: string;
    contactName?: string | null;
    email?: string | null;
    phoneNumber?: string | null;
    isDefaultPublic?: boolean;
  }[];
  organizationAddresses?: {
    id?: string;
    addressType?: string;
    addressLine1?: string | null;
    city?: string | null;
    state?: string | null;
    country?: string | null;
    postalCode?: string | null;
  }[];
  organizationSettings?: {
    currencyCode?: string | null;
    timezone?: string | null;
  } | null;
  organizationTaxProfiles?: {
    taxIdentifierType?: string;
    taxIdentifierNumber?: string;
  }[];
  users?: OrganisationUserRow[];
  branches?: OrganisationBranchRow[];
  _count?: {
    branches: number;
    users: number;
  };
  stats?: {
    totalBranches: number;
    totalUsers: number;
    totalStaff: number;
    totalCustomers: number;
    totalAppointments: number;
  };
}

export interface SuperAdminOrganisationListFilters {
  search: string;
  status: string;
  plan: string;
  operatingMode: string;
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface SuperAdminOrganisationListResponse {
  data: SuperAdminOrganisationItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface MarketplaceSettingResponse {
  key?: string;
  marketplaceEnabled: boolean;
  description?: string | null;
  updatedAt?: string;
  updatedBy?: { id: string; displayName: string; email: string } | null;
  message?: string;
}

export interface CreateOrganisationRequestPayload {
  name: string;
  code: string;
  businessType: BusinessTypeValue;
  operatingMode: OperatingModeValue;
  logoUrl?: string;
  description?: string;
  email: string;
  phone: string;
  website?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  gstNumber?: string;
  currency?: string;
  timeZone?: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone?: string;
  ownerPassword?: string;
  subscriptionPlan: string;
  subscriptionStartDate?: string;
  subscriptionEndDate?: string;
  maxBranches?: number;
  maxUsers?: number;
  status?: SubscriptionStatusValue;
}

export type UpdateOrganisationRequestPayload = Partial<
  Omit<CreateOrganisationRequestPayload, 'ownerName' | 'ownerEmail' | 'ownerPhone' | 'ownerPassword'>
>;
