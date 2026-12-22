export type CategoryStatus = 'active' | 'inactive';

export type CategoryMediaType = 'thumbnail' | 'banner' | 'custom_icon';

export interface CategoryMediaItem {
  id: string;
  mediaType: CategoryMediaType;
  mediaUrl: string;
  altText: string | null;
  displayOrder: number;
}

export interface CategoryBranchSettings {
  isVisible: boolean;
  branchDisplayOrder: number | null;
  isInherited: boolean;
}

export interface CategoryAttachedService {
  id: string;
  name: string;
  slug: string;
  basePriceAmount: number;
  baseDurationMinutes: number;
  status: string;
}

export interface ServiceCategoryRecord {
  id: string;
  organizationId: string;
  parentCategoryId: string | null;
  name: string;
  slug: string;
  description: string | null;
  iconKey: string | null;
  displayOrder: number;
  status: CategoryStatus;
  createdAt: string;
  updatedAt: string;
  servicesCount: number;
  branchSettings: CategoryBranchSettings;
  media: CategoryMediaItem[];
  children: ServiceCategoryRecord[];
  services?: CategoryAttachedService[];
}

export interface CategoryTreeQuery {
  organizationId?: string | null;
  branchId?: string | null;
  includeInactive?: boolean;
  status?: 'all' | 'active' | 'inactive';
  search?: string;
  page?: number;
  limit?: number;
}

export interface CategoryTreeMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CategoryTreeResponse {
  items: ServiceCategoryRecord[];
  meta: CategoryTreeMeta;
}

export interface CheckSlugResult {
  isAvailable: boolean;
  slug: string;
  suggestedSlug: string;
}

export interface CreateCategoryPayload {
  name: string;
  slug?: string;
  description?: string;
  iconKey?: string;
  parentCategoryId?: string | null;
  status?: CategoryStatus;
}

export interface UpdateCategoryPayload {
  name?: string;
  slug?: string;
  description?: string | null;
  iconKey?: string | null;
  parentCategoryId?: string | null;
  status?: CategoryStatus;
}

export interface UpdateCategoryStatusResult {
  category: ServiceCategoryRecord;
  affectedServicesCount: number;
  message: string;
}

export interface ReorderCategoryItem {
  id: string;
  displayOrder: number;
}

export interface BranchSettingsWarning {
  code: string;
  message: string;
  affectedStaffCount: number;
  affectedServicesCount: number;
  affectedStaff: { id: string; name: string }[];
}

export interface UpdateBranchSettingsPayload {
  isVisible?: boolean;
  branchDisplayOrder?: number | null;
}

export interface UpdateBranchSettingsResult {
  settings: {
    id: string | null;
    categoryId: string;
    branchId: string;
    isVisible: boolean;
    branchDisplayOrder: number | null;
    isInherited: boolean;
  };
  warning: BranchSettingsWarning | null;
  message: string;
}

export interface UploadCategoryMediaJsonPayload {
  mediaType: CategoryMediaType;
  mediaUrl: string;
  altText?: string;
  displayOrder?: number;
}

export interface UpdateCategoryMediaPayload {
  altText?: string;
  displayOrder?: number;
}
