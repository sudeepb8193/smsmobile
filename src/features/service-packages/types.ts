export type PackageStatus = 'active' | 'inactive';
export type PackageValidityType = 'days_from_purchase' | 'fixed_date';
export type PackageUsageLimitType =
  | 'fixed_count'
  | 'unlimited_within_validity';
export type PurchaseStatus = 'active' | 'fully_used' | 'expired' | 'cancelled';

export interface PackageMetrics {
  catalogValueAmount: number;
  packagePriceAmount: number;
  savingsAmount: number;
  savingsPercentage: number;
  isCatalogLowerThanPackagePrice: boolean;
  estimatedTotalDurationMinutes: number;
  totalSessionsIncluded: number | null;
}

export interface PackageListItemEntry {
  id: string;
  serviceId: string;
  serviceName: string;
  quantityIncluded: number | null;
  basePriceAmount: number;
  baseDurationMinutes: number;
}

export interface PackageDetailItemEntry {
  id: string;
  serviceId: string;
  quantityIncluded: number | null;
  service?: {
    id: string;
    name: string;
    slug?: string;
    basePriceAmount: number;
    baseDurationMinutes: number;
    categoryName?: string | null;
    status?: string;
  };
}

export interface PackageBranchAvailabilityItem {
  branchId: string;
  branchName: string;
  branchCode?: string | null;
  branchStatus?: string;
  isAvailable: boolean;
}

export interface PackageMismatchWarning {
  branchId: string;
  branchName: string;
  missingServices: {
    serviceId: string;
    serviceName: string;
    reason: string;
  }[];
}

export interface ServicePackageRecord {
  id: string;
  organizationId?: string;
  name: string;
  slug: string;
  description?: string | null;
  packagePriceAmount: number;
  validityType: PackageValidityType;
  validityDays?: number | null;
  fixedExpiryDate?: string | null;
  usageLimitType: PackageUsageLimitType;
  availableEverywhere: boolean;
  enabledBranchCount?: number | null;
  imageUrl?: string | null;
  status: PackageStatus;
  activeCustomerPurchasesCount?: number;
  itemCount?: number;
  items?: PackageListItemEntry[] | PackageDetailItemEntry[];
  metrics?: PackageMetrics;
  warning?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServicePackageDetailRecord
  extends Omit<ServicePackageRecord, 'items'> {
  items: PackageDetailItemEntry[];
  branchAvailability: PackageBranchAvailabilityItem[];
  mismatchWarnings?: PackageMismatchWarning[];
  purchaseSummary?: {
    active: number;
    fully_used?: number;
    expired?: number;
    cancelled?: number;
    total?: number;
  };
}

export interface PaginatedPackageResponse<T> {
  items: T[];
  data?: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  pagination?: {
    currentPage?: number;
    pageSize?: number;
    totalRecords?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
  };
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ServicePackageListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: PackageStatus | '';
  usageLimitType?: PackageUsageLimitType | '';
  branchId?: string;
}

export interface CreatePackageItemPayload {
  serviceId: string;
  quantityIncluded: number | null;
}

export interface CreateServicePackagePayload {
  name: string;
  slug?: string;
  description?: string | null;
  packagePriceAmount: number;
  validityType: PackageValidityType;
  validityDays?: number;
  fixedExpiryDate?: string;
  usageLimitType: PackageUsageLimitType;
  availableEverywhere: boolean;
  branchIds?: string[];
  imageUrl?: string | null;
  status?: PackageStatus;
  items: CreatePackageItemPayload[];
}

export interface UpdateServicePackagePayload {
  name?: string;
  slug?: string;
  description?: string | null;
  packagePriceAmount?: number;
  validityType?: PackageValidityType;
  validityDays?: number;
  fixedExpiryDate?: string;
  usageLimitType?: PackageUsageLimitType;
  convertExistingQuantitiesToOne?: boolean;
  imageUrl?: string | null;
  status?: PackageStatus;
}

export interface PurchaseRemainingItem {
  id?: string;
  purchaseItemId?: string;
  serviceId: string;
  serviceName: string;
  servicePriceSnapshot?: number;
  quantityIncluded: number | null;
  quantityUsed: number;
  quantityRemaining: number | null;
}

export interface PackagePurchaseRecord {
  id: string;
  packageId?: string;
  packageName: string;
  customerId?: string;
  branchId?: string;
  purchaseDate: string;
  expiryDate: string;
  pricePaidAmount: number;
  catalogPriceSnapshot?: number;
  usageLimitType?: PackageUsageLimitType;
  status: PurchaseStatus;
  daysRemaining?: number;
  isExpiringSoon?: boolean;
  customer?: {
    id: string;
    fullName: string;
    customerCode?: string | null;
    phoneNumber?: string | null;
    email?: string | null;
  };
  branch?: {
    id: string;
    name: string;
    code?: string | null;
  };
  items?: PurchaseRemainingItem[];
  remainingItems?: PurchaseRemainingItem[];
  idempotentReplay?: boolean;
}

export interface PackageUsageLogRecord {
  id: string;
  serviceId: string;
  serviceName: string;
  quantityUsed: number;
  usedAt: string;
  staffId?: string | null;
  staffName?: string | null;
  isReversed?: boolean;
  reversalReason?: string | null;
  branch?: {
    id: string;
    name: string;
  };
}

export interface PackagePurchaseDetailRecord extends PackagePurchaseRecord {
  settlement?: {
    paidAmount?: number;
    consumedValueAmount: number;
    maxRefundableAmount?: number;
  };
  usageLogs: PackageUsageLogRecord[];
}

export interface CancellationPreviewResponse {
  paidAmount: number;
  consumedValueAmount: number;
  maxRefundableAmount: number;
}

export interface SellPackagePayload {
  customerId: string;
  branchId: string;
  pricePaidAmount: number;
  purchaseDate?: string;
  idempotencyKey: string;
}

export interface RedeemPackagePayload {
  serviceId: string;
  branchId: string;
  staffId?: string;
  quantityUsed: number;
  idempotencyKey: string;
}

export interface CancelPurchasePayload {
  reason: string;
  idempotencyKey: string;
  refundAmount?: number;
}

export interface PackageLookupCustomer {
  id: string;
  customerCode?: string | null;
  fullName: string;
  phoneCountryCode?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  status?: string;
}

export interface PackageLookupStaff {
  id: string;
  employeeCode: string;
  displayName: string;
}

export interface PackageLookupService {
  id: string;
  name: string;
  basePriceAmount: number | string;
  baseDurationMinutes: number;
  category?: {
    id?: string;
    name?: string;
  } | null;
}

export interface PackageLookupBranch {
  id: string;
  name: string;
  code?: string | null;
  status?: string;
}

export interface CustomerPortalPackagesResponse
  extends PaginatedPackageResponse<PackagePurchaseRecord> {
  linked: boolean;
  customer?: {
    id: string;
    fullName: string;
    email?: string | null;
    phoneNumber?: string | null;
  } | null;
}

export interface CustomerLinkInitiateResponse {
  challengeId: string;
  maskedDestination: string;
  devOtp?: string;
}
