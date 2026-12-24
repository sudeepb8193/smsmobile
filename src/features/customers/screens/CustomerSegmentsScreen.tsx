import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Edit2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, useBranch, usePermission } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { AppHeader, SMSInfiniteList, SMSScreen } from '@/components/layout';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
  SMSInput,
  SMSModal,
  SMSTextarea,
} from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import {
  DEFAULT_CUSTOMER_PAGE_LIMIT,
  useCrmMutations,
  useCustomerBranchesLookup,
  useInfiniteCrmSegmentsList,
  useQuarantinedRefunds,
} from '../hooks/useCustomers';
import type {
  CrmSegmentRecord,
  QuarantinedRefundRecord,
  SegmentCondition,
  SegmentStatus,
  SegmentType,
} from '../types';
import {
  SEGMENT_FIELD_DEFINITIONS,
  summarizeSegmentAst,
} from '../utils/customerHelpers';

function defaultCondition(): SegmentCondition {
  return { field: 'totalSpendAmount', operator: 'gte', value: '5000' };
}

export function CustomerSegmentsScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { can, isSuperAdmin } = usePermission();
  const {
    organisations,
    selectedOrganization,
    setSelectedOrganization,
  } = useBranch();

  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? user?.organizationId ?? null
    : user?.organizationId ?? null;

  const canCreate = can('customer_crm.segments_create');
  const canUpdate = can('customer_crm.segments_update');
  const canDelete = can('customer_crm.segments_delete');
  const canRecalc = can('customer_crm.segments_recalculate');
  const canReconcile = can('customer_crm.metrics_reconcile');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const segmentsQuery = useInfiniteCrmSegmentsList(
    {
      search: debouncedSearch,
      segmentType: typeFilter,
      status: statusFilter,
      limit: DEFAULT_CUSTOMER_PAGE_LIMIT,
    },
    effectiveOrgId,
  );

  const quarantineQuery = useQuarantinedRefunds(
    { reviewStatus: 'pending_review', page: 1, limit: 10 },
    effectiveOrgId,
    Boolean(effectiveOrgId && canReconcile),
  );

  const branchesQuery = useCustomerBranchesLookup(effectiveOrgId);
  const branches = branchesQuery.data ?? [];
  const mutations = useCrmMutations(effectiveOrgId);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] =
    useState<CrmSegmentRecord | null>(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formType, setFormType] = useState<SegmentType>('dynamic_rule');
  const [formStatus, setFormStatus] = useState<SegmentStatus>('active');
  const [astLogic, setAstLogic] = useState<'AND' | 'OR'>('AND');
  const [conditions, setConditions] = useState<SegmentCondition[]>([
    defaultCondition(),
  ]);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<CrmSegmentRecord | null>(
    null,
  );
  const [resolveTarget, setResolveTarget] =
    useState<QuarantinedRefundRecord | null>(null);
  const [resolveAmount, setResolveAmount] = useState('');
  const [resolveNote, setResolveNote] = useState('');
  const [resolveErrors, setResolveErrors] = useState<Record<string, string>>(
    {},
  );

  const items = useMemo(
    () => segmentsQuery.data?.pages.flatMap((p) => p.items ?? []) ?? [],
    [segmentsQuery.data],
  );
  const totalCount =
    segmentsQuery.data?.pages?.[0]?.pagination?.totalRecords ?? items.length;
  const pendingQuarantine = quarantineQuery.data?.items ?? [];

  const openCreateModal = () => {
    setEditingSegment(null);
    setFormName('');
    setFormDesc('');
    setFormType('dynamic_rule');
    setFormStatus('active');
    setAstLogic('AND');
    setConditions([defaultCondition()]);
    setFormErrors({});
    setServerError('');
    setModalOpen(true);
  };

  const openEditModal = (seg: CrmSegmentRecord) => {
    setEditingSegment(seg);
    setFormName(seg.name || '');
    setFormDesc(seg.description || '');
    setFormType(seg.segmentType || 'manual');
    setFormStatus(seg.status || 'active');
    if (seg.ruleCriteria && Array.isArray(seg.ruleCriteria.conditions)) {
      setAstLogic(seg.ruleCriteria.logic || 'AND');
      setConditions(
        seg.ruleCriteria.conditions.map((c) => ({
          field: c.field || 'totalSpendAmount',
          operator: c.operator || 'gte',
          value: c.value !== undefined && c.value !== null ? String(c.value) : '',
        })),
      );
    } else {
      setAstLogic('AND');
      setConditions([defaultCondition()]);
    }
    setFormErrors({});
    setServerError('');
    setModalOpen(true);
  };

  const handleSaveSegment = async () => {
    setServerError('');
    const errs: Record<string, string> = {};
    if (formName.trim().length < 2) {
      errs.name = 'Segment name must be at least 2 characters';
    }
    if (formType === 'dynamic_rule') {
      if (conditions.length === 0 || conditions.length > 20) {
        errs.conditions = 'Dynamic segments require 1 to 20 conditions';
      } else {
        for (let i = 0; i < conditions.length; i += 1) {
          const c = conditions[i];
          if (!c || c.value === '' || c.value === null || c.value === undefined) {
            errs[`cond_${i}`] = 'Value required';
          }
        }
      }
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    const compiledRule =
      formType === 'dynamic_rule'
        ? {
            version: 1,
            logic: astLogic,
            conditions: conditions.map((c) => {
              const meta = SEGMENT_FIELD_DEFINITIONS.find(
                (f) => f.value === c.field,
              );
              let typedVal: string | number | boolean = c.value;
              if (meta?.kind === 'number' || meta?.kind === 'int') {
                typedVal = Number(c.value);
              } else if (meta?.kind === 'boolean') {
                typedVal = c.value === 'true' || c.value === true;
              }
              return { field: c.field, operator: c.operator, value: typedVal };
            }),
          }
        : undefined;

    try {
      if (editingSegment) {
        await mutations.updateSegment.mutateAsync({
          segmentId: editingSegment.id,
          payload: {
            ...(editingSegment.isSystemSegment
              ? {}
              : { name: formName.trim() }),
            description: formDesc.trim(),
            status: formStatus,
            ...(formType === 'dynamic_rule'
              ? { ruleCriteria: compiledRule }
              : {}),
          },
        });
      } else {
        await mutations.createSegment.mutateAsync({
          name: formName.trim(),
          description: formDesc.trim() || undefined,
          segmentType: formType,
          status: formStatus,
          ...(formType === 'dynamic_rule'
            ? { ruleCriteria: compiledRule }
            : {}),
        });
      }
      setModalOpen(false);
    } catch (err) {
      setServerError(normalizeApiError(err).message);
    }
  };

  const handleResolveSubmit = async () => {
    if (!resolveTarget) return;
    const errs: Record<string, string> = {};
    const amt = Number(resolveAmount);
    if (resolveAmount === '' || !Number.isFinite(amt) || amt < 0) {
      errs.amount = 'Enter a non-negative refund amount';
    }
    if (resolveNote.trim().length < 5) {
      errs.note = 'Audit note requires at least 5 characters';
    }
    if (Object.keys(errs).length > 0) {
      setResolveErrors(errs);
      return;
    }

    await mutations.resolveQuarantine.mutateAsync({
      quarantineId: resolveTarget.id,
      payload: {
        approvedRefundAmount: amt,
        resolutionNote: resolveNote.trim(),
      },
    });
    setResolveTarget(null);
    setResolveAmount('');
    setResolveNote('');
  };

  const listHeader = (
    <View style={styles.headerContent}>
      {pendingQuarantine.length > 0 && canReconcile ? (
        <SMSCard
          variant="outlined"
          style={{
            borderColor: theme.colors.warning,
            backgroundColor: theme.colors.warningSoft,
            gap: 8,
          }}
        >
          <View style={styles.rowGap}>
            <ShieldAlert size={16} color={theme.colors.warning} />
            <Text
              style={{
                color: theme.colors.warning,
                fontWeight: '700',
                fontSize: 12,
              }}
            >
              Pending M12 Refund Quarantine ({pendingQuarantine.length})
            </Text>
          </View>
          {pendingQuarantine.map((q) => (
            <View
              key={q.id}
              style={[
                styles.quarantineItem,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontWeight: '700',
                    fontSize: 12,
                  }}
                >
                  {q.purchase?.customer?.fullName} (
                  {q.purchase?.packageNameSnapshot})
                </Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  Issue: {q.detectedIssue} • Paid {q.purchase?.pricePaidAmount}
                </Text>
              </View>
              <SMSButton
                title="Resolve"
                size="sm"
                variant="outline"
                leftIcon={
                  <CheckCircle2 size={12} color={theme.colors.primary} />
                }
                onPress={() => {
                  setResolveTarget(q);
                  setResolveAmount('0');
                  setResolveNote('');
                  setResolveErrors({});
                }}
              />
            </View>
          ))}
        </SMSCard>
      ) : null}

      <View style={styles.kpiGrid}>
        <SMSCard variant="outlined" style={styles.kpiCard}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Active Segments
          </Text>
          <Text style={[styles.kpiValue, { color: theme.colors.textPrimary }]}>
            {totalCount}
          </Text>
        </SMSCard>
        <SMSCard variant="outlined" style={styles.kpiCard}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            System Segments
          </Text>
          <Text style={[styles.kpiValue, { color: theme.colors.info }]}>
            {items.filter((i) => i.isSystemSegment).length}
          </Text>
        </SMSCard>
        <SMSCard variant="outlined" style={styles.kpiCard}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Dynamic Segments
          </Text>
          <Text style={[styles.kpiValue, { color: theme.colors.primary }]}>
            {items.filter((i) => i.segmentType === 'dynamic_rule').length}
          </Text>
        </SMSCard>
        <SMSCard variant="outlined" style={styles.kpiCard}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Need Review
          </Text>
          <Text style={[styles.kpiValue, { color: theme.colors.warning }]}>
            {items.filter((i) => i.needsReview).length}
          </Text>
        </SMSCard>
      </View>

      <SMSCard variant="outlined" style={{ gap: 10 }}>
        <SMSSearchInput
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Search segments by name or description..."
        />
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <SMSDropdown
              label="Segment Type"
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: '', label: 'All Types' },
                { value: 'dynamic_rule', label: 'Dynamic Rules' },
                { value: 'manual', label: 'Manual List' },
              ]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <SMSDropdown
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </View>
        </View>
      </SMSCard>
    </View>
  );

  return (
    <RoutePermissionGate
      title="Customer Segments"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
        ],
        requiredPermission: 'customer_crm.segments_view',
      }}
    >
      <SMSScreen
        scrollable={false}
        padded={false}
        header={
          <AppHeader
            title="Customer Segments"
            subtitle="Dynamic rule audiences & curated lists"
            onBackPress={() => router.back()}
            rightAction={
              canCreate && effectiveOrgId ? (
                <SMSButton
                  testID="create-segment-header-button"
                  title="Create"
                  size="sm"
                  variant="secondary"
                  leftIcon={<Plus size={14} color={theme.colors.primary} />}
                  onPress={openCreateModal}
                />
              ) : undefined
            }
          />
        }
      >

        {isSuperAdmin && !effectiveOrgId ? (
          <View style={{ padding: 16 }}>
            <SMSCard variant="elevated" style={{ gap: 12 }}>
              <View style={styles.rowGap}>
                <Users size={18} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontWeight: '700',
                    fontSize: 15,
                  }}
                >
                  Select Salon Organization
                </Text>
              </View>
              <SMSDropdown
                label="Active Organization"
                required
                placeholder="Choose organization..."
                value=""
                options={organisations.map((o) => ({
                  value: o.id,
                  label: o.name,
                }))}
                onChange={(id) => {
                  const found = organisations.find((o) => o.id === id);
                  if (found) void setSelectedOrganization(found);
                }}
              />
            </SMSCard>
          </View>
        ) : (
          <SMSInfiniteList
            testID="segments-infinite-list"
            data={items}
            keyExtractor={(item) => item.id}
            listHeader={listHeader}
            renderItem={({ item: seg }) => (
              <SMSCard
                testID={`segment-card-${seg.id}`}
                variant="elevated"
                onPress={() =>
                  router.push({
                    pathname: '/(staff)/customers/segments/[segmentId]' as never,
                    params: { segmentId: seg.id },
                  } as never)
                }
                style={{ gap: 8 }}
              >
                <View style={styles.between}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontWeight: '700',
                      fontSize: 15,
                      flex: 1,
                    }}
                  >
                    {seg.name}
                  </Text>
                  <SMSBadge
                    label={seg.status === 'active' ? 'Active' : 'Inactive'}
                    variant={seg.status === 'active' ? 'success' : 'neutral'}
                    size="sm"
                  />
                </View>

                <Text
                  numberOfLines={2}
                  style={{ color: theme.colors.textMuted, fontSize: 12 }}
                >
                  {seg.description || summarizeSegmentAst(seg.ruleCriteria)}
                </Text>

                <View style={styles.badgeWrap}>
                  <SMSBadge
                    label={
                      seg.segmentType === 'dynamic_rule'
                        ? 'Dynamic Rules'
                        : 'Manual List'
                    }
                    variant={
                      seg.segmentType === 'dynamic_rule' ? 'info' : 'neutral'
                    }
                    size="sm"
                  />
                  {seg.isSystemSegment ? (
                    <SMSBadge label="System" variant="neutral" size="sm" />
                  ) : null}
                  {seg.needsReview ? (
                    <SMSBadge label="Needs Review" variant="warning" size="sm" />
                  ) : null}
                </View>

                <View style={styles.between}>
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    {seg.computedSize} total • {seg.marketableSize} opted in
                  </Text>

                  <View style={styles.rowGap}>
                    {canRecalc && seg.segmentType === 'dynamic_rule' ? (
                      <SMSButton
                        title="Recalc"
                        size="sm"
                        variant="outline"
                        leftIcon={
                          <RefreshCw size={12} color={theme.colors.primary} />
                        }
                        loading={mutations.recalculateSegment.isPending}
                        onPress={() =>
                          void mutations.recalculateSegment.mutateAsync(seg.id)
                        }
                      />
                    ) : null}
                    {canUpdate ? (
                      <SMSIconButton
                        accessibilityLabel={`Edit ${seg.name}`}
                        icon={<Edit2 size={15} color={theme.colors.textSecondary} />}
                        onPress={() => openEditModal(seg)}
                      />
                    ) : null}
                    {canDelete && !seg.isSystemSegment ? (
                      <SMSIconButton
                        accessibilityLabel={`Delete ${seg.name}`}
                        icon={<Trash2 size={15} color={theme.colors.danger} />}
                        onPress={() => setDeleteTarget(seg)}
                      />
                    ) : null}
                  </View>
                </View>
              </SMSCard>
            )}
            isLoading={segmentsQuery.isLoading}
            isError={segmentsQuery.isError}
            error={segmentsQuery.error}
            isRefetching={segmentsQuery.isRefetching}
            isFetchingNextPage={segmentsQuery.isFetchingNextPage}
            isFetchNextPageError={segmentsQuery.isFetchNextPageError}
            hasNextPage={Boolean(segmentsQuery.hasNextPage)}
            totalCount={totalCount}
            onLoadMore={() => {
              if (
                segmentsQuery.hasNextPage &&
                !segmentsQuery.isFetchingNextPage
              ) {
                void segmentsQuery.fetchNextPage();
              }
            }}
            onRefresh={() => void segmentsQuery.refetch()}
            onRetryNextPage={() => void segmentsQuery.fetchNextPage()}
            emptyTitle="No Customer Segments Configured"
            emptyDescription="Create a dynamic rule audience or manual outreach list."
            emptyActionLabel={canCreate ? 'Create Segment' : undefined}
            onEmptyAction={canCreate ? openCreateModal : undefined}
          />
        )}

        <SMSModal
          visible={modalOpen}
          onClose={() => setModalOpen(false)}
          title={
            editingSegment
              ? `Edit Segment: ${editingSegment.name}`
              : 'Create Customer Segment'
          }
          footer={
            <View style={styles.modalFooter}>
              <SMSButton
                title="Cancel"
                variant="outline"
                onPress={() => setModalOpen(false)}
                style={styles.modalBtn}
              />
              <SMSButton
                title={editingSegment ? 'Save Changes' : 'Create Segment'}
                loading={
                  mutations.createSegment.isPending ||
                  mutations.updateSegment.isPending
                }
                onPress={() => void handleSaveSegment()}
                style={styles.modalBtn}
              />
            </View>
          }
        >
          <View style={{ gap: 12 }}>
            {serverError ? (
              <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
                {serverError}
              </Text>
            ) : null}

            <SMSInput
              label="Segment Name"
              required
              editable={!editingSegment?.isSystemSegment}
              maxLength={120}
              placeholder="e.g., Festive Package VIPs"
              value={formName}
              error={formErrors.name}
              onChangeText={(t) => {
                setFormName(t);
                setFormErrors((p) => ({ ...p, name: '' }));
              }}
            />

            <SMSDropdown
              label="Status"
              value={formStatus}
              onChange={(v) => setFormStatus((v || 'active') as SegmentStatus)}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />

            <SMSTextarea
              label="Description"
              maxLength={255}
              placeholder="Describe who belongs in this audience..."
              value={formDesc}
              onChangeText={setFormDesc}
            />

            {!editingSegment ? (
              <SMSDropdown
                label="Segment Type"
                value={formType}
                onChange={(v) => {
                  setFormType((v || 'dynamic_rule') as SegmentType);
                  setFormErrors({});
                }}
                options={[
                  {
                    value: 'dynamic_rule',
                    label: 'Dynamic Rule-Based (Auto-Calculated)',
                  },
                  { value: 'manual', label: 'Manual Curated Customer List' },
                ]}
              />
            ) : null}

            {formType === 'dynamic_rule' ? (
              <View
                style={[
                  styles.ruleBuilderBox,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontWeight: '700',
                    fontSize: 13,
                  }}
                >
                  Plain-Language Condition Builder
                </Text>

                <SMSDropdown
                  label="Match Logic"
                  value={astLogic}
                  onChange={(v) => setAstLogic((v || 'AND') as 'AND' | 'OR')}
                  options={[
                    { value: 'AND', label: 'Match ALL conditions (AND)' },
                    { value: 'OR', label: 'Match ANY condition (OR)' },
                  ]}
                />

                {formErrors.conditions ? (
                  <Text style={{ color: theme.colors.danger, fontSize: 11 }}>
                    {formErrors.conditions}
                  </Text>
                ) : null}

                {conditions.map((cond, idx) => {
                  const meta =
                    SEGMENT_FIELD_DEFINITIONS.find(
                      (f) => f.value === cond.field,
                    ) || SEGMENT_FIELD_DEFINITIONS[0];

                  return (
                    <SMSCard
                      key={String(idx)}
                      variant="outlined"
                      style={{ gap: 8 }}
                    >
                      <View style={styles.between}>
                        <Text
                          style={{
                            color: theme.colors.textMuted,
                            fontSize: 11,
                            fontWeight: '700',
                          }}
                        >
                          Condition {idx + 1}
                        </Text>
                        {conditions.length > 1 ? (
                          <SMSIconButton
                            accessibilityLabel={`Remove condition ${idx + 1}`}
                            icon={<Trash2 size={14} color={theme.colors.danger} />}
                            onPress={() =>
                              setConditions((prev) =>
                                prev.filter((_, i) => i !== idx),
                              )
                            }
                          />
                        ) : null}
                      </View>

                      <SMSDropdown
                        label="Field"
                        value={cond.field}
                        options={SEGMENT_FIELD_DEFINITIONS.map((f) => ({
                          value: f.value,
                          label: f.label,
                        }))}
                        onChange={(nextField) => {
                          const nextMeta =
                            SEGMENT_FIELD_DEFINITIONS.find(
                              (f) => f.value === nextField,
                            ) || SEGMENT_FIELD_DEFINITIONS[0];
                          setConditions((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    field: nextField,
                                    operator: nextMeta.operators[0].value,
                                    value:
                                      nextMeta.kind === 'boolean'
                                        ? 'true'
                                        : nextMeta.kind === 'status'
                                          ? 'active'
                                          : '',
                                  }
                                : row,
                            ),
                          );
                        }}
                      />

                      <SMSDropdown
                        label="Operator"
                        value={cond.operator}
                        options={meta.operators.map((op) => ({
                          value: op.value,
                          label: op.label,
                        }))}
                        onChange={(op) =>
                          setConditions((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, operator: op } : row,
                            ),
                          )
                        }
                      />

                      {meta.kind === 'boolean' ? (
                        <SMSDropdown
                          label="Value"
                          required
                          value={String(cond.value)}
                          error={formErrors[`cond_${idx}`]}
                          options={[
                            { value: 'true', label: 'Yes (True)' },
                            { value: 'false', label: 'No (False)' },
                          ]}
                          onChange={(val) =>
                            setConditions((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, value: val } : row,
                              ),
                            )
                          }
                        />
                      ) : meta.kind === 'status' ? (
                        <SMSDropdown
                          label="Status Value"
                          required
                          value={String(cond.value)}
                          error={formErrors[`cond_${idx}`]}
                          options={[
                            { value: 'active', label: 'Active' },
                            { value: 'inactive', label: 'Inactive' },
                            { value: 'blocked', label: 'Blocked' },
                            {
                              value: 'do_not_contact',
                              label: 'Do Not Contact',
                            },
                          ]}
                          onChange={(val) =>
                            setConditions((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, value: val } : row,
                              ),
                            )
                          }
                        />
                      ) : meta.kind === 'branch' ? (
                        <SMSDropdown
                          label="Branch"
                          required
                          placeholder="Choose branch..."
                          value={String(cond.value)}
                          error={formErrors[`cond_${idx}`]}
                          options={branches.map((b) => ({
                            value: b.id,
                            label: b.name,
                          }))}
                          onChange={(val) =>
                            setConditions((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, value: val } : row,
                              ),
                            )
                          }
                        />
                      ) : (
                        <SMSInput
                          label="Value"
                          required
                          keyboardType={
                            meta.kind === 'number' || meta.kind === 'int'
                              ? 'numeric'
                              : 'default'
                          }
                          maxLength={50}
                          placeholder="Enter value..."
                          value={String(cond.value)}
                          error={formErrors[`cond_${idx}`]}
                          onChangeText={(v) => {
                            setConditions((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, value: v } : row,
                              ),
                            );
                            setFormErrors((p) => ({
                              ...p,
                              [`cond_${idx}`]: '',
                            }));
                          }}
                        />
                      )}
                    </SMSCard>
                  );
                })}

                {conditions.length < 20 ? (
                  <SMSButton
                    title={`Add Condition (${conditions.length}/20)`}
                    size="sm"
                    variant="outline"
                    leftIcon={<Plus size={14} color={theme.colors.primary} />}
                    onPress={() =>
                      setConditions((prev) => [...prev, defaultCondition()])
                    }
                  />
                ) : null}
              </View>
            ) : null}
          </View>
        </SMSModal>

        <SMSConfirmationDialog
          visible={Boolean(deleteTarget)}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            if (!deleteTarget) return;
            void mutations.deleteSegment
              .mutateAsync(deleteTarget.id)
              .then(() => setDeleteTarget(null));
          }}
          title="Delete Custom Segment"
          message={`Soft-delete "${deleteTarget?.name ?? ''}"? Existing snapshots will be cleared while preserving audit history.`}
          confirmLabel="Delete Segment"
          destructive
          loading={mutations.deleteSegment.isPending}
        />

        <SMSModal
          visible={Boolean(resolveTarget)}
          onClose={() => setResolveTarget(null)}
          title="Resolve Quarantined M12 Refund"
          footer={
            <View style={styles.modalFooter}>
              <SMSButton
                title="Cancel"
                variant="outline"
                onPress={() => setResolveTarget(null)}
                style={styles.modalBtn}
              />
              <SMSButton
                title="Confirm Resolution"
                loading={mutations.resolveQuarantine.isPending}
                onPress={() => void handleResolveSubmit()}
                style={styles.modalBtn}
              />
            </View>
          }
        >
          <View style={{ gap: 12 }}>
            <SMSCard variant="outlined" style={{ gap: 4 }}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                {resolveTarget?.purchase?.packageNameSnapshot}
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Paid Amount: {resolveTarget?.purchase?.pricePaidAmount}
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Issue: {resolveTarget?.detectedIssue}
              </Text>
            </SMSCard>
            <SMSInput
              label="Verified Refund Amount"
              required
              keyboardType="decimal-pad"
              value={resolveAmount}
              error={resolveErrors.amount}
              onChangeText={(t) => {
                setResolveAmount(t);
                setResolveErrors((p) => ({ ...p, amount: '' }));
              }}
            />
            <SMSTextarea
              label="Owner Resolution Note"
              required
              maxLength={500}
              placeholder="Document audit verification source..."
              value={resolveNote}
              error={resolveErrors.note}
              onChangeText={(t) => {
                setResolveNote(t);
                setResolveErrors((p) => ({ ...p, note: '' }));
              }}
            />
          </View>
        </SMSModal>
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  headerContent: { gap: 12, marginBottom: 4 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiCard: { width: '48%', padding: 10, gap: 4 },
  kpiValue: { fontSize: 18, fontWeight: '800' },
  quarantineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    padding: 10,
  },
  row: { flexDirection: 'row', gap: 8 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  ruleBuilderBox: { borderWidth: 1, padding: 12, gap: 10 },
  modalFooter: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1 },
});
