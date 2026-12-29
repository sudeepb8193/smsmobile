export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'checked_in'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export type AppointmentServiceStatus =
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'skipped';

export type BookingSource =
  | 'online_portal'
  | 'walk_in'
  | 'phone'
  | 'staff_booked';

export type CancellationReason =
  | 'customer_request'
  | 'staff_unavailable'
  | 'no_show'
  | 'duplicate_booking'
  | 'other';

export interface NoShowRiskInfo {
  recentNoShowCount: number;
  windowDays: number;
  threshold: number;
  hasNoShowRisk: boolean;
}

export interface AppointmentCustomerRef {
  id: string;
  customerCode: string;
  fullName: string;
  phoneCountryCode?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  status?: string;
}

export interface AppointmentBranchRef {
  id: string;
  name: string;
  code?: string | null;
  branchType?: string;
  onlineBookingEnabled?: boolean;
  branchContact?: {
    phoneCountryCode?: string | null;
    phoneNumber?: string | null;
    email?: string | null;
  } | null;
  branchAddress?: {
    addressLine1?: string | null;
    city?: string | null;
    state?: string | null;
  } | null;
  branchSettings?: {
    onlineBookingEnabled?: boolean;
    minBookingLeadMinutes?: number;
    maxBookingAdvanceDays?: number;
    rescheduleCutoffMinutes?: number;
    cancellationCutoffMinutes?: number;
    cancellationPolicyText?: string | null;
  } | null;
}

export interface AppointmentStaffRef {
  id: string;
  fullName: string;
  primaryDesignation?: string | null;
}

export interface AppointmentServiceAddon {
  id: string;
  addonId: string;
  name: string;
  addonType: 'service_addon' | 'product_addon';
  quantity: number;
  priceSnapshot: number;
  durationMinutesSnapshot: number;
  lineTotalAmount: number;
}

export interface AppointmentResourceBooking {
  id: string;
  resourceId: string;
  resourceLabel: string;
  needsReassignment?: boolean;
  isReleased?: boolean;
}

export interface AppointmentServiceLine {
  id: string;
  serviceId: string;
  serviceName: string;
  staffId?: string | null;
  staff?: AppointmentStaffRef | null;
  sequenceOrder: number;
  status: AppointmentServiceStatus;
  startTimeLocal: string;
  endTimeLocal: string;
  durationMinutesSnapshot: number;
  priceSnapshot: number;
  lineTotalAmount: number;
  addons?: AppointmentServiceAddon[];
  resourceBookings?: AppointmentResourceBooking[];
}

export interface AppointmentStatusLog {
  id: string;
  fromStatus?: AppointmentStatus | null;
  toStatus: AppointmentStatus;
  note?: string | null;
  changedAt: string;
  changedBy?: {
    id: string;
    displayName: string;
  } | null;
}

export interface AppointmentRescheduleLog {
  id: string;
  previousDate: string;
  previousStartLocal: string;
  previousEndLocal: string;
  newDate: string;
  newStartLocal: string;
  newEndLocal: string;
  reason?: string | null;
  cutoffOverridden?: boolean;
  rescheduledAt: string;
  rescheduledBy?: {
    id: string;
    displayName: string;
  } | null;
}

export interface AppointmentCancellation {
  id: string;
  cancellationReason: CancellationReason;
  cancellationNotes?: string | null;
  isNoShow: boolean;
  cancellationFeeAmount?: number | null;
  feeWaived: boolean;
  feeOutstanding: boolean;
  feeWaiveReason?: string | null;
  feeWaivedBy?: {
    id: string;
    displayName: string;
  } | null;
  cancelledAt: string;
}

export interface AppointmentRecord {
  id: string;
  organizationId: string;
  branchId: string;
  customerId: string;
  appointmentCode: string;
  appointmentDate: string;
  startTimeLocal: string;
  endTimeLocal: string;
  totalDurationMinutes: number;
  totalAmount: number;
  status: AppointmentStatus;
  bookingSource: BookingSource;
  notes?: string | null;
  isEarlyCheckIn?: boolean;
  needsResourceReassignment?: boolean;
  earlyCheckInWarning?: string | null;
  createdAt: string;
  customer?: AppointmentCustomerRef | null;
  branch?: AppointmentBranchRef | null;
  services?: AppointmentServiceLine[];
  noShowRisk?: NoShowRiskInfo | null;
  statusLogs?: AppointmentStatusLog[];
  rescheduleLogs?: AppointmentRescheduleLog[];
  cancellation?: AppointmentCancellation | null;
}

