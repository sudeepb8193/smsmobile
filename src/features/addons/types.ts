export type AddonType = 'service_addon' | 'product_addon';
export type AddonStatus = 'active' | 'inactive';
export type AddonCommissionType = 'percentage' | 'fixed';

export interface CatalogProductSummary {
  id: string;
  name: string;
  sku?: string | null;
  status: string;
  priceAmount?: number;
}

export interface CatalogProductSearchResponse {
  available: boolean;
  reason?: string;
  items: CatalogProductSummary[];
}

export interface CatalogServiceItem {
  id: string;
  name: string;
  slug: string;
  status: string;
  basePriceAmount: number;
  baseDurationMinutes: number;
  categoryName?: string | null;
}

export interface AddonCommissionSummary {
  id?: string | null;
  addonId?: string;
  isCommissionEligible: boolean;
  commissionType: AddonCommissionType;
  commissionValue: number;
  effectiveFrom?: string;
  effectiveTo?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface AddonRecord {
  id: string;
  organizationId?: string;
  addonType: AddonType;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  priceAmount: number;
  durationMinutes?: number | null;
  linkedProductId?: string | null;
  linkedProduct?: CatalogProductSummary | null;
  hasDiscontinuedProductWarning?: boolean;
  onlineBookingEnabled: boolean;
  status: AddonStatus;
  isUniversalServiceMapping: boolean;
  serviceMappingsCount: number;
  hasBranchRestrictions: boolean;
  branchRestrictionsCount: number;
  commissionSummary?: AddonCommissionSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface AddonDetailRecord extends AddonRecord {
  organizationId: string;
  discontinuedProductWarning?: string | null;
  productCatalogAvailable?: boolean;
  createdBy?: {
    id: string;
    displayName: string;
  } | null;
  commissionConfigured: boolean;
  commissionDefaults?: AddonCommissionSummary | null;
}

export interface PaginatedAddonResponse<T> {
  items: T[];
  data?: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  };
  pagination?: {
    currentPage?: number;
    pageSize?: number;
    totalRecords?: number;
    totalPages?: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface AddonListQuery {
  page?: number;
  limit?: number;
  search?: string;
  addonType?: AddonType | '';
  status?: AddonStatus | '';
  branchId?: string;
  onlineBookingEnabled?: boolean;
  sortBy?: 'name' | 'priceAmount' | 'durationMinutes' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface CreateAddonPayload {
  addonType: AddonType;
  name: string;
  slug?: string;
  description?: string | null;
  imageUrl?: string | null;
  priceAmount: number;
  durationMinutes?: number | null;
  linkedProductId?: string | null;
  onlineBookingEnabled?: boolean;
  status?: AddonStatus;
}

export interface UpdateAddonPayload {
  name?: string;
  slug?: string;
  description?: string | null;
  imageUrl?: string | null;
  priceAmount?: number;
  durationMinutes?: number | null;
  linkedProductId?: string | null;
  onlineBookingEnabled?: boolean;
  status?: AddonStatus;
}

export interface AddonServiceMappingRecord {
  id: string;
  addonId: string;
  serviceId: string;
  isRecommended: boolean;
  createdAt: string;
  service: {
    id: string;
    name: string;
    slug: string;
    status: string;
    basePriceAmount: number;
    baseDurationMinutes: number;
    isDeleted?: boolean;
    categoryName?: string | null;
  };
}

export interface AddonServiceMappingsResponse {
  addonId: string;
  addonName: string;
  isUniversal: boolean;
  totalMappings: number;
  items: AddonServiceMappingRecord[];
}

export interface AddonServiceMappingInput {
  serviceId: string;
  isRecommended?: boolean;
}

export interface BranchProductStockInfo {
  branchId: string;
  productId: string;
  available: boolean;
  stockQuantity: number | null;
  isOutOfStock: boolean;
  reason?: string;
}

export interface AddonBranchAvailabilityItem {
  branchId: string;
  branchName: string;
  branchCode: string;
  branchStatus?: string;
  isAvailable: boolean;
  autoSyncWithStock: boolean;
  effectiveAvailable: boolean;
  outOfStockWarning?: boolean;
  hiddenDueToZeroStock?: boolean;
  hasExplicitRule?: boolean;
  stockStatus?: BranchProductStockInfo | null;
}

export interface AddonBranchAvailabilityResponse {
  addonId: string;
  addonName: string;
  addonType: AddonType;
  linkedProductId?: string | null;
  isStockSyncApplicable: boolean;
  inventoryIntegrationAvailable: boolean;
  availableEverywhere: boolean;
  branches: AddonBranchAvailabilityItem[];
}

export interface UpdateAddonBranchAvailabilityPayload {
  availableEverywhere?: boolean;
  branches?: {
    branchId: string;
    isAvailable: boolean;
    autoSyncWithStock?: boolean;
  }[];
}

export interface AddonStockStatusResponse {
  addonId: string;
  addonName: string;
  addonType: AddonType;
  linkedProductId?: string | null;
  isStockSyncApplicable: boolean;
  inventoryIntegrationAvailable: boolean;
  branches: AddonBranchAvailabilityItem[];
}

export interface AddonCommissionResponse {
  addonId: string;
  addonName: string;
  addonType: AddonType;
  priceAmount: number;
  timezone: string;
  isConfigured: boolean;
  config: {
    id: string | null;
    addonId: string;
    isCommissionEligible: boolean;
    commissionType: AddonCommissionType;
    commissionValue: number;
    effectiveFrom: string;
    effectiveTo: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
  };
}

export interface UpdateAddonCommissionPayload {
  isCommissionEligible: boolean;
  commissionType?: AddonCommissionType;
  commissionValue?: number;
  effectiveFrom: string;
  effectiveTo?: string | null;
}

export interface EvaluateAddonCommissionPayload {
  quantity?: number;
  unitPriceAmount?: number;
  transactionDate?: string;
}

export interface AddonCommissionEvalResponse {
  addonId: string;
  organizationId: string;
  isCommissionEligible: boolean;
  commissionType: AddonCommissionType | null;
  commissionValue: number;
  unitPriceAmount: number;
  quantity: number;
  eligibleAmount: number;
  calculatedCommissionAmount: number;
  calculatedCommissionPaise: string;
  reason?: string;
  appliedConfig?: {
    effectiveFrom: string;
    effectiveTo: string | null;
    transactionDate: string;
    timezone: string;
    isWithinEffectiveWindow: boolean;
  } | null;
}
