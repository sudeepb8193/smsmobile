export interface BranchSummary {
  id: string;
  organizationId?: string;
  name: string;
  code?: string;
  branchType?: string;
  status?: 'active' | 'draft' | 'inactive' | string;
  timezone?: string;
  currency?: string;
  coverImageUrl?: string | null;
}

export interface PublicOrganizationOption {
  id: string;
  name: string;
  slug: string;
  businessType?: string | null;
}

export type StorageFolder =
  | 'organizations'
  | 'organization-tax'
  | 'branches'
  | 'staff'
  | 'customers'
  | 'services'
  | 'service-packages'
  | 'addons'
  | 'products'
  | 'portfolio'
  | 'documents'
  | 'general';

export interface UploadedFileResponse {
  key: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  fileUrl: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export type AccentColorKey =
  | 'purple'
  | 'violet'
  | 'burgundy'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'orange'
  | 'rose'
  | 'cyan'
  | 'coral';

export type ThemeAccentSelection = AccentColorKey | 'custom';

export type ThemeFontFamilyKey =
  | 'Inter'
  | 'Roboto'
  | 'Outfit'
  | 'Plus Jakarta Sans'
  | 'SF Pro';

export type ThemeBorderRadiusOption = 4 | 8 | 12 | 16;

export type ThemeDensity = 'relaxed' | 'standard' | 'tight';
