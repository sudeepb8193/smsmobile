import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Clock, Edit2, Slash, Star, Trash2 } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import {
  SMSAvatar,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
} from '@/components/ui';
import { PreferenceModal } from './modals/PreferenceModal';
import type {
  AvailabilityPreferenceRecord,
  CreateAvailabilityPreferencePayload,
  SchedulingStaffRef,
  UpdateAvailabilityPreferencePayload,
} from '../types';
import { DAY_NAME_MAP, formatTime12Short } from '../utils';

export interface AvailabilityPreferencesTabProps {
  preferences: AvailabilityPreferenceRecord[];
  staffList: SchedulingStaffRef[];
  branchId?: string;
  loading?: boolean;
  onCreate: (payload: CreateAvailabilityPreferencePayload) => Promise<void>;
  onUpdate: (
    preferenceId: string,
    payload: UpdateAvailabilityPreferencePayload,
  ) => Promise<void>;
  onDelete: (preferenceId: string) => Promise<void>;
}

export function AvailabilityPreferencesTab({
  preferences,
  staffList,
  branchId,
  loading = false,
  onCreate,
  onUpdate,
  onDelete,
}: AvailabilityPreferencesTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(branchId ?? null);

  const canCreate = can('staff_schedule.create');
  const canUpdate = can('staff_schedule.update');

  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [innerTab, setInnerTab] = useState<'my' | 'team'>('my');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPref, setEditingPref] =
    useState<AvailabilityPreferenceRecord | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<AvailabilityPreferenceRecord | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const activeStaffId = selectedStaffId || staffList[0]?.id || '';
  const selectedStaff =
    staffList.find((s) => s.id === activeStaffId) ?? staffList[0] ?? null;

  const visiblePreferences = preferences.filter((pref) =>
    innerTab === 'team' ? true : pref.staffId === activeStaffId,
  );

  const formatSlot = (pref: AvailabilityPreferenceRecord): string => {
    const dayStr =
      pref.dayOfWeek !== null && pref.dayOfWeek !== undefined
        ? DAY_NAME_MAP[pref.dayOfWeek] ?? 'Day'
        : 'General (All Days)';
    if (pref.startTime && pref.endTime) {
      return `${dayStr} · ${formatTime12Short(pref.startTime)} – ${formatTime12Short(pref.endTime)}`;
    }
    return `${dayStr} · Full Day`;
  };

  if (loading && preferences.length === 0) {
    return <SMSLoading label="Loading availability preferences..." />;
  }

  return (
    <View testID="preferences-tab" style={styles.container}>
      {/* Team Members selector strip */}
      {staffList.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.staffStrip}
        >
          {staffList.map((staff) => {
            const selected = staff.id === activeStaffId;
            return (
              <Pressable
                key={staff.id}
                testID={`pref-staff-chip-${staff.id}`}
                onPress={() => {
                  setSelectedStaffId(staff.id);
                  setInnerTab('my');
                }}
                style={[
                  styles.staffChip,
                  {
                    borderRadius: theme.radius.lg,
                    borderColor: selected
                      ? theme.colors.primary
                      : theme.colors.borderSubtle,
                    backgroundColor: selected
                      ? theme.colors.primarySoft
                      : theme.colors.card,
                  },
                ]}
              >
                <SMSAvatar
                  name={staff.fullName}
                  uri={staff.profilePhotoUrl}
                  size="sm"
                />
                <View>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {staff.fullName}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    {staff.primaryDesignation ?? 'Stylist'}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {/* Inner Switch: My Preferences / Team View */}
      <View style={styles.subBar}>
        <View
          style={[
            styles.toggleWrap,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Pressable
            testID="pref-scope-staff"
            onPress={() => setInnerTab('my')}
            style={[
              styles.toggleBtn,
              {
                borderRadius: theme.radius.sm,
                backgroundColor:
                  innerTab === 'my' ? theme.colors.primary : 'transparent',
              },
            ]}
          >
            <Text
              style={{
                color:
                  innerTab === 'my'
                    ? theme.colors.onPrimary
                    : theme.colors.textSecondary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Selected Staff
            </Text>
          </Pressable>
          <Pressable
            testID="pref-scope-team"
            onPress={() => setInnerTab('team')}
            style={[
              styles.toggleBtn,
              {
                borderRadius: theme.radius.sm,
                backgroundColor:
                  innerTab === 'team' ? theme.colors.primary : 'transparent',
              },
            ]}
          >
            <Text
              style={{
                color:
                  innerTab === 'team'
                    ? theme.colors.onPrimary
                    : theme.colors.textSecondary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Team View
            </Text>
          </Pressable>
        </View>

        {selectedStaff ? (
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            {visiblePreferences.length} record(s)
          </Text>
        ) : null}
      </View>

      {visiblePreferences.length === 0 ? (
        <SMSEmptyState
          icon={<Star size={28} color={theme.colors.primary} />}
          title="No Availability Preferences Set"
          description={`No preferences recorded for ${selectedStaff?.fullName ?? 'this employee'}. Add preferred working hours or times to avoid.`}
          actionLabel={canCreate ? 'Add Preference' : undefined}
          onAction={
            canCreate
              ? () => {
                  setEditingPref(null);
                  setModalOpen(true);
                }
              : undefined
          }
        />
      ) : (
        <View style={styles.list}>
          {visiblePreferences.map((pref) => {
            const type = pref.preferenceType ?? 'preferred';
            const isPreferred = type === 'preferred';
            const isAvoid = type === 'avoid';
            const iconColor = isPreferred
              ? theme.colors.success
              : isAvoid
                ? theme.colors.warning
                : theme.colors.danger;
            const iconBg = isPreferred
              ? theme.colors.successSoft
              : isAvoid
                ? theme.colors.warningSoft
                : theme.colors.dangerSoft;

            return (
              <SMSCard
                key={pref.id}
                testID={`preference-card-${pref.id}`}
                style={styles.card}
              >
                <View style={styles.prefRow}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: iconBg },
                    ]}
                  >
                    {isPreferred ? (
                      <Star size={16} color={iconColor} fill={iconColor} />
                    ) : isAvoid ? (
                      <Clock size={16} color={iconColor} />
                    ) : (
                      <Slash size={16} color={iconColor} />
                    )}
                  </View>

                  <View style={styles.prefMeta}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 13,
                        fontWeight: '700',
                        textTransform: 'capitalize',
                      }}
                    >
                      {type}
                      {innerTab === 'team' && pref.staff?.fullName
                        ? ` • ${pref.staff.fullName}`
                        : ''}
                    </Text>
                    <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                      {formatSlot(pref)}
                    </Text>
                    {pref.note ? (
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: 11,
                          fontStyle: 'italic',
                        }}
                      >
                        &ldquo;{pref.note}&rdquo;
                      </Text>
                    ) : null}
                  </View>
                </View>

                {canUpdate ? (
                  <View style={styles.actionsRow}>
                    <SMSButton
                      testID={`edit-pref-${pref.id}`}
                      title="Edit"
                      variant="outline"
                      size="sm"
                      leftIcon={<Edit2 size={12} color={theme.colors.primary} />}
                      onPress={() => {
                        setEditingPref(pref);
                        setModalOpen(true);
                      }}
                    />
                    <SMSButton
                      testID={`delete-pref-${pref.id}`}
                      title="Remove"
                      variant="outline"
                      size="sm"
                      leftIcon={<Trash2 size={12} color={theme.colors.danger} />}
                      onPress={() => setDeleteTarget(pref)}
                    />
                  </View>
                ) : null}
              </SMSCard>
            );
          })}
        </View>
      )}

      <PreferenceModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingPref}
        staffId={activeStaffId || undefined}
        staffName={selectedStaff?.fullName}
        loading={actionLoading}
        onSubmit={async (payload) => {
          setActionLoading(true);
          try {
            if (editingPref) {
              await onUpdate(editingPref.id, {
                dayOfWeek: payload.dayOfWeek,
                startTime: payload.startTime,
                endTime: payload.endTime,
                preferenceType: payload.preferenceType,
                note: payload.note,
              });
            } else {
              await onCreate({
                ...payload,
                staffId: activeStaffId || payload.staffId,
              });
            }
            setModalOpen(false);
          } finally {
            setActionLoading(false);
          }
        }}
      />

      <SMSConfirmationDialog
        visible={Boolean(deleteTarget)}
        title="Remove Preference"
        message="Are you sure you want to delete this availability preference?"
        confirmLabel="Remove"
        destructive
        loading={actionLoading}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setActionLoading(true);
          try {
            await onDelete(deleteTarget.id);
            setDeleteTarget(null);
          } finally {
            setActionLoading(false);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  staffStrip: { gap: 8, paddingVertical: 2 },
  staffChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
  },
  subBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  toggleWrap: { flexDirection: 'row', borderWidth: 1, padding: 3 },
  toggleBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  list: { gap: 10 },
  card: { gap: 10 },
  prefRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefMeta: { flex: 1, gap: 2 },
  actionsRow: { flexDirection: 'row', gap: 8 },
});
