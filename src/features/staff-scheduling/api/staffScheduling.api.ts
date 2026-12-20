import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AvailabilityPreferenceRecord,
  BlockedTimeRecord,
  BulkCreateBlockedTimePayload,
  CopyWeeklySchedulePayload,
  CreateAvailabilityPreferencePayload,
  CreateBlockedTimePayload,
  CreateScheduleOverridePayload,
  CreateShiftSwapPayload,
  CreateShiftTemplatePayload,
  ReviewOverridePayload,
  SaveWeeklySchedulePayload,
  ScheduleOverrideRecord,
  SchedulingOverviewResponse,
  ShiftTemplateRecord,
  TeamScheduleResponse,
  UpdateAvailabilityPreferencePayload,
  UpdateShiftTemplatePayload,
  WeeklyScheduleVersion,
} from '../types';

function orgParams(
  organizationId?: string | null,
  extra?: Record<string, string | number | undefined | null>,
): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (organizationId) {
    params.organizationId = organizationId;
  }
  if (extra) {
    Object.entries(extra).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params[key] = value;
      }
    });
  }
  return params;
}

function unwrapArray<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as T[];
    if (Array.isArray(obj.items)) return obj.items as T[];
  }
  return [];
}

function unwrapData<T>(raw: unknown): T {
  if (
    raw &&
    typeof raw === 'object' &&
    'data' in raw &&
    !('teamGrid' in (raw as Record<string, unknown>)) &&
    !('kpis' in (raw as Record<string, unknown>)) &&
    !('id' in (raw as Record<string, unknown>))
  ) {
    return (raw as { data: T }).data;
  }
  return raw as T;
}

