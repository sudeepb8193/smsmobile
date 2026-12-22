export type ServiceStatus = 'active' | 'inactive' | 'discontinued';
export type ServiceMediaType = 'thumbnail' | 'gallery';
export type CommissionType = 'percentage' | 'fixed';
export type ResourceRequirementLevel = 'required' | 'preferred';
export type ServiceSortBy =
  | 'name'
  | 'basePriceAmount'
  | 'baseDurationMinutes'
  | 'createdAt'
  | 'updatedAt';
export type SortOrder = 'asc' | 'desc';

export interface ServiceCategorySummary {
  id: string;
  name: string;
  slug: string;
  status?: string;
  serviceCategoryMedia?: {
    id?: string;
    mediaType?: string;
    mediaUrl: string;
  }[];
  media?: {
    id?: string;
    mediaType?: string;
    mediaUrl: string;
  }[];
}

export interface ServiceMediaItem {
  id: string;
  serviceId?: string;
  mediaType: ServiceMediaType;
  mediaUrl: string;
  altText?: string | null;
  displayOrder: number;
  createdAt?: string;
}

export interface BranchPricingOverride {
  id: string;
  serviceId: string;
  branchId: string;
  priceAmount: number | string;
  durationOverrideMinutes?: number | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  branch?: {
    id: string;
    name: string;
    code?: string | null;
    status?: string;
  };
  createdBy?: {
    id: string;
    displayName?: string | null;
  } | null;
}

export interface BranchAvailabilityRecord {
  id?: string;
  serviceId?: string;
  branchId: string;
  isAvailable: boolean;
  branch?: {
    id: string;
    name: string;
    code?: string | null;
    status?: string;
  };
}

export interface CommissionDefaultsRecord {
  id?: string;
  serviceId?: string;
  isCommissionEligible: boolean;
  commissionType: CommissionType;
  commissionValue: number | string;
  effectiveFrom: string;
  effectiveTo?: string | null;
}

export interface ServiceCountSummary {
  serviceBranchPricing?: number;
  serviceBranchAvailability?: number;
  staffServices?: number;
  serviceRequiredProducts?: number;
  serviceRequiredResources?: number;
}

export interface ResolvedBranchPrice {
  serviceId: string;
  branchId: string;
  priceAmount: number;
  durationMinutes: number;
  isOverride: boolean;
  overrideId?: string | null;
}

export interface ServiceRecord {
  id: string;
  organizationId?: string;
  categoryId: string;
  name: string;
  slug: string;
  description?: string | null;
  basePriceAmount: number | string;
  baseDurationMinutes: number;
  isTaxInclusive: boolean;
  taxRateOverridePercentage?: number | string | null;
  defaultDiscountPercentage?: number | string | null;
  onlineBookingEnabled: boolean;
  status: ServiceStatus;
  createdAt?: string;
  updatedAt?: string;
  category?: ServiceCategorySummary | null;
  serviceMedia?: ServiceMediaItem[];
  serviceBranchPricing?: BranchPricingOverride[];
  serviceBranchAvailability?: BranchAvailabilityRecord[];
  serviceCommissionDefaults?: CommissionDefaultsRecord | null;
  serviceRequiredProducts?: RequiredProductItem[];
  serviceRequiredResources?: RequiredResourceItem[];
  _count?: ServiceCountSummary;
  effectiveThumbnail?: string | null;
  hasBranchPricing?: boolean;
  hasBranchRestrictions?: boolean;
  effectiveBranchPrice?: number;
  effectiveBranchDuration?: number;
  isBranchOverrideApplied?: boolean;
  resolvedBranchPrice?: ResolvedBranchPrice | null;
}

export interface ServiceListQuery {
  search?: string;
  categoryId?: string;
  branchId?: string | null;
  status?: ServiceStatus | '';
  onlineBookingEnabled?: boolean | undefined;
  sortBy?: ServiceSortBy;
  sortOrder?: SortOrder;
  page?: number;
  limit?: number;
  organizationId?: string | null;
}

export interface ServicePaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface ServiceListResponse {
  items: ServiceRecord[];
  pagination: ServicePaginationMeta;
}

export interface ServiceSlugCheckResult {
  available: boolean;
  slug: string;
}

export interface CreateServicePayload {
  name: string;
  slug?: string;
  categoryId: string;
  description?: string | null;
  basePriceAmount: number;
  baseDurationMinutes: number;
  isTaxInclusive?: boolean;
  taxRateOverridePercentage?: number | null;
  defaultDiscountPercentage?: number;
  onlineBookingEnabled?: boolean;
  status?: ServiceStatus;
}

export type UpdateServicePayload = Partial<CreateServicePayload>;

export interface BranchPricingSummary {
  branchId: string;
  branchName: string;
  branchCode?: string | null;
  branchStatus: string;
  basePriceAmount: number;
  baseDurationMinutes: number;
  effectivePriceAmount: number;
  effectiveDurationMinutes: number;
  isOverridden: boolean;
  activeOverride: BranchPricingOverride | null;
  futureOverride: BranchPricingOverride | null;
  allOverrides: BranchPricingOverride[];
}

