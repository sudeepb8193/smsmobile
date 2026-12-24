export type ResourceCategory =
  | 'room'
  | 'chair'
  | 'bed'
  | 'makeup_station'
  | 'equipment'
  | 'other';

export type ResourceTypeStatus = 'active' | 'inactive';
export type ResourceStatus = 'active' | 'under_maintenance' | 'retired';
export type BlockReasonCategory =
  | 'maintenance'
  | 'private_booking'
  | 'cleaning'
  | 'other';
export type MaintenanceType = 'scheduled' | 'breakdown' | 'inspection';
export type MaintenanceStatus = 'open' | 'in_progress' | 'completed';

export interface ResourceBranchRef {
  id: string;
  name: string;
  code?: string | null;
  status?: string;
}

export interface ResourceTypeRecord {
  id: string;
  organizationId: string;
  name: string;
  category: ResourceCategory;
  description?: string | null;
  iconKey?: string | null;
  status: ResourceTypeStatus;
  physicalResourceCount?: number;
  serviceMappingCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ResourceTypeDetailRecord extends ResourceTypeRecord {
  physicalResources?: {
    id: string;
    label: string;
    capacity: number;
    status: ResourceStatus;
    branch?: ResourceBranchRef | null;
  }[];
  serviceMappings?: {
    id: string;
    quantityRequired: number;
    requirementLevel: string;
    service?: {
      id: string;
      name: string;
      status?: string;
    } | null;
  }[];
}

export interface ResourceRecord {
  id: string;
  organizationId: string;
  branchId: string;
  resourceTypeId: string;
  label: string;
  capacity: number;
  status: ResourceStatus;
  notes?: string | null;
  branch?: ResourceBranchRef | null;
  resourceType?: {
    id: string;
    name: string;
    category: ResourceCategory;
    iconKey?: string | null;
    status?: ResourceTypeStatus;
    description?: string | null;
  } | null;
  activeMaintenanceCount?: number;
  blockCount?: number;
  maintenanceCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ResourceBlockRecord {
  id: string;
  resourceId: string;
  branchId: string;
  blockDate: string;
  startTime: string;
  endTime: string;
  reasonCategory: BlockReasonCategory;
  note?: string | null;
  isRecurring: boolean;
  recurrenceEndDate?: string | null;
  isOngoing?: boolean;
  ongoingWarning?: string | null;
  resource?: {
    id: string;
    label: string;
    resourceType?: {
      id: string;
      name: string;
      category?: ResourceCategory;
    } | null;
    branch?: ResourceBranchRef | null;
  } | null;
  branch?: ResourceBranchRef | null;
}

export interface ResourceMaintenanceLogRecord {
  id: string;
  resourceId: string;
  maintenanceType: MaintenanceType;
  reportedIssue?: string | null;
  startDate: string;
  endDate?: string | null;
  costAmount?: number | null;
  vendorName?: string | null;
  status: MaintenanceStatus;
  resource?: {
    id: string;
    label: string;
    status?: ResourceStatus;
    branch?: ResourceBranchRef | null;
    resourceType?: {
      id: string;
      name: string;
    } | null;
  } | null;
}

export interface ResourceDetailRecord extends ResourceRecord {
  maintenanceLogs?: ResourceMaintenanceLogRecord[];
  blockedTimes?: ResourceBlockRecord[];
  totalMaintenanceCost?: number;
  createdBy?: {
    id: string;
    displayName: string;
    email?: string;
  } | null;
}

export interface ResourceOverviewResponse {
  kpis: {
    totalResourceTypes: number;
    activeResourceTypes: number;
    totalResources: number;
    activeResources: number;
    underMaintenanceResources: number;
    retiredResources: number;
    blockedTodayCount: number;
    openMaintenanceCount: number;
    totalMaintenanceSpend: number;
  };
  distributionByType: {
    resourceTypeId: string;
    name: string;
    category: ResourceCategory;
    iconKey?: string | null;
    count: number;
  }[];
  upcomingBlocks: ResourceBlockRecord[];
  recentMaintenance: ResourceMaintenanceLogRecord[];
}

export interface BranchAvailabilityResource {
  id: string;
  label: string;
  status: ResourceStatus;
  capacity: number;
  resourceType?: {
    id: string;
    name: string;
    category: ResourceCategory;
    iconKey?: string | null;
  } | null;
  blockedWindows?: {
    id: string;
    start: string;
    end: string;
    reasonCategory: BlockReasonCategory;
    note?: string | null;
    isRecurring?: boolean;
    isOngoing?: boolean;
  }[];
}

export interface BranchResourcesAvailabilityResponse {
  branchId: string;
  date: string;
  isOpen: boolean;
  holidayName?: string | null;
  operatingHours?: {
    start: string;
    end: string;
  } | null;
  resources: BranchAvailabilityResource[];
}

export interface PaginatedResourceResponse<T> {
  items: T[];
  data?: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary?: {
    active: number;
    under_maintenance: number;
    retired: number;
    total: number;
  };
  totalCost?: number;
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

export interface ResourceTypeFormPayload {
  name: string;
  category: ResourceCategory;
  description?: string;
  iconKey?: string;
  status: ResourceTypeStatus;
}

export interface CreateResourcePayload {
  resourceTypeId: string;
  branchId: string;
  label: string;
  capacity: number;
  notes?: string;
}

export interface UpdateResourcePayload {
  resourceTypeId?: string;
  label?: string;
  capacity?: number;
  notes?: string | null;
}

export interface BulkCreateResourcesPayload {
  resourceTypeId: string;
  branchId: string;
  startingLabel: string;
  quantity: number;
  startNumber: number;
  capacity: number;
  notes?: string;
}

export interface ResourceStatusResponse {
  resource?: ResourceRecord;
  message?: string;
}

export interface ResourceBlockMutationPayload {
  resourceId?: string;
  resourceIds?: string[];
  branchId?: string;
  blockDate: string;
  startTime: string;
  endTime: string;
  reasonCategory: BlockReasonCategory;
  note?: string | null;
  isRecurring: boolean;
  recurrenceEndDate?: string | null;
}

export interface MaintenanceMutationPayload {
  resourceId?: string;
  maintenanceType: MaintenanceType;
  reportedIssue?: string | null;
  startDate: string;
  endDate?: string | null;
  costAmount?: number | null;
  vendorName?: string | null;
  status: MaintenanceStatus;
  setResourceUnderMaintenance?: boolean;
}

export interface MaintenanceMutationResponse {
  maintenanceLog?: ResourceMaintenanceLogRecord;
  resourceStatusUpdatedTo?: ResourceStatus;
  requiresReactivationConfirmation?: boolean;
}