export const staffSchedulingApi = {
  // TASK 7.1: SHIFT TEMPLATES
  async fetchShiftTemplates(
    params: { branchId?: string; status?: string } = {},
    organizationId?: string | null,
  ): Promise<ShiftTemplateRecord[]> {
    const raw = await apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.TEMPLATES,
      { params: orgParams(organizationId, params) },
    );
    return unwrapArray<ShiftTemplateRecord>(raw);
  },

  async fetchShiftTemplateById(
    templateId: string,
    organizationId?: string | null,
  ): Promise<ShiftTemplateRecord> {
    const raw = await apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.TEMPLATE_BY_ID(templateId),
      { params: orgParams(organizationId) },
    );
    return unwrapData<ShiftTemplateRecord>(raw);
  },

  async createShiftTemplate(
    payload: CreateShiftTemplatePayload,
    organizationId?: string | null,
  ): Promise<ShiftTemplateRecord> {
    const raw = await apiClient.post<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.TEMPLATES,
      payload,
      { params: orgParams(organizationId) },
    );
    return unwrapData<ShiftTemplateRecord>(raw);
  },

  async updateShiftTemplate(
    templateId: string,
    payload: UpdateShiftTemplatePayload,
    organizationId?: string | null,
  ): Promise<ShiftTemplateRecord> {
    const raw = await apiClient.patch<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.TEMPLATE_BY_ID(templateId),
      payload,
      { params: orgParams(organizationId) },
    );
    return unwrapData<ShiftTemplateRecord>(raw);
  },

  async retireShiftTemplate(
    templateId: string,
    organizationId?: string | null,
  ): Promise<ShiftTemplateRecord> {
    const raw = await apiClient.patch<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.RETIRE_TEMPLATE(templateId),
      undefined,
      { params: orgParams(organizationId) },
    );
    return unwrapData<ShiftTemplateRecord>(raw);
  },

  async reactivateShiftTemplate(
    templateId: string,
    organizationId?: string | null,
  ): Promise<ShiftTemplateRecord> {
    const raw = await apiClient.patch<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.REACTIVATE_TEMPLATE(templateId),
      undefined,
      { params: orgParams(organizationId) },
    );
    return unwrapData<ShiftTemplateRecord>(raw);
  },

  async deleteShiftTemplate(
    templateId: string,
    organizationId?: string | null,
  ): Promise<void> {
    await apiClient.delete(
      API_ENDPOINTS.STAFF_SCHEDULING.TEMPLATE_BY_ID(templateId),
      { params: orgParams(organizationId) },
    );
  },

  // TASK 7.2: WEEKLY SCHEDULES & DAYS OFF
  async fetchStaffWeeklySchedule(
    staffId: string,
    date?: string,
    organizationId?: string | null,
  ): Promise<WeeklyScheduleVersion[]> {
    const raw = await apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.WEEKLY_STAFF(staffId),
      { params: orgParams(organizationId, { date }) },
    );
    const arr = unwrapArray<WeeklyScheduleVersion>(raw);
    if (arr.length > 0) return arr;
    const single = unwrapData<WeeklyScheduleVersion | null>(raw);
    return single && Array.isArray(single.days) ? [single] : [];
  },

  async fetchBranchTeamSchedule(
    branchId: string,
    weekStartDate: string,
    organizationId?: string | null,
  ): Promise<TeamScheduleResponse> {
    const raw = await apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.WEEKLY_TEAM,
      { params: orgParams(organizationId, { branchId, weekStartDate }) },
    );
    return unwrapData<TeamScheduleResponse>(raw);
  },

  async saveWeeklySchedule(
    payload: SaveWeeklySchedulePayload,
    organizationId?: string | null,
  ): Promise<WeeklyScheduleVersion> {
    const raw = await apiClient.post<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.WEEKLY_SAVE,
      payload,
      { params: orgParams(organizationId) },
    );
    return unwrapData<WeeklyScheduleVersion>(raw);
  },

  async copyWeeklySchedule(
    payload: CopyWeeklySchedulePayload,
    organizationId?: string | null,
  ): Promise<{ message: string; count: number }> {
    const raw = await apiClient.post<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.WEEKLY_COPY,
      payload,
      { params: orgParams(organizationId) },
    );
    return unwrapData<{ message: string; count: number }>(raw);
  },

  // TASK 7.3: AVAILABILITY PREFERENCES
  async fetchAvailabilityPreferences(
    params: { staffId?: string; branchId?: string } = {},
    organizationId?: string | null,
  ): Promise<AvailabilityPreferenceRecord[]> {
    const raw = await apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.PREFERENCES,
      { params: orgParams(organizationId, params) },
    );
    return unwrapArray<AvailabilityPreferenceRecord>(raw);
  },

  async createAvailabilityPreference(
    payload: CreateAvailabilityPreferencePayload,
    organizationId?: string | null,
  ): Promise<AvailabilityPreferenceRecord> {
    const raw = await apiClient.post<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.PREFERENCES,
      payload,
      { params: orgParams(organizationId) },
    );
    return unwrapData<AvailabilityPreferenceRecord>(raw);
  },

  async updateAvailabilityPreference(
    preferenceId: string,
    payload: UpdateAvailabilityPreferencePayload,
    organizationId?: string | null,
  ): Promise<AvailabilityPreferenceRecord> {
    const raw = await apiClient.patch<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.PREFERENCE_BY_ID(preferenceId),
      payload,
      { params: orgParams(organizationId) },
    );
    return unwrapData<AvailabilityPreferenceRecord>(raw);
  },

  async deleteAvailabilityPreference(
    preferenceId: string,
    organizationId?: string | null,
  ): Promise<void> {
    await apiClient.delete(
      API_ENDPOINTS.STAFF_SCHEDULING.PREFERENCE_BY_ID(preferenceId),
      { params: orgParams(organizationId) },
    );
  },

  async checkSchedulingConflict(
    params: {
      staffId: string;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
    },
    organizationId?: string | null,
  ): Promise<{ hasConflict: boolean; conflicts?: unknown[] }> {
    const raw = await apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.CHECK_CONFLICT,
      { params: orgParams(organizationId, params) },
    );
    return unwrapData<{ hasConflict: boolean; conflicts?: unknown[] }>(raw);
  },

  // TASK 7.4: SCHEDULE OVERRIDES & SHIFT SWAPS
  async fetchScheduleOverrides(
    params: { branchId?: string; staffId?: string; status?: string } = {},
    organizationId?: string | null,
  ): Promise<ScheduleOverrideRecord[]> {
    const raw = await apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.OVERRIDES,
      { params: orgParams(organizationId, params) },
    );
    return unwrapArray<ScheduleOverrideRecord>(raw);
  },

  async createScheduleOverride(
    payload: CreateScheduleOverridePayload,
    organizationId?: string | null,
  ): Promise<ScheduleOverrideRecord> {
    const raw = await apiClient.post<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.OVERRIDES,
      payload,
      { params: orgParams(organizationId) },
    );
    return unwrapData<ScheduleOverrideRecord>(raw);
  },

  async createShiftSwap(
    payload: CreateShiftSwapPayload,
    organizationId?: string | null,
  ): Promise<unknown> {
    const raw = await apiClient.post<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.OVERRIDE_SWAP,
      payload,
      { params: orgParams(organizationId) },
    );
    return unwrapData<unknown>(raw);
  },

  async reviewScheduleOverride(
    overrideId: string,
    payload: ReviewOverridePayload,
    organizationId?: string | null,
  ): Promise<ScheduleOverrideRecord> {
    const raw = await apiClient.patch<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.OVERRIDE_REVIEW(overrideId),
      payload,
      { params: orgParams(organizationId) },
    );
    return unwrapData<ScheduleOverrideRecord>(raw);
  },

  async cancelScheduleOverride(
    overrideId: string,
    organizationId?: string | null,
  ): Promise<void> {
    await apiClient.delete(
      API_ENDPOINTS.STAFF_SCHEDULING.OVERRIDE_BY_ID(overrideId),
      { params: orgParams(organizationId) },
    );
  },

  // TASK 7.5: BLOCKED TIME
  async fetchBlockedTimes(
    params: { branchId?: string; staffId?: string } = {},
    organizationId?: string | null,
  ): Promise<BlockedTimeRecord[]> {
    const raw = await apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.BLOCKED_TIME,
      { params: orgParams(organizationId, params) },
    );
    return unwrapArray<BlockedTimeRecord>(raw);
  },

  async createBlockedTime(
    payload: CreateBlockedTimePayload,
    organizationId?: string | null,
  ): Promise<BlockedTimeRecord> {
    const raw = await apiClient.post<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.BLOCKED_TIME,
      payload,
      { params: orgParams(organizationId) },
    );
    return unwrapData<BlockedTimeRecord>(raw);
  },

  async bulkCreateBlockedTime(
    payload: BulkCreateBlockedTimePayload,
    organizationId?: string | null,
  ): Promise<BlockedTimeRecord[]> {
    const raw = await apiClient.post<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.BLOCKED_TIME_BULK,
      payload,
      { params: orgParams(organizationId) },
    );
    return unwrapArray<BlockedTimeRecord>(raw);
  },

  async cancelBlockedTime(
    blockId: string,
    organizationId?: string | null,
  ): Promise<void> {
    await apiClient.delete(
      API_ENDPOINTS.STAFF_SCHEDULING.BLOCKED_TIME_BY_ID(blockId),
      { params: orgParams(organizationId) },
    );
  },

  // OVERVIEW & AVAILABILITY ENGINE
  async fetchSchedulingOverview(
    params: { branchId?: string; date?: string } = {},
    organizationId?: string | null,
  ): Promise<SchedulingOverviewResponse> {
    const raw = await apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.OVERVIEW,
      { params: orgParams(organizationId, params) },
    );
    return unwrapData<SchedulingOverviewResponse>(raw);
  },

  async fetchStaffAvailability(
    staffId: string,
    params: { date?: string; branchId?: string } = {},
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.STAFF_AVAILABILITY(staffId),
      { params: orgParams(organizationId, params) },
    );
  },

  async fetchBranchAvailability(
    branchId: string,
    params: { date?: string } = {},
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_SCHEDULING.BRANCH_AVAILABILITY(branchId),
      { params: orgParams(organizationId, params) },
    );
  },
};
