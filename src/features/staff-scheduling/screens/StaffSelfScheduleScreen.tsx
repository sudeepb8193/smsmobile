import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, useBranch, usePermission, useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { queryKeys } from '@/lib/query/queryKeys';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import {
  SMSAvatar,
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
} from '@/components/ui';
import { staffApi } from '@/features/staff';
import { staffSchedulingApi } from '../api/staffScheduling.api';
import { PreferenceModal } from '../components/modals/PreferenceModal';
import { ShiftSwapModal } from '../components/modals/ShiftSwapModal';
import { BlockedTimeModal } from '../components/modals/BlockedTimeModal';
import type {
  AvailabilityPreferenceRecord,
  BlockedTimeRecord,
  CreateAvailabilityPreferencePayload,
  CreateBlockedTimePayload,
  CreateShiftSwapPayload,
  SchedulingStaffRef,
} from '../types';
import { DAY_OPTIONS, getInitialMonday, parseYmd, shiftYmd } from '../utils';

export function StaffSelfScheduleScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { selectedOrganization } = useBranch();
  const { showToast } = useToast();

  const effectiveOrgId =
    user?.organizationId ?? selectedOrganization?.id ?? null;

  const [currentWeekMonday, setCurrentWeekMonday] =
    useState<string>(getInitialMonday);
  const [preferenceModalOpen, setPreferenceModalOpen] = useState(false);
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [blockedModalOpen, setBlockedModalOpen] = useState(false);
  const [deletePrefTarget, setDeletePrefTarget] =
    useState<AvailabilityPreferenceRecord | null>(null);
  const [cancelBlockTarget, setCancelBlockTarget] =
    useState<BlockedTimeRecord | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const profileQuery = useQuery({
    queryKey: queryKeys.staff.me(effectiveOrgId),
    queryFn: () => staffApi.fetchMyProfile(effectiveOrgId),
    enabled: Boolean(effectiveOrgId),
    staleTime: 60_000,
  });

  const profile = profileQuery.data ?? null;
  const { can } = usePermission(profile?.homeBranchId ?? null);

  const canCreate = can('staff_schedule.create');
  const canSwap = can('staff_schedule.manage');
  const canDelete = can('staff_schedule.delete');

  const peersQuery = useQuery({
    queryKey: queryKeys.staff.list(effectiveOrgId, {
      branchId: profile?.homeBranchId,
      scope: 'swap-peers',
      limit: 25,
    }),
    queryFn: () =>
      staffApi.fetchStaffList({
        organizationId: effectiveOrgId,
        branchId: profile?.homeBranchId,
        employmentStatus: 'active',
        limit: 25,
      }),
    enabled: Boolean(effectiveOrgId && profile?.homeBranchId),
    staleTime: 5 * 60_000,
  });

  const scheduleDetailsQuery = useQuery({
    queryKey: queryKeys.staffScheduling.staffSchedule(
      profile?.id ?? 'self',
      effectiveOrgId,
      currentWeekMonday,
    ),
    queryFn: async () => {
      if (!profile?.id) {
        return {
          schedule: null,
          preferences: [],
          overrides: [],
          blockedTimes: [],
        };
      }
      const [schedVersions, prefs, ovrs, blocks] = await Promise.all([
        staffSchedulingApi
          .fetchStaffWeeklySchedule(
            profile.id,
            currentWeekMonday,
            effectiveOrgId,
          )
          .catch(() => []),
        staffSchedulingApi
          .fetchAvailabilityPreferences(
            { staffId: profile.id },
            effectiveOrgId,
          )
          .catch(() => []),
        staffSchedulingApi
          .fetchScheduleOverrides({ staffId: profile.id }, effectiveOrgId)
          .catch(() => []),
        staffSchedulingApi
          .fetchBlockedTimes({ staffId: profile.id }, effectiveOrgId)
          .catch(() => []),
      ]);
      return {
        schedule: schedVersions[0] ?? null,
        preferences: prefs,
        overrides: ovrs,
        blockedTimes: blocks,
      };
    },
    enabled: Boolean(profile?.id && effectiveOrgId),
    staleTime: 30_000,
  });

  const peerList: SchedulingStaffRef[] = (peersQuery.data?.items ?? []).map(
    (p) => ({
      id: p.id,
      fullName: p.fullName,
      employeeCode: p.employeeCode,
      homeBranchId: p.homeBranchId,
    }),
  );

  const scheduleData = scheduleDetailsQuery.data?.schedule ?? null;
  const preferences = scheduleDetailsQuery.data?.preferences ?? [];
  const overrides = scheduleDetailsQuery.data?.overrides ?? [];
  const blockedTimes = scheduleDetailsQuery.data?.blockedTimes ?? [];

  const refreshSelfSchedule = () => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.staffScheduling.all,
    });
    void scheduleDetailsQuery.refetch();
  };

  const showError = (err: unknown, fallback: string) => {
    showToast({
      variant: 'error',
      message: isSmsApiError(err) ? err.message : fallback,
    });
  };

  const handleCreatePref = async (
    payload: CreateAvailabilityPreferencePayload,
  ) => {
    if (!profile?.id) return;
    setActionLoading(true);
    try {
      await staffSchedulingApi.createAvailabilityPreference(
        { ...payload, staffId: profile.id },
        effectiveOrgId,
      );
      showToast({
        variant: 'success',
        message: 'Availability preference saved.',
      });
      setPreferenceModalOpen(false);
      refreshSelfSchedule();
    } catch (err) {
      showError(err, 'Failed to save availability preference');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateSwap = async (payload: CreateShiftSwapPayload) => {
    setActionLoading(true);
    try {
      await staffSchedulingApi.createShiftSwap(payload, effectiveOrgId);
      showToast({
        variant: 'success',
        message: 'Shift swap request submitted.',
      });
      setSwapModalOpen(false);
      refreshSelfSchedule();
    } catch (err) {
      showError(err, 'Failed to submit shift swap request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateBlock = async (payload: CreateBlockedTimePayload) => {
    if (!profile?.id) return;
    setActionLoading(true);
    try {
      await staffSchedulingApi.createBlockedTime(
        {
          ...payload,
          staffId: profile.id,
          reasonCategory: 'personal',
        },
        effectiveOrgId,
      );
      showToast({ variant: 'success', message: 'Blocked time created.' });
      setBlockedModalOpen(false);
      refreshSelfSchedule();
    } catch (err) {
      showError(err, 'Failed to create blocked time');
    } finally {
      setActionLoading(false);
    }
  };

  const weekDaysDates = DAY_OPTIONS.map((wd, idx) => {
    const dateStr = shiftYmd(currentWeekMonday, idx);
    const d = parseYmd(dateStr) ?? new Date();
    return {
      ...wd,
      date: dateStr,
      formattedDate: d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }),
    };
  });

  return (
    <SMSScreen
      scrollable
      header={
        <AppHeader
          testID="staff-self-schedule-header"
          title="My Schedule"
          subtitle={profile?.homeBranch?.name ?? 'Availability & Shifts'}
          onBackPress={() => router.back()}
        />
      }
    >
      {profileQuery.isLoading ? (
        <SMSLoading label="Loading your schedule..." />
      ) : profileQuery.isError || !profile ? (
        <SMSErrorState
          title="Employee Profile Unavailable"
          message="Could not locate your employee profile. Please contact your manager."
          onRetry={() => void profileQuery.refetch()}
        />
      ) : (
        <View style={styles.container}>
          {/* Hero Banner */}
          <SMSCard testID="self-schedule-hero" style={styles.heroCard}>
            <View style={styles.heroRow}>
              <SMSAvatar
                name={profile.fullName}
                uri={profile.profilePhotoUrl}
                size="lg"
                goldRing
              />
              <View style={styles.heroMeta}>
                <View style={styles.heroBadges}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 16,
                      fontWeight: '700',
                    }}
                  >
                    My Schedule & Availability
                  </Text>
                  <SMSBadge label="Staff Portal" variant="primary" size="sm" />
                </View>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                  {profile.fullName} • {profile.employeeCode} •{' '}
                  {profile.homeBranch?.name ?? 'Assigned Branch'}
                </Text>
              </View>
            </View>

            <View style={styles.actionWrap}>
              {canCreate ? (
                <>
                  <SMSButton
                    testID="self-block-time-btn"
                    title="Block Personal Time"
                    variant="outline"
                    size="sm"
                    leftIcon={
                      <ShieldAlert size={13} color={theme.colors.primary} />
                    }
                    onPress={() => setBlockedModalOpen(true)}
                  />
                  <SMSButton
                    testID="self-add-pref-btn"
                    title="Add Preference"
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus size={13} color={theme.colors.onPrimary} />}
                    onPress={() => setPreferenceModalOpen(true)}
                  />
                </>
              ) : null}

              {canSwap && peerList.length > 1 ? (
                <SMSButton
                  testID="self-request-swap-btn"
                  title="Request Shift Swap"
                  variant="secondary"
                  size="sm"
                  leftIcon={
                    <ArrowLeftRight size={13} color={theme.colors.primary} />
                  }
                  onPress={() => setSwapModalOpen(true)}
                />
              ) : null}
            </View>
          </SMSCard>

          {/* Week Navigator */}
          <SMSCard style={styles.weekCard}>
            <View style={styles.weekRow}>
              <SMSButton
                testID="self-prev-week-btn"
                title=""
                variant="outline"
                size="sm"
                leftIcon={
                  <ChevronLeft size={14} color={theme.colors.textPrimary} />
                }
                accessibilityLabel="Previous week"
                onPress={() =>
                  setCurrentWeekMonday(shiftYmd(currentWeekMonday, -7))
                }
              />
              <SMSButton
                testID="self-this-week-btn"
                title="This Week"
                variant="secondary"
                size="sm"
                onPress={() => setCurrentWeekMonday(getInitialMonday())}
              />
              <SMSButton
                testID="self-next-week-btn"
                title=""
                variant="outline"
                size="sm"
                leftIcon={
                  <ChevronRight size={14} color={theme.colors.textPrimary} />
                }
                accessibilityLabel="Next week"
                onPress={() =>
                  setCurrentWeekMonday(shiftYmd(currentWeekMonday, 7))
                }
              />
            </View>
            <View style={styles.weekSub}>
              <Calendar size={14} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                Week starting {currentWeekMonday}
              </Text>
            </View>
          </SMSCard>

          {/* 7-Day Schedule Cards */}
          <View style={styles.daysList}>
            {weekDaysDates.map((day) => {
              const daySchedule = scheduleData?.days?.find(
                (d) => d.dayOfWeek === day.index,
              );
              const isOff = daySchedule
                ? daySchedule.isDayOff === true || daySchedule.isWorking === false
                : false;

              const dateOverride = overrides.find(
                (o) =>
                  o.overrideDate === day.date &&
                  o.approvalStatus === 'approved',
              );
              const dateBlocks = blockedTimes.filter(
                (b) => b.blockDate === day.date,
              );
              const isEffectiveDayOff = dateOverride
                ? dateOverride.overrideType === 'day_off'
                : isOff;

              const shiftStart =
                dateOverride?.startTime ??
                daySchedule?.shiftTemplate?.startTime ??
                daySchedule?.customStartTime ??
                daySchedule?.startTime ??
                '09:00';
              const shiftEnd =
                dateOverride?.endTime ??
                daySchedule?.shiftTemplate?.endTime ??
                daySchedule?.customEndTime ??
                daySchedule?.endTime ??
                '18:00';

              const breakStart =
                daySchedule?.breakStartTime ??
                daySchedule?.customBreakStartTime ??
                daySchedule?.shiftTemplate?.breakStartTime;
              const breakEnd =
                daySchedule?.breakEndTime ??
                daySchedule?.customBreakEndTime ??
                daySchedule?.shiftTemplate?.breakEndTime;

              return (
                <SMSCard
                  key={day.index}
                  testID={`self-day-card-${day.index}`}
                  style={styles.dayCard}
                >
                  <View style={styles.dayHeader}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 13,
                        fontWeight: '700',
                      }}
                    >
                      {day.name}
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      {day.formattedDate}
                    </Text>
                  </View>

                  {isEffectiveDayOff ? (
                    <View style={styles.statusLine}>
                      <Coffee size={13} color={theme.colors.textMuted} />
                      <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                        Day Off • Rest Day
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.shiftInfo}>
                      <View style={styles.statusLine}>
                        <Clock size={13} color={theme.colors.success} />
                        <Text
                          style={{
                            color: theme.colors.success,
                            fontSize: 13,
                            fontWeight: '700',
                          }}
                        >
                          {shiftStart} – {shiftEnd}
                        </Text>
                      </View>
                      {breakStart && breakEnd ? (
                        <View style={styles.statusLine}>
                          <Coffee size={12} color={theme.colors.warning} />
                          <Text
                            style={{
                              color: theme.colors.textSecondary,
                              fontSize: 11,
                            }}
                          >
                            Break: {breakStart} – {breakEnd}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  )}

                  {dateOverride ? (
                    <SMSBadge
                      label={`Override: ${dateOverride.overrideType.replace(/_/g, ' ')}`}
                      variant="warning"
                      size="sm"
                    />
                  ) : null}

                  {dateBlocks.map((b) => (
                    <View
                      key={b.id}
                      style={[
                        styles.blockPill,
                        {
                          backgroundColor: theme.colors.dangerSoft,
                          borderColor: theme.colors.danger,
                          borderRadius: theme.radius.md,
                        },
                      ]}
                    >
                      <Text style={{ color: theme.colors.danger, fontSize: 11 }}>
                        Block: {b.startTime} – {b.endTime}
                      </Text>
                      {canDelete ? (
                        <Pressable
                          testID={`self-remove-block-${b.id}`}
                          onPress={() => setCancelBlockTarget(b)}
                        >
                          <Trash2 size={13} color={theme.colors.danger} />
                        </Pressable>
                      ) : null}
                    </View>
                  ))}
                </SMSCard>
              );
            })}
          </View>

          {/* My Availability Preferences */}
          <SMSCard testID="self-preferences-card" style={styles.sectionCard}>
            <View style={styles.secHeader}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 14,
                  fontWeight: '700',
                  flex: 1,
                }}
              >
                My Availability Preferences
              </Text>
              {canCreate ? (
                <SMSButton
                  title="Add"
                  variant="ghost"
                  size="sm"
                  onPress={() => setPreferenceModalOpen(true)}
                />
              ) : null}
            </View>

            {preferences.length === 0 ? (
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                No preferences set. Add preferred times or days to avoid.
              </Text>
            ) : (
              preferences.map((pref) => {
                const dayLabel =
                  pref.dayOfWeek !== null && pref.dayOfWeek !== undefined
                    ? DAY_OPTIONS.find((d) => d.index === pref.dayOfWeek)?.name ??
                      'Day'
                    : 'All Days';
                const timeStr =
                  !pref.startTime && !pref.endTime
                    ? 'All Day'
                    : `${pref.startTime} - ${pref.endTime}`;

                return (
                  <View
                    key={pref.id}
                    style={[
                      styles.subRow,
                      {
                        backgroundColor: theme.colors.cardHover,
                        borderColor: theme.colors.borderSubtle,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <View style={styles.subText}>
                      <View style={styles.heroBadges}>
                        <Text
                          style={{
                            color: theme.colors.textPrimary,
                            fontSize: 12,
                            fontWeight: '700',
                          }}
                        >
                          {dayLabel} ({timeStr})
                        </Text>
                        <SMSBadge
                          label={pref.preferenceType}
                          variant={
                            pref.preferenceType === 'preferred'
                              ? 'success'
                              : pref.preferenceType === 'avoid'
                                ? 'warning'
                                : 'danger'
                          }
                          size="sm"
                        />
                      </View>
                      {pref.note ? (
                        <Text
                          style={{
                            color: theme.colors.textSecondary,
                            fontSize: 11,
                            fontStyle: 'italic',
                          }}
                        >
                          &ldquo;{pref.note}&rdquo;
                        </Text>
                      ) : null}
                    </View>
                    {canDelete ? (
                      <Pressable
                        testID={`self-delete-pref-${pref.id}`}
                        onPress={() => setDeletePrefTarget(pref)}
                      >
                        <Trash2 size={14} color={theme.colors.danger} />
                      </Pressable>
                    ) : null}
                  </View>
                );
              })
            )}
          </SMSCard>

          {/* Upcoming Schedule Adjustments */}
          <SMSCard testID="self-overrides-card" style={styles.sectionCard}>
            <View style={styles.secHeader}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 14,
                  fontWeight: '700',
                  flex: 1,
                }}
              >
                Upcoming Schedule Adjustments
              </Text>
              {canSwap && peerList.length > 1 ? (
                <SMSButton
                  title="Swap"
                  variant="ghost"
                  size="sm"
                  onPress={() => setSwapModalOpen(true)}
                />
              ) : null}
            </View>

            {overrides.length === 0 ? (
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                No recent or upcoming shift adjustments found.
              </Text>
            ) : (
              overrides.slice(0, 5).map((ovr) => (
                <View
                  key={ovr.id}
                  style={[
                    styles.subRow,
                    {
                      backgroundColor: theme.colors.cardHover,
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <View style={styles.subText}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {ovr.overrideDate} •{' '}
                      {ovr.overrideType.replace(/_/g, ' ').toUpperCase()}
                    </Text>
                    {ovr.reason ? (
                      <Text
                        style={{ color: theme.colors.textSecondary, fontSize: 11 }}
                      >
                        {ovr.reason}
                      </Text>
                    ) : null}
                  </View>
                  <SMSBadge
                    label={ovr.approvalStatus}
                    variant={
                      ovr.approvalStatus === 'approved'
                        ? 'success'
                        : ovr.approvalStatus === 'pending'
                          ? 'warning'
                          : 'danger'
                    }
                    size="sm"
                  />
                </View>
              ))
            )}
          </SMSCard>

          <PreferenceModal
            visible={preferenceModalOpen}
            onClose={() => setPreferenceModalOpen(false)}
            staffId={profile.id}
            staffName={profile.fullName}
            loading={actionLoading}
            onSubmit={handleCreatePref}
          />

          <ShiftSwapModal
            visible={swapModalOpen}
            onClose={() => setSwapModalOpen(false)}
            staffList={peerList}
            initialStaffAId={profile.id}
            loading={actionLoading}
            onSubmit={handleCreateSwap}
          />

          <BlockedTimeModal
            visible={blockedModalOpen}
            onClose={() => setBlockedModalOpen(false)}
            staffList={[
              {
                id: profile.id,
                fullName: profile.fullName || 'Me',
                employeeCode: profile.employeeCode,
              },
            ]}
            branches={
              profile.homeBranch
                ? [
                    {
                      id: profile.homeBranch.id,
                      name: profile.homeBranch.name,
                      code: profile.homeBranch.code,
                    },
                  ]
                : []
            }
            currentBranchId={profile.homeBranchId}
            hideBulkToggle
            loading={actionLoading}
            onSubmit={async (payload) => {
              if (!('staffIds' in payload)) {
                await handleCreateBlock(payload);
              }
            }}
          />

          <SMSConfirmationDialog
            visible={Boolean(deletePrefTarget)}
            title="Delete Preference"
            message="Are you sure you want to remove this availability preference?"
            confirmLabel="Delete"
            destructive
            loading={actionLoading}
            onCancel={() => setDeletePrefTarget(null)}
            onConfirm={async () => {
              if (!deletePrefTarget) return;
              setActionLoading(true);
              try {
                await staffSchedulingApi.deleteAvailabilityPreference(
                  deletePrefTarget.id,
                  effectiveOrgId,
                );
                showToast({
                  variant: 'success',
                  message: 'Availability preference removed.',
                });
                setDeletePrefTarget(null);
                refreshSelfSchedule();
              } catch (err) {
                showError(err, 'Failed to delete preference');
              } finally {
                setActionLoading(false);
              }
            }}
          />

          <SMSConfirmationDialog
            visible={Boolean(cancelBlockTarget)}
            title="Remove Blocked Time"
            message="Are you sure you want to remove this personal blocked time interval?"
            confirmLabel="Remove"
            destructive
            loading={actionLoading}
            onCancel={() => setCancelBlockTarget(null)}
            onConfirm={async () => {
              if (!cancelBlockTarget) return;
              setActionLoading(true);
              try {
                await staffSchedulingApi.cancelBlockedTime(
                  cancelBlockTarget.id,
                  effectiveOrgId,
                );
                showToast({
                  variant: 'success',
                  message: 'Blocked time removed.',
                });
                setCancelBlockTarget(null);
                refreshSelfSchedule();
              } catch (err) {
                showError(err, 'Failed to remove blocked time');
              } finally {
                setActionLoading(false);
              }
            }}
          />
        </View>
      )}
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 24 },
  heroCard: { gap: 12 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroMeta: { flex: 1, gap: 4 },
  heroBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  actionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  weekCard: { gap: 8 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  weekSub: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  daysList: { gap: 10 },
  dayCard: { gap: 8 },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  shiftInfo: { gap: 4 },
  statusLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  blockPill: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionCard: { gap: 10 },
  secHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subRow: {
    borderWidth: 1,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  subText: { flex: 1, gap: 3 },
});
