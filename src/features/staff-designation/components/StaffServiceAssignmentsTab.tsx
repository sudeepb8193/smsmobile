import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Building2,
  Clock,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSEmptyState } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
} from '@/components/ui';
import { AssignServicesModal } from './modals/AssignServicesModal';
import { DurationOverrideModal } from './modals/DurationOverrideModal';
import type {
  AvailableCatalogServiceItem,
  BulkAssignServicesPayload,
  StaffAssignedServiceItem,
  UpdateServiceAssignmentPayload,
} from '../types';

export interface StaffServiceAssignmentsTabProps {
  assignments: StaffAssignedServiceItem[];
  availableCatalog: AvailableCatalogServiceItem[];
  hasMoreCatalog?: boolean;
  isFetchingMoreCatalog?: boolean;
  onLoadMoreCatalog?: () => void;
  branchId?: string | null;
  onAssignBulk: (payload: BulkAssignServicesPayload) => Promise<void>;
  onUpdateAssignment: (
    assignmentId: string,
    payload: UpdateServiceAssignmentPayload,
  ) => Promise<void>;
  onUnassign: (assignmentId: string) => Promise<void>;
  onNavigateToBranchAvailability?: () => void;
  loading?: boolean;
  readOnly?: boolean;
}

export function StaffServiceAssignmentsTab({
  assignments = [],
  availableCatalog = [],
  hasMoreCatalog = false,
  isFetchingMoreCatalog = false,
  onLoadMoreCatalog,
  branchId,
  onAssignBulk,
  onUpdateAssignment,
  onUnassign,
  onNavigateToBranchAvailability,
  loading = false,
  readOnly = false,
}: StaffServiceAssignmentsTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(branchId);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [editingDuration, setEditingDuration] =
    useState<StaffAssignedServiceItem | null>(null);
  const [unassigning, setUnassigning] =
    useState<StaffAssignedServiceItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const canAssign =
    !readOnly &&
    (can('staff_service.create') || can('staff_service.manage'));
  const canUpdate = !readOnly && can('staff_service.update');
  const canDelete = !readOnly && can('staff_service.delete');

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    assignments.forEach((a) => {
      if (a.categoryName) set.add(a.categoryName);
    });
    const sorted = Array.from(set).sort();
    return [
      { value: 'ALL', label: `All Categories (${assignments.length})` },
      ...sorted.map((c) => ({ value: c, label: c })),
    ];
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return assignments.filter((a) => {
      const matchSearch =
        !q ||
        a.serviceName.toLowerCase().includes(q) ||
        (a.categoryName ?? '').toLowerCase().includes(q);
      const matchCat =
        selectedCategory === 'ALL' || a.categoryName === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [assignments, searchTerm, selectedCategory]);

  const suggestedUnassigned = useMemo(
    () => availableCatalog.filter((s) => s.isSuggested && !s.isAssigned),
    [availableCatalog],
  );

  const activeCount = useMemo(
    () => assignments.filter((a) => a.isActive).length,
    [assignments],
  );

  const handleBulkAssign = async (payload: BulkAssignServicesPayload) => {
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onAssignBulk(payload);
      setIsAssignOpen(false);
    } catch (err) {
      setErrorMsg(isSmsApiError(err) ? err.message : 'Failed to assign services');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveDuration = async (payload: UpdateServiceAssignmentPayload) => {
    if (!editingDuration) return;
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onUpdateAssignment(editingDuration.id, payload);
      setEditingDuration(null);
    } catch (err) {
      setErrorMsg(
        isSmsApiError(err) ? err.message : 'Failed to update duration override',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleActive = async (assignment: StaffAssignedServiceItem) => {
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onUpdateAssignment(assignment.id, { isActive: !assignment.isActive });
    } catch (err) {
      setErrorMsg(
        isSmsApiError(err) ? err.message : 'Failed to toggle service status',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmUnassign = async () => {
    if (!unassigning) return;
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onUnassign(unassigning.id);
      setUnassigning(null);
    } catch (err) {
      setErrorMsg(isSmsApiError(err) ? err.message : 'Failed to unassign service');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <View style={styles.headerText}>
          <View style={styles.titleRow}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Authorized Service Assignments
            </Text>
            <SMSBadge
              label={`${activeCount} Active / ${assignments.length} Assigned`}
              variant="primary"
              size="sm"
            />
          </View>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
              marginTop: 2,
            }}
          >
            Bookable service catalog items authorized for this employee and duration overrides.
          </Text>
        </View>
        {canAssign ? (
          <SMSButton
            testID="assign-services-btn"
            title="Assign"
            variant="primary"
            size="sm"
            leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
            disabled={loading || actionLoading}
            onPress={() => setIsAssignOpen(true)}
          />
        ) : null}
      </View>

      {errorMsg ? (
        <View
          style={[
            styles.errorBox,
            {
              backgroundColor: theme.colors.dangerSoft,
              borderColor: theme.colors.danger,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Text style={{ color: theme.colors.danger, fontSize: theme.typography.fontSizes.xs }}>
            {errorMsg}
          </Text>
        </View>
      ) : null}

      {suggestedUnassigned.length > 0 && canAssign ? (
        <SMSCard
          testID="suggested-services-banner"
          style={[
            styles.suggestedBanner,
            {
              borderColor: theme.colors.gold,
              backgroundColor: theme.colors.goldSoft,
            },
          ]}
        >
          <View style={styles.suggestedRow}>
            <View
              style={[
                styles.suggestedIcon,
                {
                  backgroundColor: theme.colors.card,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Sparkles size={16} color={theme.colors.goldText} />
            </View>
            <View style={styles.suggestedText}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {suggestedUnassigned.length} Suggested Services Based on Credentials
              </Text>
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: 11,
                  marginTop: 2,
                }}
              >
                Matched from active designations and verified techniques.
              </Text>
            </View>
            <SMSButton
              title="Review"
              variant="outline"
              size="sm"
              onPress={() => setIsAssignOpen(true)}
            />
          </View>
        </SMSCard>
      ) : null}

      <SMSSearchInput
        testID="assigned-services-search-input"
        placeholder="Search assigned services or category..."
        value={searchTerm}
        onChangeText={setSearchTerm}
      />

      {categoryOptions.length > 1 ? (
        <SMSDropdown
          testID="assigned-services-category-select"
          options={categoryOptions}
          value={selectedCategory}
          onChange={setSelectedCategory}
        />
      ) : null}

      {filteredAssignments.length > 0 ? (
        <View style={styles.list}>
          {filteredAssignments.map((item) => {
            const hasOverride = Boolean(item.durationOverrideMinutes);
            const effectiveDuration =
              item.durationOverrideMinutes ?? item.catalogDurationMinutes;
            const deltaMins = hasOverride
              ? (item.durationOverrideMinutes ?? 0) - (item.catalogDurationMinutes ?? 0)
              : 0;

            return (
              <SMSCard
                key={item.id}
                testID={`assigned-service-card-${item.id}`}
                style={[styles.card, !item.isActive ? styles.pausedCard : null]}
              >
                <View style={styles.cardTop}>
                  <View
                    style={[
                      styles.iconWrap,
                      {
                        backgroundColor: theme.colors.primarySoft,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <Scissors size={16} color={theme.colors.primary} />
                  </View>
                  <View style={styles.cardMeta}>
                    <View style={styles.badgesRow}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.sm,
                          fontWeight: theme.typography.fontWeights.bold,
                        }}
                      >
                        {item.serviceName}
                      </Text>
                      {item.categoryName ? (
                        <SMSBadge label={item.categoryName} variant="neutral" size="sm" />
                      ) : null}
                      {!item.isActive ? (
                        <SMSBadge label="Inactive / Paused" variant="warning" size="sm" />
                      ) : null}
                    </View>

                    <View style={styles.metricsRow}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.xs,
                          fontWeight: theme.typography.fontWeights.bold,
                        }}
                      >
                        ₹{item.basePriceAmount}
                      </Text>
                      <Text style={{ color: theme.colors.textMuted }}>•</Text>
                      <View style={styles.durationItem}>
                        <Clock size={12} color={theme.colors.textMuted} />
                        <Text
                          style={{
                            color: theme.colors.textSecondary,
                            fontSize: theme.typography.fontSizes.xs,
                          }}
                        >
                          {effectiveDuration} mins
                        </Text>
                        {hasOverride ? (
                          <SMSBadge
                            label={`Override (${deltaMins >= 0 ? `+${deltaMins}` : deltaMins}m)`}
                            variant="primary"
                            size="sm"
                          />
                        ) : (
                          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                            (Catalog)
                          </Text>
                        )}
                      </View>
                    </View>

                    {item.branchOverridesCount > 0 ? (
                      <Pressable
                        onPress={onNavigateToBranchAvailability}
                        style={styles.exceptionPill}
                      >
                        <Building2 size={11} color={theme.colors.warning} />
                        <Text
                          style={{
                            color: theme.colors.warning,
                            fontSize: 11,
                            fontWeight: theme.typography.fontWeights.bold,
                          }}
                        >
                          {item.branchOverridesCount} branch exception(s)
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>

                <View
                  style={[
                    styles.cardFooter,
                    { borderTopColor: theme.colors.borderSubtle },
                  ]}
                >
                  <View style={styles.actionGroup}>
                    {canUpdate ? (
                      <>
                        <SMSButton
                          testID={`edit-duration-btn-${item.id}`}
                          title="Duration"
                          variant="outline"
                          size="sm"
                          leftIcon={<Clock size={12} color={theme.colors.textSecondary} />}
                          disabled={actionLoading}
                          onPress={() => setEditingDuration(item)}
                        />
                        <SMSButton
                          testID={`toggle-service-active-${item.id}`}
                          title={item.isActive ? 'Pause' : 'Activate'}
                          variant="ghost"
                          size="sm"
                          disabled={actionLoading}
                          onPress={() => void handleToggleActive(item)}
                        />
                      </>
                    ) : null}
                  </View>

                  {canDelete ? (
                    <SMSIconButton
                      testID={`unassign-service-${item.id}`}
                      accessibilityLabel={`Unassign ${item.serviceName}`}
                      icon={<Trash2 size={15} color={theme.colors.danger} />}
                      onPress={() => setUnassigning(item)}
                    />
                  ) : null}
                </View>
              </SMSCard>
            );
          })}
        </View>
      ) : (
        <SMSEmptyState
          icon={<Scissors size={28} color={theme.colors.primary} />}
          title={searchTerm ? 'No Matching Services' : 'No Services Assigned'}
          description={
            searchTerm
              ? `No service assignments matching "${searchTerm}".`
              : 'Connect active catalog services to this employee to enable booking.'
          }
          actionLabel={canAssign && !searchTerm ? 'Assign Services' : undefined}
          onAction={canAssign && !searchTerm ? () => setIsAssignOpen(true) : undefined}
        />
      )}

      <AssignServicesModal
        visible={isAssignOpen}
        onClose={() => setIsAssignOpen(false)}
        onAssignBulk={handleBulkAssign}
        catalogServices={availableCatalog}
        hasMoreCatalog={hasMoreCatalog}
        isFetchingMoreCatalog={isFetchingMoreCatalog}
        onLoadMoreCatalog={onLoadMoreCatalog}
        loading={actionLoading}
      />

      <DurationOverrideModal
        visible={Boolean(editingDuration)}
        onClose={() => setEditingDuration(null)}
        onSave={handleSaveDuration}
        assignment={editingDuration}
        loading={actionLoading}
      />

      <SMSConfirmationDialog
        visible={Boolean(unassigning)}
        title={
          unassigning ? `Unassign Service – ${unassigning.serviceName}` : ''
        }
        message={`Are you sure you want to unassign "${unassigning?.serviceName ?? ''}"? Any branch availability exceptions for this service will also be removed.`}
        confirmLabel="Unassign Service"
        destructive
        loading={actionLoading}
        onCancel={() => setUnassigning(null)}
        onConfirm={() => void handleConfirmUnassign()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerText: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  errorBox: { padding: 10, borderWidth: 1 },
  suggestedBanner: { borderWidth: 1, borderStyle: 'dashed' },
  suggestedRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  suggestedIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  suggestedText: { flex: 1 },
  list: { gap: 10 },
  card: { gap: 10 },
  pausedCard: { opacity: 0.65 },
  cardTop: { flexDirection: 'row', gap: 10 },
  iconWrap: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  cardMeta: { flex: 1, gap: 6 },
  badgesRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  metricsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  durationItem: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  exceptionPill: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  actionGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
