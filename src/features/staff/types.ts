export type EmploymentStatus = 'active' | 'on_leave' | 'suspended' | 'terminated';

export type StaffGender = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'intern';

export type EmploymentChangeReason =
  | 'joining'
  | 'promotion'
  | 'transfer'
  | 'restructure'
  | 'correction';

export type EmergencyContactPriority = 'primary' | 'secondary' | 'assistant';

export type QualificationRecordType = 'formal_qualification' | 'skill_tag';

export type DocumentCategory =
  | 'id_proof'
  | 'employment_contract'
  | 'offer_letter'
  | 'background_check'
  | 'other';

export type DocumentStatus = 'active' | 'superseded' | 'expired';

export type MaritalStatus = 'single' | 'married' | 'other' | 'prefer_not_to_say';

export interface StaffBranchRef {
  id: string;
  name: string;
  code?: string | null;
  status?: string | null;
}

export interface StaffLinkedUser {
  id: string;
  displayName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  phone?: string | null;
  status?: string | null;
}

export interface StaffContactsRecord {
  id?: string;
  personalPhone?: string | null;
  personalEmail?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  countryCode?: string | null;
  bloodGroup?: string | null;
  maritalStatus?: MaritalStatus | string | null;
  hasNationalId?: boolean;
  nationalIdNumberMasked?: string | null;
}

export interface StaffEmergencyContactRecord {
  id: string;
  contactName: string;
  relationship?: string | null;
  phoneNumber: string;
  priority: EmergencyContactPriority;
}

export interface StaffEmploymentHistoryRecord {
  id: string;
  designation: string;
  department: string;
  employmentType: EmploymentType;
  joiningDate?: string | null;
  effectiveFrom: string;
  confirmationDate?: string | null;
  changeReason?: EmploymentChangeReason | string | null;
  recordedBy?: {
    id: string;
    displayName?: string | null;
    email?: string | null;
  } | null;
}

export interface StaffQualificationRecord {
  id: string;
  recordType: QualificationRecordType;
  title: string;
  issuingInstitution?: string | null;
  certificateNumber?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  documentUrl?: string | null;
  isExpired?: boolean;
  isExpiringSoon?: boolean;
  daysRemaining?: number | null;
}

export interface StaffDocumentRecord {
  id: string;
  category: DocumentCategory;
  fileName: string;
  fileUrl: string;
  fileSizeBytes?: number | null;
  status: DocumentStatus;
  createdAt: string;
  supersededBy?: { id: string } | null;
  supersedesDocument?: { id: string; fileName: string; fileUrl: string } | null;
}

export interface StaffBranchAssignmentRecord {
  id: string;
  branchId: string;
  assignmentType: 'home' | 'secondary';
  effectiveFrom: string;
  effectiveTo?: string | null;
  branch?: StaffBranchRef | null;
}

export interface StaffRecord {
  id: string;
  organizationId: string;
  employeeCode: string;
  fullName: string;
  dateOfBirth?: string | null;
  gender?: StaffGender | null;
  profilePhotoUrl?: string | null;
  employmentStatus: EmploymentStatus;
  homeBranchId: string;
  homeBranch?: StaffBranchRef | null;
  userId?: string | null;
  user?: StaffLinkedUser | null;
  currentDesignation?: string | null;
  currentDepartment?: string | null;
  currentEmployment?: {
    designation?: string | null;
    department?: string | null;
    employmentType?: EmploymentType | string | null;
    joiningDate?: string | null;
    confirmationDate?: string | null;
  } | null;
  contacts?: StaffContactsRecord | null;
  emergencyContacts?: StaffEmergencyContactRecord[];
  staffEmergencyContacts?: StaffEmergencyContactRecord[];
  employmentHistory?: StaffEmploymentHistoryRecord[];
  staffEmploymentHistory?: StaffEmploymentHistoryRecord[];
  qualifications?: StaffQualificationRecord[];
  staffQualifications?: StaffQualificationRecord[];
  documents?: StaffDocumentRecord[];
  staffDocuments?: StaffDocumentRecord[];
  branchAssignments?: StaffBranchAssignmentRecord[];
  staffBranchAssignments?: StaffBranchAssignmentRecord[];
  hasMissingEmergencyContact?: boolean;
  expiringQualificationsCount?: number;
  createdAt: string;
}

export interface StaffDirectoryFilters {
  organizationId?: string | null;
  branchId?: string;
  search?: string;
  employmentStatus?: string;
  designation?: string;
  department?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface StaffDirectoryResponse {
  items: StaffRecord[];
  total: number;
  totalPages: number;
  pagination?: {
    currentPage?: number;
    pageSize?: number;
    totalRecords?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
  };
}

export interface CreateStaffPayload {
  fullName: string;
  employeeCode?: string;
  homeBranchId: string;
  dateOfBirth?: string;
  gender?: StaffGender;
  profilePhotoUrl?: string;
  employmentStatus?: EmploymentStatus;
  userId?: string;
  designation?: string;
  department?: string;
  employmentType?: EmploymentType;
  joiningDate?: string;
  confirmationDate?: string;
  personalPhone?: string;
  personalEmail?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  countryCode?: string;
  bloodGroup?: string;
  maritalStatus?: MaritalStatus;
  nationalIdNumber?: string;
}

export interface UpdateMyProfilePayload {
  fullName?: string;
  gender?: StaffGender;
  profilePhotoUrl?: string;
  personalPhone?: string;
  personalEmail?: string;
  addressLine1?: string;
  city?: string;
  postalCode?: string;
}

export interface UpsertContactsPayload {
  personalPhone?: string;
  personalEmail?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  countryCode?: string;
  bloodGroup?: string;
  maritalStatus?: MaritalStatus | string;
  nationalIdNumber?: string;
}

export interface CreateEmergencyContactPayload {
  contactName: string;
  relationship: string;
  phoneNumber: string;
  priority: EmergencyContactPriority;
}

export interface CreateEmploymentChangePayload {
  designation: string;
  department: string;
  employmentType: EmploymentType;
  changeReason: EmploymentChangeReason;
  joiningDate: string;
  effectiveFrom: string;
  confirmationDate?: string;
}

export interface CreateQualificationPayload {
  recordType: QualificationRecordType;
  title: string;
  issuingInstitution?: string;
  certificateNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  documentUrl?: string;
}

export interface CreateDocumentPayload {
  category: DocumentCategory;
  fileName: string;
  fileUrl: string;
  fileSizeBytes?: number;
  supersedesDocumentId?: string;
}

export interface AddBranchAssignmentPayload {
  branchId: string;
  assignmentType: 'secondary';
  effectiveFrom: string;
  effectiveTo?: string;
}

export interface TransferHomeBranchPayload {
  newBranchId: string;
  effectiveFrom: string;
  reason?: string;
}