export interface AppointmentSummary {
  total: number;
  today: number;
  upcoming: number;
  pending: number;
  confirmed: number;
  checked_in: number;
  in_progress: number;
  completed: number;
  cancelled: number;
  no_show: number;
  needsResourceReassignment: number;
}

export interface AppointmentPolicies {
  organizationId: string;
  currencyCode?: string;
  appointmentConfirmationMode: 'auto' | 'explicit_customer';
  noShowRiskWindowDays: number;
  noShowRiskThreshold: number;
  branchPolicy?: {
    branchId: string;
    onlineBookingEnabled: boolean;
    minBookingLeadMinutes: number;
    maxBookingAdvanceDays: number;
    rescheduleCutoffMinutes: number;
    cancellationCutoffMinutes: number;
    cancellationFeeAmount: number | null;
    noShowGracePeriodMinutes: number;
    noShowFeeAmount: number | null;
    cancellationPolicyText?: string | null;
  } | null;
}

export interface BookingCustomerOption {
  id: string;
  customerCode: string;
  fullName: string;
  phoneCountryCode?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  status: string;
  isBlocked: boolean;
  noShowRisk?: NoShowRiskInfo | null;
}

export interface BookingRequiredResourceRef {
  resourceTypeId: string;
  resourceTypeName: string;
  category?: string;
  quantityRequired: number;
  requirementLevel?: string;
}

export interface BookingServiceOption {
  id: string;
  name: string;
  slug?: string;
  description?: string | null;
  category?: { id: string; name: string } | null;
  basePriceAmount: number;
  baseDurationMinutes: number;
  effectivePriceAmount?: number;
  effectiveDurationMinutes?: number;
  onlineBookingEnabled?: boolean;
  requiredResources?: BookingRequiredResourceRef[];
}

export interface BookingStaffOption {
  id: string;
  fullName: string;
  primaryDesignation?: string;
  effectiveDurationMinutes?: number;
  effectiveServiceDurationMinutes?: number;
  durationOverrideMinutes?: number | null;
}

export interface BookingAddonOption {
  id: string;
  name: string;
  addonType: 'service_addon' | 'product_addon';
  priceAmount: number;
  durationMinutes?: number;
  isRecommended?: boolean;
}

export interface BookingResourcesResult {
  requiresResource: boolean;
  resources: {
    id: string;
    label: string;
    resourceType?: { id: string; name: string } | null;
  }[];
}

export interface SlotLineItemPreview {
  sequenceOrder: number;
  serviceId: string;
  serviceName: string;
  staffId?: string | null;
  staffName?: string | null;
  startTime: string;
  endTime: string;
  resources?: { resourceId: string; resourceLabel: string }[];
}

export interface AvailableSlotOption {
  startTime: string;
  endTime: string;
  totalDurationMinutes: number;
  lineItems: SlotLineItemPreview[];
}

export interface AvailabilitySlotsResult {
  timezone: string;
  currencyCode?: string;
  estimatedTotalAmount?: number;
  onlineBookingPaused?: boolean;
  message?: string;
  slots: AvailableSlotOption[];
}

export interface AppointmentPermissions {
  canCreate?: boolean;
  canUpdate?: boolean;
  canCheckIn?: boolean;
  canReschedule?: boolean;
  canCancel?: boolean;
  canNoShow?: boolean;
  canWaiveFee?: boolean;
  canManage?: boolean;
}

export interface AppointmentQueryFilters {
  search?: string;
  branchId?: string;
  staffId?: string;
  serviceId?: string;
  bookingSource?: string;
  status?: string;
  date?: string;
  view?: 'today' | 'upcoming' | 'all';
  needsResourceReassignment?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedAppointmentsResponse {
  items: AppointmentRecord[];
  data?: AppointmentRecord[];
  pagination?: {
    currentPage: number;
    pageSize: number;
    totalRecords: number;
    totalPages: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
  };
}
