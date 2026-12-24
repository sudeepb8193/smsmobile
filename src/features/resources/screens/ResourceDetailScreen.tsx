import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Building2,
  CalendarOff,
  CheckCircle2,
  Edit2,
  Trash2,
  Wrench,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS, hasRole } from '@/lib/permissions';
import { normalizeApiError } from '@/lib/api/errors';
import { useAuthStore } from '@/store/authStore';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDropdown } from '@/components/forms';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSModal,
  SMSTabs,
} from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import {
  useResourceDetailQuery,
  useResourceMaintenanceHistoryQuery,
  useResourceMutations,
  useResourceTypesSelectQuery,
} from '../hooks/useResources';
import type {
  MaintenanceMutationPayload,
  ResourceBranchRef,
  ResourceMaintenanceLogRecord,
  ResourceStatus,
  UpdateResourcePayload,
} from '../types';
import {
  BLOCK_REASON_META,
  MAINTENANCE_STATUS_META,
  MAINTENANCE_TYPE_META,
  RESOURCE_STATUS_META,
  RESOURCE_STATUS_OPTIONS,
  ResourceIcon,
  formatDateNice,
  formatTime12,
  toIsoDateString,
} from '../utils/resourceHelpers';
import { ResourceModal } from '../components/modals/ResourceModal';
import { ResourceBlockModal } from '../components/modals/ResourceBlockModal';
import { MaintenanceLogModal } from '../components/modals/MaintenanceLogModal';
import { RESOURCE_ALLOWED_ROLES } from './ResourcesWorkspaceScreen';

type ResourceDetailTabKey = 'maintenance' | 'blocks';

export interface ResourceDetailScreenProps {
  initialTab?: ResourceDetailTabKey;
}

