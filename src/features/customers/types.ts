export type CustomerStatus =
  | 'active'
  | 'inactive'
  | 'blocked'
  | 'do_not_contact';

export type RegistrationSource =
  | 'walk_in'
  | 'front_desk'
  | 'online_portal'
  | 'mobile_app'
  | 'import'
  | 'referral'
  | 'lead_conversion';

export type AddressType = 'home' | 'work' | 'other';
export type NoteVisibility = 'all_staff' | 'managers_only';
export type CommunicationChannel = 'sms' | 'email' | 'whatsapp' | 'push' | 'none';
export type GenderType = 'female' | 'male' | 'other' | 'prefer_not_to_say' | '';

export interface CustomerBranchRef {
  id: string;
  name: string;
  code?: string | null;
}

export interface CustomerPreferencesRecord {
  id?: string;
  preferredBranchId?: string | null;
  preferredBranch?: CustomerBranchRef | null;
  preferredStaffId?: string | null;
  preferredStaff?: { id: string; fullName: string; employeeCode?: string | null } | null;
  preferredCommunicationChannel?: CommunicationChannel | null;
  languagePreference?: string | null;
  marketingOptIn?: boolean;
  marketingOptInAt?: string | null;
  marketingOptInSource?: string | null;
  marketingOptOutAt?: string | null;
  allergyNotes?: string | null;
  patchTestOnFile?: boolean;
  updatedAt?: string | null;
}

