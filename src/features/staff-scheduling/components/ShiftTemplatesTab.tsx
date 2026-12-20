import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Building2,
  Clock,
  Coffee,
  Edit2,
  Power,
  PowerOff,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { SMSSearchInput } from '@/components/forms';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
} from '@/components/ui';
import { ShiftTemplateModal } from './modals/ShiftTemplateModal';
import type {
  CreateShiftTemplatePayload,
  SchedulingBranchRef,
  ShiftTemplateRecord,
  UpdateShiftTemplatePayload,
} from '../types';
import { SHIFT_COLOR_HEX } from '../utils';

export interface ShiftTemplatesTabProps {
  templates: ShiftTemplateRecord[];
  branches?: SchedulingBranchRef[];
  branchId?: string;
  loading?: boolean;
  onCreate: (payload: CreateShiftTemplatePayload) => Promise<void>;
  onUpdate: (
    templateId: string,
    payload: UpdateShiftTemplatePayload,
  ) => Promise<void>;
  onRetire: (templateId: string) => Promise<void>;
  onReactivate: (templateId: string) => Promise<void>;
  onDelete: (templateId: string) => Promise<void>;
}

export function ShiftTemplatesTab({
  templates,
  branches = [],
  branchId,
  loading = false,
  onCreate,
  onUpdate,
  onRetire,
  onReactivate,
  onDelete,
}: ShiftTemplatesTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(branchId ?? null);

  const canCreate = can('staff_schedule.create');
  const canUpdate = can('staff_schedule.update');
  const canDelete = can('staff_schedule.delete');

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] =
    useState<ShiftTemplateRecord | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<ShiftTemplateRecord | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const filteredTemplates = templates.filter((t) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      Boolean(t.branch?.name && t.branch.name.toLowerCase().includes(q))
    );
  });

  if (loading && templates.length === 0) {
    return <SMSLoading label="Loading shift templates..." />;
  }

  return (
    <View testID="shift-templates-tab" style={styles.container}>
      <SMSSearchInput
        testID="templates-search-input"
        placeholder="Search shift templates..."
        value={search}
        onChangeText={setSearch}
      />

      {filteredTemplates.length === 0 ? (
        <SMSEmptyState
          icon={<Clock size={28} color={theme.colors.primary} />}
          title="No Shift Templates Found"
          description="Create recurring shift templates (such as Morning 9-5, Evening 1-9) to quickly schedule staff."
          actionLabel={canCreate ? 'Create Shift Template' : undefined}
          onAction={
            canCreate
              ? () => {
                  setEditingTemplate(null);
                  setModalOpen(true);
                }
              : undefined
          }
        />
      ) : (
        <View style={styles.list}>
          {filteredTemplates.map((tmpl) => {
            const isActive = tmpl.status === 'active';
            const dotColor =
              SHIFT_COLOR_HEX[tmpl.colorTag] ?? SHIFT_COLOR_HEX.default;
            const usedCount = tmpl.usedInCount ?? tmpl._count?.weeklyDays ?? 0;

            return (
              <SMSCard
                key={tmpl.id}
                testID={`shift-template-card-${tmpl.id}`}
                style={styles.card}
              >
                <View style={styles.cardTop}>
                  <View style={styles.titleRow}>
                    <View
                      style={[styles.dot, { backgroundColor: dotColor }]}
                    />
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 15,
                        fontWeight: '700',
                        flex: 1,
                      }}
                    >
                      {tmpl.name}
                    </Text>
                  </View>
                  <SMSBadge
                    label={isActive ? 'Active' : 'Inactive'}
                    variant={isActive ? 'success' : 'neutral'}
                    size="sm"
                  />
                </View>

                <View style={styles.metaRow}>
                  <Clock size={13} color={theme.colors.primary} />
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 13,
                      fontWeight: '600',
                    }}
                  >
                    {tmpl.startTime} – {tmpl.endTime}
                  </Text>
                </View>

                {tmpl.breakStartTime && tmpl.breakEndTime ? (
                  <View style={styles.metaRow}>
                    <Coffee size={13} color={theme.colors.warning} />
                    <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                      Break: {tmpl.breakStartTime} – {tmpl.breakEndTime}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.badgesRow}>
                  <View style={styles.scopeChip}>
                    <Building2 size={12} color={theme.colors.textMuted} />
                    <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                      {tmpl.branchId
                        ? tmpl.branch?.name ?? 'Branch Specific'
                        : 'Org-wide'}
                    </Text>
                  </View>
                  <SMSBadge label={`Used in ${usedCount} day(s)`} variant="neutral" size="sm" />
                </View>

                {canUpdate || canDelete ? (
                  <View style={styles.actionsRow}>
                    {canUpdate ? (
                      <>
                        <SMSButton
                          testID={`edit-template-${tmpl.id}`}
                          title="Edit"
                          variant="outline"
                          size="sm"
                          leftIcon={
                            <Edit2 size={13} color={theme.colors.primary} />
                          }
                          onPress={() => {
                            setEditingTemplate(tmpl);
                            setModalOpen(true);
                          }}
                        />
                        {isActive ? (
                          <SMSButton
                            testID={`retire-template-${tmpl.id}`}
                            title="Retire"
                            variant="outline"
                            size="sm"
                            leftIcon={
                              <PowerOff size={13} color={theme.colors.warning} />
                            }
                            onPress={() => void onRetire(tmpl.id)}
                          />
                        ) : (
                          <SMSButton
                            testID={`reactivate-template-${tmpl.id}`}
                            title="Reactivate"
                            variant="outline"
                            size="sm"
                            leftIcon={
                              <Power size={13} color={theme.colors.success} />
                            }
                            onPress={() => void onReactivate(tmpl.id)}
                          />
                        )}
                      </>
                    ) : null}

                    {canDelete ? (
                      <SMSButton
                        testID={`delete-template-${tmpl.id}`}
                        title="Delete"
                        variant="outline"
                        size="sm"
                        leftIcon={<Trash2 size={13} color={theme.colors.danger} />}
                        onPress={() => setDeleteTarget(tmpl)}
                      />
                    ) : null}
                  </View>
                ) : null}
              </SMSCard>
            );
          })}
        </View>
      )}

      <ShiftTemplateModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingTemplate}
        branches={branches}
        loading={actionLoading}
        onSubmit={async (payload) => {
          setActionLoading(true);
          try {
            if (editingTemplate) {
              await onUpdate(
                editingTemplate.id,
                payload as UpdateShiftTemplatePayload,
              );
            } else {
              await onCreate(payload as CreateShiftTemplatePayload);
            }
            setModalOpen(false);
          } finally {
            setActionLoading(false);
          }
        }}
      />

      <SMSConfirmationDialog
        visible={Boolean(deleteTarget)}
        title="Delete Shift Template"
        message={`Are you sure you want to delete or retire "${deleteTarget?.name ?? ''}"? If assigned to active schedules, it will be safely retired.`}
        confirmLabel="Delete Template"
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
  list: { gap: 10 },
  card: { gap: 8 },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  scopeChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 },
});