export function ResourceDetailScreen({
  initialTab,
}: ResourceDetailScreenProps) {
  const router = useRouter();
  const theme = useSmsTheme();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  const user = useAuthStore((s) => s.user);
  const { can, isSuperAdmin } = usePermission();
  const { selectedOrganization, branches } = useBranch();

  const isOwner = hasRole(user, [OFFICIAL_ROLE_SLUGS.OWNER]);
  const isBranchManager = hasRole(user, [OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER]);

  const organizationId = isSuperAdmin
    ? selectedOrganization?.id || user?.organizationId
    : user?.organizationId;

  const canEdit = can('resource.edit');
  const canDelete = can('resource.delete');
  const canCreate = can('resource.create');
  const canManageMaintenance = isSuperAdmin || isOwner || isBranchManager;

  const [selectedTab, setSelectedTab] = useState<ResourceDetailTabKey>(
    initialTab || (canManageMaintenance ? 'maintenance' : 'blocks'),
  );
  const [editOpen, setEditOpen] = useState(false);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
  const [editingMaintenance, setEditingMaintenance] =
    useState<ResourceMaintenanceLogRecord | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [retireOpen, setRetireOpen] = useState(false);
  const [retireConflicts, setRetireConflicts] = useState<
    Record<string, unknown>[]
  >([]);
  const [reactivatePromptLog, setReactivatePromptLog] =
    useState<ResourceMaintenanceLogRecord | null>(null);

  const normalizedBranches: ResourceBranchRef[] = useMemo(
    () =>
      branches.map((b) => ({
        id: b.id,
        name: b.name,
        code: b.code,
        status: b.status,
      })),
    [branches],
  );

  const detailQuery = useResourceDetailQuery(organizationId, id);
  const typesQuery = useResourceTypesSelectQuery(organizationId);
  const maintHistoryQuery = useResourceMaintenanceHistoryQuery(
    organizationId,
    id,
    { limit: 25 },
    Boolean(canManageMaintenance && id),
  );
  const mutations = useResourceMutations(organizationId);

  const resource = detailQuery.data;
  const maintenanceLogs =
    maintHistoryQuery.data?.items || resource?.maintenanceLogs || [];
  const blockedTimes = resource?.blockedTimes || [];

  const tabs = useMemo(
    () => [
      ...(canManageMaintenance
        ? [
            {
              key: 'maintenance' as const,
              label: 'Maintenance History',
              badgeCount: maintenanceLogs.length,
            },
          ]
        : []),
      {
        key: 'blocks' as const,
        label: 'Blocked Windows',
        badgeCount: blockedTimes.length,
      },
    ],
    [blockedTimes.length, canManageMaintenance, maintenanceLogs.length],
  );

  const activeTab: ResourceDetailTabKey = tabs.some((t) => t.key === selectedTab)
    ? selectedTab
    : canManageMaintenance
      ? 'maintenance'
      : 'blocks';

  const handleStatusSelect = async (nextStatus: ResourceStatus) => {
    if (!resource || nextStatus === resource.status) return;
    if (nextStatus === 'retired') {
      setRetireConflicts([]);
      setRetireOpen(true);
      return;
    }
    await mutations.updateResourceStatus.mutateAsync({
      id: resource.id,
      dto: { status: nextStatus },
    });
  };

  const handleConfirmRetire = async () => {
    if (!resource) return;
    try {
      await mutations.updateResourceStatus.mutateAsync({
        id: resource.id,
        dto: { status: 'retired' },
      });
      setRetireOpen(false);
    } catch (err) {
      const details = normalizeApiError(err).details as
        | { affectedAppointments?: Record<string, unknown>[] }
        | undefined;
      setRetireConflicts(
        Array.isArray(details?.affectedAppointments)
          ? details.affectedAppointments
          : [],
      );
    }
  };

  const handleSaveMaintenance = async ({
    id: mId,
    dto,
  }: {
    id?: string;
    dto: MaintenanceMutationPayload;
  }) => {
    const res = mId
      ? await mutations.updateMaintenanceLog.mutateAsync({ id: mId, dto })
      : await mutations.createMaintenanceLog.mutateAsync(dto);

    if (res?.requiresReactivationConfirmation && res?.maintenanceLog) {
      setReactivatePromptLog(res.maintenanceLog);
    }
  };

  const handleCompleteMaintenance = async (
    log: ResourceMaintenanceLogRecord,
  ) => {
    const res = await mutations.updateMaintenanceStatus.mutateAsync({
      id: log.id,
      dto: {
        status: 'completed',
        endDate: log.endDate || toIsoDateString(new Date()),
      },
    });
    if (res?.requiresReactivationConfirmation) {
      setReactivatePromptLog(res.maintenanceLog || log);
    }
  };

  const statusMeta =
    RESOURCE_STATUS_META[resource?.status || 'active'] ||
    RESOURCE_STATUS_META.active;

  return (
    <RoutePermissionGate
      title="Resource Details"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: RESOURCE_ALLOWED_ROLES,
        requiredPermission: 'resource.view',
      }}
    >
      <SMSScreen
        scrollable
        keyboardAware
        header={
          <AppHeader
            testID="resource-detail-header"
            title={resource?.label ?? 'Resource Details'}
            subtitle={resource?.resourceType?.name ?? 'Physical station'}
            onBackPress={() => router.back()}
          />
        }
      >
        {detailQuery.isLoading ? (
          <SMSLoading label="Loading resource details..." />
        ) : detailQuery.isError || !resource ? (
          <SMSErrorState
            title="Resource Not Found"
            message={
              normalizeApiError(detailQuery.error).message ||
              'The requested resource could not be loaded.'
            }
            retryLabel="Retry"
            onRetry={() => void detailQuery.refetch()}
          />
        ) : (
          <View style={styles.content}>
            {/* Hero Summary Card */}
            <SMSCard variant="elevated" style={styles.card}>
              <View style={styles.heroTop}>
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: theme.colors.primarySoft,
                      borderRadius: theme.radius.xl,
                    },
                  ]}
                >
                  <ResourceIcon
                    iconKey={resource.resourceType?.iconKey}
                    category={resource.resourceType?.category}
                    size={26}
                    color={theme.colors.primary}
                  />
                </View>

                <View style={styles.flex1}>
                  <View style={styles.titleBadges}>
                    <SMSBadge
                      label={statusMeta.label}
                      variant={statusMeta.variant}
                      size="sm"
                    />
                    <SMSBadge
                      label={`Cap: ${resource.capacity}`}
                      variant="neutral"
                      size="sm"
                    />
                  </View>

                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.lg,
                      fontWeight: theme.typography.fontWeights.bold,
                      marginTop: 4,
                    }}
                  >
                    {resource.label}
                  </Text>

                  <View style={styles.metaRow}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      Type: {resource.resourceType?.name || '—'}
                    </Text>
                    <View style={styles.branchRow}>
                      <Building2 size={12} color={theme.colors.primary} />
                      <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                        {resource.branch?.name || '—'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {canEdit && resource.status !== 'retired' ? (
                <SMSDropdown<ResourceStatus>
                  testID="resource-detail-status-select"
                  label="Resource Status"
                  options={RESOURCE_STATUS_OPTIONS}
                  value={resource.status}
                  onChange={(val) => void handleStatusSelect(val)}
                />
              ) : null}

              <View style={styles.actionsWrap}>
                {canEdit && resource.status !== 'retired' ? (
                  <SMSButton
                    testID="resource-detail-edit-btn"
                    title="Edit"
                    variant="outline"
                    size="sm"
                    leftIcon={<Edit2 size={14} color={theme.colors.primary} />}
                    onPress={() => setEditOpen(true)}
                  />
                ) : null}

                {canCreate && resource.status !== 'retired' ? (
                  <SMSButton
                    testID="resource-detail-block-btn"
                    title="Block Time"
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      <CalendarOff size={14} color={theme.colors.primary} />
                    }
                    onPress={() => setBlockModalOpen(true)}
                  />
                ) : null}

                {canManageMaintenance && resource.status !== 'retired' ? (
                  <SMSButton
                    testID="resource-detail-maint-btn"
                    title="Log Maintenance"
                    variant="primary"
                    size="sm"
                    leftIcon={
                      <Wrench size={14} color={theme.colors.onPrimary} />
                    }
                    onPress={() => {
                      setEditingMaintenance(null);
                      setMaintenanceModalOpen(true);
                    }}
                  />
                ) : null}

                {canDelete ? (
                  <SMSButton
                    testID="resource-detail-delete-btn"
                    title="Delete"
                    variant="danger"
                    size="sm"
                    leftIcon={<Trash2 size={14} color="#FFFFFF" />}
                    onPress={() => setDeleteOpen(true)}
                  />
                ) : null}
              </View>

              {resource.notes ? (
                <View
                  style={[
                    styles.notesBox,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: theme.typography.fontSizes.xs,
                      lineHeight: 17,
                    }}
                  >
                    <Text style={{ fontWeight: '700' }}>Notes: </Text>
                    {resource.notes}
                  </Text>
                </View>
              ) : null}
            </SMSCard>

            {/* Detail Tabs */}
            <SMSTabs<ResourceDetailTabKey>
              testID="resource-detail-tabs"
              items={tabs}
              activeKey={activeTab}
              onChange={setSelectedTab}
            />

            {/* Maintenance History Tab */}
            {activeTab === 'maintenance' && canManageMaintenance ? (
              <SMSCard
                testID="resource-detail-maintenance-panel"
                variant="elevated"
                style={styles.card}
              >
                <View>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.md,
                      fontWeight: '700',
                    }}
                  >
                    Maintenance Timeline
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Total historical spend:{' '}
                    {Number(
                      maintHistoryQuery.data?.totalCost ??
                        resource.totalMaintenanceCost ??
                        0,
                    ).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </Text>
                </View>

                {maintenanceLogs.length === 0 ? (
                  <SMSEmptyState
                    title="No maintenance history recorded"
                    description="No maintenance events recorded for this resource yet."
                  />
                ) : (
                  <View style={styles.listStack}>
                    {maintenanceLogs.map((log) => {
                      const tm =
                        MAINTENANCE_TYPE_META[log.maintenanceType] ||
                        MAINTENANCE_TYPE_META.scheduled;
                      const sm =
                        MAINTENANCE_STATUS_META[log.status] ||
                        MAINTENANCE_STATUS_META.open;
                      return (
                        <View
                          key={log.id}
                          testID={`detail-maint-row-${log.id}`}
                          style={[
                            styles.itemCard,
                            {
                              backgroundColor: theme.colors.surface,
                              borderColor: theme.colors.borderSubtle,
                              borderRadius: theme.radius.lg,
                            },
                          ]}
                        >
                          <View style={styles.badgeRow}>
                            <SMSBadge
                              label={tm.label}
                              variant={tm.variant}
                              size="sm"
                            />
                            <SMSBadge
                              label={sm.label}
                              variant={sm.variant}
                              size="sm"
                            />
                          </View>

                          <Text
                            style={{
                              color: theme.colors.textMuted,
                              fontSize: 11,
                              fontFamily: 'monospace',
                            }}
                          >
                            {formatDateNice(log.startDate)} →{' '}
                            {log.endDate
                              ? formatDateNice(log.endDate)
                              : 'Ongoing'}
                          </Text>

                          <Text
                            style={{
                              color: theme.colors.textPrimary,
                              fontSize: theme.typography.fontSizes.xs,
                              fontWeight: '600',
                            }}
                          >
                            {log.reportedIssue || 'Routine maintenance entry'}
                          </Text>

                          <Text
                            style={{
                              color: theme.colors.textMuted,
                              fontSize: 11,
                            }}
                          >
                            Vendor: {log.vendorName || 'Internal'}
                            {log.costAmount !== null &&
                            log.costAmount !== undefined
                              ? ` • Cost: ${Number(log.costAmount).toFixed(2)}`
                              : ''}
                          </Text>

                          <View style={styles.rowBtns}>
                            {log.status !== 'completed' ? (
                              <SMSButton
                                testID={`detail-complete-maint-${log.id}`}
                                title="Complete"
                                variant="outline"
                                size="sm"
                                leftIcon={
                                  <CheckCircle2
                                    size={14}
                                    color={theme.colors.success}
                                  />
                                }
                                onPress={() =>
                                  void handleCompleteMaintenance(log)
                                }
                              />
                            ) : null}
                            <SMSButton
                              title="Edit"
                              variant="ghost"
                              size="sm"
                              leftIcon={
                                <Edit2 size={14} color={theme.colors.primary} />
                              }
                              onPress={() => {
                                setEditingMaintenance(log);
                                setMaintenanceModalOpen(true);
                              }}
                            />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </SMSCard>
            ) : null}

            {/* Blocked Windows Tab */}
            {activeTab === 'blocks' ? (
              <SMSCard
                testID="resource-detail-blocks-panel"
                variant="elevated"
                style={styles.card}
              >
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.md,
                    fontWeight: '700',
                  }}
                >
                  Scheduled Availability Blocks
                </Text>

                {blockedTimes.length === 0 ? (
                  <SMSEmptyState
                    title="No blocked windows"
                    description="No blocked windows scheduled for this resource."
                  />
                ) : (
                  <View style={styles.listStack}>
                    {blockedTimes.map((b) => {
                      const rm =
                        BLOCK_REASON_META[b.reasonCategory] ||
                        BLOCK_REASON_META.other;
                      const isOngoing = Boolean(
                        b.isRecurring && !b.recurrenceEndDate,
                      );
                      return (
                        <View
                          key={b.id}
                          testID={`detail-block-row-${b.id}`}
                          style={[
                            styles.itemCard,
                            {
                              backgroundColor: theme.colors.surface,
                              borderColor: theme.colors.borderSubtle,
                              borderRadius: theme.radius.lg,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              color: theme.colors.textPrimary,
                              fontSize: 12,
                              fontWeight: '700',
                              fontFamily: 'monospace',
                            }}
                          >
                            {formatDateNice(b.blockDate)} •{' '}
                            {formatTime12(b.startTime)} –{' '}
                            {formatTime12(b.endTime)}
                          </Text>

                          {b.note ? (
                            <Text
                              style={{
                                color: theme.colors.textMuted,
                                fontSize: 11,
                              }}
                            >
                              {b.note}
                            </Text>
                          ) : null}

                          <View style={styles.blockFooter}>
                            <View style={styles.badgeRow}>
                              <SMSBadge
                                label={rm.label}
                                variant={rm.variant}
                                size="sm"
                              />
                              {isOngoing ? (
                                <SMSBadge
                                  label="Ongoing — no end date set."
                                  variant="warning"
                                  size="sm"
                                />
                              ) : null}
                            </View>
                            {canDelete ? (
                              <SMSButton
                                testID={`detail-cancel-block-${b.id}`}
                                title="Cancel"
                                variant="ghost"
                                size="sm"
                                leftIcon={
                                  <Trash2
                                    size={14}
                                    color={theme.colors.danger}
                                  />
                                }
                                onPress={() =>
                                  void mutations.cancelResourceBlock.mutateAsync(
                                    b.id,
                                  )
                                }
                              />
                            ) : null}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </SMSCard>
            ) : null}
          </View>
        )}

        {/* Modals */}
        <ResourceModal
          visible={editOpen}
          onClose={() => setEditOpen(false)}
          onSubmit={(dto) =>
            mutations.updateResource.mutateAsync({
              id: resource!.id,
              dto: dto as UpdateResourcePayload,
            })
          }
          initialData={resource ?? null}
          resourceTypes={typesQuery.data?.items || []}
          branches={normalizedBranches}
          loading={mutations.updateResource.isPending}
        />

        {resource ? (
          <ResourceBlockModal
            visible={blockModalOpen}
            onClose={() => setBlockModalOpen(false)}
            onSubmit={({ dto }) =>
              mutations.createResourceBlock.mutateAsync(dto)
            }
            prefill={{
              resourceId: resource.id,
              branchId: resource.branchId,
            }}
            resources={[resource]}
            branches={normalizedBranches}
            currentBranchId={resource.branchId}
            loading={mutations.createResourceBlock.isPending}
          />
        ) : null}

        {resource ? (
          <MaintenanceLogModal
            visible={maintenanceModalOpen}
            onClose={() => {
              setMaintenanceModalOpen(false);
              setEditingMaintenance(null);
            }}
            onSubmit={handleSaveMaintenance}
            initialData={editingMaintenance}
            resources={[resource]}
            defaultResourceId={resource.id}
            loading={
              mutations.createMaintenanceLog.isPending ||
              mutations.updateMaintenanceLog.isPending
            }
          />
        ) : null}

        <SMSConfirmationDialog
          testID="detail-delete-resource-dialog"
          visible={deleteOpen}
          destructive
          loading={mutations.deleteResource.isPending}
          title="Delete Resource"
          message={`Delete "${resource?.label}"? Resources with historical bookings or active maintenance cannot be deleted.`}
          confirmLabel="Delete"
          onConfirm={async () => {
            if (!resource) return;
            await mutations.deleteResource.mutateAsync(resource.id);
            setDeleteOpen(false);
            router.replace('/(staff)/resources/instances' as never);
          }}
          onCancel={() => setDeleteOpen(false)}
        />

        <SMSModal
          testID="detail-retire-resource-modal"
          visible={retireOpen}
          onClose={() => {
            setRetireOpen(false);
            setRetireConflicts([]);
          }}
          title={`Retire "${resource?.label}"?`}
          footer={
            <View style={styles.footerRow}>
              <SMSButton
                title="Cancel"
                variant="outline"
                onPress={() => setRetireOpen(false)}
                style={styles.flex1}
              />
              <SMSButton
                testID="detail-confirm-retire-btn"
                title="Confirm Retire"
                variant="danger"
                loading={mutations.updateResourceStatus.isPending}
                onPress={() => void handleConfirmRetire()}
                style={styles.flex1}
              />
            </View>
          }
        >
          <View style={styles.retireBody}>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
              }}
            >
              Retiring permanently removes this resource from future bookings.
            </Text>
            {retireConflicts.length > 0 ? (
              <View
                style={[
                  styles.conflictBox,
                  {
                    backgroundColor: theme.colors.dangerSoft,
                    borderColor: theme.colors.danger,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <Text
                  style={{
                    color: theme.colors.danger,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  Future appointments must be reassigned first:
                </Text>
                {retireConflicts.map((c, idx) => (
                  <Text
                    key={idx}
                    style={{
                      color: theme.colors.danger,
                      fontSize: 11,
                      fontFamily: 'monospace',
                    }}
                  >
                    • {String(c.appointmentDate || '')}{' '}
                    {String(c.startTime || '')}–{String(c.endTime || '')}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        </SMSModal>

        <SMSConfirmationDialog
          testID="detail-reactivate-resource-dialog"
          visible={Boolean(reactivatePromptLog)}
          loading={mutations.updateMaintenanceStatus.isPending}
          title="Return Resource to Active?"
          message={`Maintenance for "${resource?.label}" is completed. Return this resource back to Active status for bookings?`}
          confirmLabel="Set Active"
          cancelLabel="Keep Under Maintenance"
          onConfirm={async () => {
            const target = reactivatePromptLog;
            setReactivatePromptLog(null);
            if (!target) return;
            await mutations.updateMaintenanceStatus.mutateAsync({
              id: target.id,
              dto: { status: 'completed', reactivateResource: true },
            });
          }}
          onCancel={() => setReactivatePromptLog(null)}
        />
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14 },
  flex1: { flex: 1 },
  card: { gap: 12 },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  iconBox: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  branchRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  notesBox: { padding: 10, borderWidth: 1 },
  listStack: { gap: 10 },
  itemCard: { padding: 12, borderWidth: 1, gap: 8 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  rowBtns: { flexDirection: 'row', gap: 8 },
  blockFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  footerRow: { flexDirection: 'row', gap: 12 },
  retireBody: { gap: 10 },
  conflictBox: { padding: 10, borderWidth: 1, gap: 4 },
});