export interface BranchPricingResponse {
  service: {
    id: string;
    name: string;
    basePriceAmount: number | string;
    baseDurationMinutes: number;
  };
  branchPricingSummary: BranchPricingSummary[];
}

export interface CreateBranchPricingPayload {
  branchId: string;
  priceAmount: number;
  durationOverrideMinutes?: number | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
}

export interface UpdateBranchPricingPayload {
  priceAmount?: number;
  durationOverrideMinutes?: number | null;
  effectiveFrom?: string;
  effectiveTo?: string | null;
}

export interface BulkPriceAdjustmentPayload {
  serviceIds?: string[];
  branchIds?: string[];
  percentageChange: number;
  effectiveFrom: string;
  effectiveTo?: string | null;
  previewOnly?: boolean;
}

export interface BulkPriceAdjustmentItem {
  serviceId: string;
  serviceName: string;
  branchId: string;
  branchName: string;
  currentPrice: number;
  newPrice: number;
  difference: number;
  percentageChange: number;
  effectiveFrom: string;
}

export interface BulkPriceAdjustmentResponse {
  previewOnly?: boolean;
  success?: boolean;
  totalItems?: number;
  appliedCount?: number;
  percentageChange: number;
  effectiveFrom?: string;
  items: BulkPriceAdjustmentItem[];
}

export interface UploadServiceMediaJsonPayload {
  mediaType: ServiceMediaType;
  mediaUrl: string;
  altText?: string;
  displayOrder?: number;
}

export interface UpdateServiceMediaPayload {
  altText?: string;
  displayOrder?: number;
}

export interface BranchAvailabilityItem {
  branchId: string;
  name: string;
  code?: string | null;
  status: string;
  isAvailable: boolean;
  assignedStaffCount: number;
  assignedStaff?: {
    staffId: string;
    displayName: string;
  }[];
}

export interface BranchAvailabilityResponse {
  serviceId: string;
  serviceName: string;
  availableEverywhere: boolean;
  branches: BranchAvailabilityItem[];
}

export interface UpdateBranchAvailabilityPayload {
  availableEverywhere: boolean;
  availableBranchIds?: string[];
}

export interface StaffImpactWarning {
  staffName: string;
  branchName: string;
}

export interface UpdateBranchAvailabilityResponse {
  success: boolean;
  availableEverywhere: boolean;
  staffImpactWarnings?: StaffImpactWarning[];
  message: string;
}

export interface StaffCommissionOverrideItem {
  id: string;
  staffId: string;
  staffName: string;
  commissionType: CommissionType;
  commissionValue: number;
  isCommissionEligible: boolean;
}

export interface CommissionDefaultsResponse {
  serviceId: string;
  serviceName: string;
  defaults: CommissionDefaultsRecord;
  staffOverridesCount: number;
  staffOverrides: StaffCommissionOverrideItem[];
}

export interface UpdateCommissionDefaultsPayload {
  isCommissionEligible: boolean;
  commissionType: CommissionType;
  commissionValue: number;
  effectiveFrom: string;
  effectiveTo?: string | null;
}

export interface UpdateCommissionDefaultsResponse extends CommissionDefaultsRecord {
  staffOverrideWarning?: string | null;
}

export interface RequiredProductItem {
  id: string;
  serviceId: string;
  productId: string;
  quantityPerService: number;
  unit: string;
  isMandatory: boolean;
  unitCost: number;
  estimatedLineCost: number;
  createdAt?: string;
}

export interface RequiredProductsResponse {
  serviceId: string;
  serviceName: string;
  basePriceAmount: number;
  totalEstimatedProductCost: number;
  estimatedMargin: number;
  marginPercentage: number;
  items: RequiredProductItem[];
}

export interface AddRequiredProductPayload {
  productId: string;
  quantityPerService: number;
  unit: string;
  isMandatory: boolean;
}

export interface UpdateRequiredProductPayload {
  quantityPerService?: number;
  unit?: string;
  isMandatory?: boolean;
}

export interface ResourceTypeOption {
  id: string;
  name: string;
  category: string;
  status: string;
}

export interface RequiredResourceItem {
  id: string;
  serviceId: string;
  resourceTypeId: string;
  quantityRequired: number;
  requirementLevel: ResourceRequirementLevel;
  resourceType?: {
    id: string;
    name: string;
    category: string;
    status?: string;
  };
}

export interface BranchResourceCompatibilityWarning {
  branchId: string;
  branchName: string;
  missingResourceTypeId: string;
  missingResourceTypeName: string;
  requirementLevel: string;
  quantityRequired: number;
}

export interface RequiredResourcesResponse {
  serviceId: string;
  serviceName: string;
  items: RequiredResourceItem[];
  branchCompatibilityWarnings: BranchResourceCompatibilityWarning[];
}

export interface AddRequiredResourcePayload {
  resourceTypeId: string;
  quantityRequired: number;
  requirementLevel: ResourceRequirementLevel;
}

export interface UpdateRequiredResourcePayload {
  quantityRequired?: number;
  requirementLevel?: ResourceRequirementLevel;
}