export interface CustomerAddressRecord {
  id: string;
  customerId?: string;
  addressType: AddressType;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state?: string | null;
  postalCode?: string | null;
  countryCode: string;
  isPrimary: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomerTagItem {
  id?: string;
  tagName?: string;
  tagColor?: string | null;
  usageCount?: number;
  name?: string;
  colorHex?: string | null;
}

export interface CustomerDirectTag {
  id: string;
  tagName: string;
  tagColor?: string | null;
  addedAt?: string;
}

export interface CustomerTagAssignment {
  id: string;
  tagId?: string;
  tag: CustomerTagItem;
}

export interface CustomerNoteRecord {
  id: string;
  noteText: string;
  visibility: NoteVisibility;
  createdAt: string;
  createdBy?: {
    id: string;
    displayName?: string | null;
  } | null;
  createdByUser?: {
    id: string;
    displayName?: string | null;
    email?: string | null;
  } | null;
}

export interface CustomerLeadOrigin {
  id?: string;
  leadId?: string;
  leadCode?: string | null;
  leadName?: string | null;
  leadSource?: string | null;
  sourceDetail?: string | null;
  leadCreatedAt?: string | null;
  convertedAt?: string | null;
  convertedBy?: { id: string; displayName?: string | null } | null;
  branch?: CustomerBranchRef | null;
  interestedService?: { id: string; name: string } | null;
  status?: string | null;
  source?: string | null;
}

export interface CustomerRecord {
  id: string;
  customerCode: string;
  fullName: string;
  email?: string | null;
  phoneCountryCode?: string | null;
  phoneNumber?: string | null;
  phoneNormalized?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  status: CustomerStatus;
  statusReason?: string | null;
  profilePhotoUrl?: string | null;
  registrationSource?: RegistrationSource | string | null;
  registeredBranchId?: string | null;
  registeredBranch?: CustomerBranchRef | null;
  emailVerifiedAt?: string | null;
  phoneVerifiedAt?: string | null;
  marketingOptIn?: boolean;
  hasAllergies?: boolean;
  userId?: string | null;
  user?: { id: string; email?: string | null; displayName?: string | null } | null;
  customerPreferences?: CustomerPreferencesRecord | null;
  customerAddresses?: CustomerAddressRecord[];
  customerTags?: CustomerDirectTag[];
  customerTagAssignments?: CustomerTagAssignment[];
  customerNotes?: CustomerNoteRecord[];
  leadOrigin?: CustomerLeadOrigin | null;
  hasAllergyAlert?: boolean;
  permissions?: {
    canEditProfile?: boolean;
    canManageStatusBlocked?: boolean;
    canToggleActiveInactive?: boolean;
    canViewAllergyNotes?: boolean;
    canViewNotes?: boolean;
    canViewManagersOnlyNotes?: boolean;
    canCreateManagersOnlyNotes?: boolean;
    canMerge?: boolean;
    canDelete?: boolean;
  };
  _count?: {
    customerPackagePurchases?: number;
    customerNotes?: number;
    customerAddresses?: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomerListSummary {
  total?: number;
  active?: number;
  optedIn?: number;
}

export interface PaginationMeta {
  currentPage: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedCustomerResponse<T> {
  items: T[];
  data?: T[];
  summary?: CustomerListSummary;
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  pagination: PaginationMeta;
}

export interface CustomerListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  registrationSource?: string;
  registeredBranchId?: string;
  marketingOptIn?: string | boolean;
  branchId?: string;
}

export interface DuplicateCheckResult {
  exactMatches: CustomerRecord[];
  fuzzyPhoneWarnings: CustomerRecord[];
}

export interface QuickAddCustomerPayload {
  fullName: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
  email?: string;
  registeredBranchId?: string;
  marketingOptIn?: boolean;
  confirmFuzzyDuplicate?: boolean;
}

export interface CreateCustomerPayload {
  organizationId?: string;
  fullName: string;
  email?: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  profilePhotoUrl?: string;
  registrationSource?: string;
  registeredBranchId?: string;
  marketingOptIn?: boolean;
  preferredCommunicationChannel?: CommunicationChannel;
  languagePreference?: string;
  preferredBranchId?: string;
  preferredStaffId?: string;
  allergyNotes?: string;
  patchTestOnFile?: boolean;
  tags?: string[];
  address?: {
    addressType?: AddressType;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state?: string;
    postalCode?: string;
    countryCode: string;
  };
  confirmFuzzyDuplicate?: boolean;
}

export interface UpdateCustomerPayload {
  fullName?: string;
  phoneCountryCode?: string;
  phoneNumber?: string | null;
  email?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  registeredBranchId?: string | null;
  profilePhotoUrl?: string | null;
}

export interface AddressAutocompleteSuggestion {
  placeId?: string;
  place_id?: string;
  description?: string;
  formattedAddress?: string;
}

export interface PickedAddressFields {
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
}

export interface CustomerMergePreview {
  canMerge: boolean;
  blockingReasons: { code: string; message: string }[];
  surviving: CustomerRecord;
  merged: CustomerRecord;
}

export interface ExecuteCustomerMergePayload {
  survivingCustomerId: string;
  mergedCustomerId: string;
  reason: string;
  idempotencyKey: string;
  fieldChoices: {
    fullName: 'surviving' | 'merged';
    email: 'surviving' | 'merged';
    phone: 'surviving' | 'merged';
    dateOfBirth?: 'surviving' | 'merged';
    gender?: 'surviving' | 'merged';
    registeredBranchId: 'surviving' | 'merged';
    allergyStrategy: 'combine' | 'keep_surviving' | 'take_merged';
    marketingConsentChoice: 'keep_surviving' | 'take_merged';
  };
}

export interface CustomerLtvMetrics {
  totalSpendAmount: number | string;
  grossSpendAmount: number | string;
  totalRefundedAmount: number | string;
  averageTicketAmount: number | string;
  settledFinancialTxCount?: number;
  activePaidTxCount?: number;
  totalVisits?: number;
  lastVisitDate?: string | null;
  isVerified: boolean;
  pendingQuarantineCount?: number;
  lastRecalculatedAt?: string | null;
  currencyCode?: string;
  currencyDecimalPlaces?: number;
}

export interface CustomerTimelineEvent {
  id: string;
  eventType: string;
  eventSummary: string;
  eventAmount?: number | string | null;
  currencyCode?: string | null;
  currencyDecimalPlaces?: number | null;
  occurredAt: string;
  isVoided?: boolean;
  voidReason?: string | null;
  sensitivityTier?: 'all_staff' | 'managers_only' | string;
  canExpand?: boolean;
  branch?: CustomerBranchRef | null;
  actor?: { displayName?: string | null } | null;
}

export interface CustomerTimelineResponse {
  items: CustomerTimelineEvent[];
  nextCursor?: string | null;
  hasMore?: boolean;
  summaryCounts?: Record<string, number>;
}

export interface CustomerTimelineDetailResponse {
  event?: CustomerTimelineEvent;
  sourceRecord?: Record<string, unknown> | null;
  sourceDetail?: Record<string, unknown> | null;
}

export interface CustomerFavoriteItem {
  id: string;
  favoriteType: 'service' | 'staff';
  source?: 'manual' | 'auto_suggested' | string;
  bookingFrequencyCount?: number;
  isDiscontinued?: boolean;
  isUnavailable?: boolean;
  service?: {
    id: string;
    name: string;
    baseDurationMinutes?: number;
  } | null;
  staff?: {
    id: string;
    fullName: string;
    employeeCode?: string | null;
  } | null;
}

export interface CustomerFavoritesResponse {
  services: CustomerFavoriteItem[];
  staff: CustomerFavoriteItem[];
  suggestions: CustomerFavoriteItem[];
}

export type SegmentType = 'dynamic_rule' | 'manual';
export type SegmentStatus = 'active' | 'inactive';

export interface SegmentCondition {
  field: string;
  operator: string;
  value: string | number | boolean;
}

export interface SegmentRuleCriteria {
  version?: number;
  logic: 'AND' | 'OR';
  conditions: SegmentCondition[];
}

export interface CrmSegmentRecord {
  id: string;
  name: string;
  description?: string | null;
  segmentType: SegmentType;
  status: SegmentStatus;
  isSystemSegment?: boolean;
  needsReview?: boolean;
  reviewReason?: string | null;
  computedSize: number;
  marketableSize: number;
  lastRecalculatedAt?: string | null;
  ruleCriteria?: SegmentRuleCriteria | null;
}

export interface SegmentMemberRecord {
  id?: string;
  addedAt: string;
  customer: CustomerRecord & {
    phone?: string | null;
  };
}

export interface QuarantinedRefundRecord {
  id: string;
  detectedIssue: string;
  reviewStatus?: string;
  purchase?: {
    packageNameSnapshot?: string;
    pricePaidAmount?: number | string;
    customer?: {
      id?: string;
      fullName?: string;
    };
  } | null;
}

export interface PortalProfileResponse {
  profile: CustomerRecord;
  branches: CustomerBranchRef[];
}

export interface PortalCrmSummary {
  activePackagesCount?: number;
  favoritesCount?: number;
  totalSpendAmount?: number | string;
  currencyCode?: string;
  currencyDecimalPlaces?: number;
}
