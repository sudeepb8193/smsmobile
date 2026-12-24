import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  Archive,
  Building2,
  CalendarPlus,
  CheckCircle2,
  Edit,
  ExternalLink,
  Mail,
  Phone,
  RotateCcw,
  Sparkles,
  UserCheck,
  UserPlus,
  XCircle,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, useBranch, usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { normalizeApiError } from '@/lib/api/errors';
import { AppHeader, SMSScreen } from '@/components/layout';
import {
  SMSAvatar,
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSTabs,
} from '@/components/ui';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import { RoutePermissionGate } from '@/features/auth';
import { useLeadDetail, useLeadMutations } from '../hooks/useLeads';
import type { LeadDetailTab, LeadPermissions } from '../types';
import {
  formatLeadDateTime,
  getFollowUpOutcomeLabel,
  getFollowUpTypeLabel,
  getLeadSourceLabel,
  getLeadStatusMeta,
  getLostReasonLabel,
} from '../utils/leadConstants';
import {
  LeadAttentionBadges,
  LeadSourceBadge,
  LeadStatusBadge,
  StaffAssigneeAvatar,
} from '../components/LeadBadges';
import { QuickCaptureLeadModal } from '../components/QuickCaptureLeadModal';
import { AssignLeadModal } from '../components/AssignLeadModal';
import { LogFollowUpModal } from '../components/LogFollowUpModal';
import { ConvertLeadModal } from '../components/ConvertLeadModal';
import { MarkLostModal, ReopenLeadModal } from '../components/MarkLostModal';

const LEAD_ALLOWED_ROLES = [
  OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
  OFFICIAL_ROLE_SLUGS.OWNER,
  OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
  OFFICIAL_ROLE_SLUGS.FRONT_DESK,
  OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
];

export function LeadDetailsScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { activeOrganization } = useAuth();
  const { selectedOrganization } = useBranch();
  const { can } = usePermission();

  const effectiveOrgId =
    selectedOrganization?.id ?? activeOrganization?.id ?? null;

  const permissions = useMemo<LeadPermissions>(
    () => ({
      canView: can('leads.view'),
      canCreate: can('leads.create'),
      canUpdate: can('leads.update'),
      canDelete: can('leads.delete'),
      canAssign: can('leads.assign'),
      canBulkAssign: can('leads.bulk_assign'),
      canFollowUp: can('leads.followup'),
      canConvert: can('leads.convert'),
      canMarkLost: can('leads.mark_lost') || can('leads.update'),
      canReopen: can('leads.reopen') || can('leads.update'),
      canManage: can('leads.manage'),
    }),
    [can],
  );

  const [activeTab, setActiveTab] = useState<LeadDetailTab>('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [lostOpen, setLostOpen] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);

  const {
    data: lead,
    isLoading,
    isError,
    error,
    refetch,
  } = useLeadDetail(id, effectiveOrgId);

  const { transitionStatus, deleteLead } = useLeadMutations(effectiveOrgId);

  const openCustomer = (customerId: string) => {
    router.push({
      pathname: '/(staff)/customers/[id]',
      params: { id: customerId },
    });
  };

  const handleArchive = async () => {
    if (!lead) return;
    try {
      await deleteLead.mutateAsync(lead.id);
      setArchiveConfirmOpen(false);
      router.back();
    } catch {
      // Handled via useLeadMutations toast
    }
  };

  const isTerminal =
    lead?.status === 'converted' || lead?.status === 'lost';
  const stageTransitions = (lead?.permittedTransitions ?? []).filter(
    (status) => status !== 'converted' && status !== 'lost',
  );

  const exactMatches = lead?.customerMatches?.exactMatches ?? [];
  const fuzzyMatches = lead?.customerMatches?.fuzzyPhoneWarnings ?? [];

  const detailTabs = [
    { key: 'overview' as const, label: 'Overview' },
    {
      key: 'followups' as const,
      label: 'Follow-ups',
      badgeCount: lead?.leadFollowUps?.length ?? 0,
    },
    {
      key: 'assignments' as const,
      label: 'Assignments',
      badgeCount: lead?.leadAssignments?.length ?? 0,
    },
    {
      key: 'status-history' as const,
      label: 'Status Log',
      badgeCount: lead?.leadStatusLogs?.length ?? 0,
    },
  ];

  const convertedCustomerId =
    lead?.convertedCustomerId ?? lead?.conversion?.customer?.id;

  return (
    <RoutePermissionGate
      title="Lead Details"
      policy={{
        allowedRoles: LEAD_ALLOWED_ROLES,
        requiredPermission: 'leads.view',
      }}
    >
      <SMSScreen
        scrollable
        header={
          <AppHeader
            title={lead?.fullName ?? 'Lead Details'}
            subtitle={
              lead
                ? `${getLeadSourceLabel(lead.leadSource)}${
                    lead.branch?.name ? ` · ${lead.branch.name}` : ''
                  }`
                : undefined
            }
            rightAction={
              lead && permissions.canUpdate && !isTerminal ? (
                <SMSButton
                  title="Edit"
                  size="sm"
                  variant="secondary"
                  leftIcon={<Edit size={15} color={theme.colors.primary} />}
                  onPress={() => setEditOpen(true)}
                  testID="lead-detail-edit-header"
                />
              ) : undefined
            }
          />
        }
      >
        {isLoading ? (
          <SMSLoading label="Loading lead details..." />
        ) : isError || !lead ? (
          <SMSErrorState
            title="Unable to load lead"
            message={normalizeApiError(error).message}
            onRetry={() => void refetch()}
          />
        ) : (
          <View style={styles.container} testID="lead-details-screen">
            {lead.needsReassignment ? (
              <SMSCard
                variant="outlined"
                style={[
                  styles.bannerCard,
                  {
                    backgroundColor: theme.colors.dangerSoft,
                    borderColor: theme.colors.danger,
                  },
                ]}
              >
                <View style={styles.bannerRow}>
                  <AlertTriangle size={18} color={theme.colors.danger} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: theme.colors.danger,
                        fontWeight: '700',
                        fontSize: 13,
                      }}
                    >
                      Needs Staff Reassignment
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: 12,
                      }}
                    >
                      Previous owner is no longer active. Assign a new staff
                      member to resume outreach.
                    </Text>
                  </View>
                </View>
              </SMSCard>
            ) : null}

            {lead.needsContactInfo ? (
              <SMSCard
                variant="outlined"
                style={[
                  styles.bannerCard,
                  {
                    backgroundColor: theme.colors.warningSoft,
                    borderColor: theme.colors.warning,
                  },
                ]}
              >
                <View style={styles.bannerRow}>
                  <AlertTriangle size={18} color={theme.colors.warning} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: theme.colors.warning,
                        fontWeight: '700',
                        fontSize: 13,
                      }}
                    >
                      Missing Contact Information
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: 12,
                      }}
                    >
                      {lead.contactValidationNote ||
                        'Add a valid phone number or email before converting.'}
                    </Text>
                  </View>
                </View>
              </SMSCard>
            ) : null}

            {!isTerminal && (exactMatches.length > 0 || fuzzyMatches.length > 0) ? (
              <SMSCard
                variant="outlined"
                style={[
                  styles.bannerCard,
                  {
                    backgroundColor: theme.colors.infoSoft,
                    borderColor: theme.colors.info,
                  },
                ]}
              >
                <View style={styles.bannerRow}>
                  <UserCheck size={18} color={theme.colors.info} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={{
                        color: theme.colors.info,
                        fontWeight: '700',
                        fontSize: 13,
                      }}
                    >
                      Existing Customer Match Detected
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: 12,
                      }}
                    >
                      {exactMatches[0]
                        ? `Matches ${exactMatches[0].fullName} (${exactMatches[0].customerCode}).`
                        : fuzzyMatches[0]
                          ? `Similar phone to ${fuzzyMatches[0].fullName} (${fuzzyMatches[0].customerCode}).`
                          : ''}
                    </Text>
                  </View>
                  {permissions.canConvert ? (
                    <SMSButton
                      title="Link"
                      size="sm"
                      variant="outline"
                      onPress={() => setConvertOpen(true)}
                    />
                  ) : null}
                </View>
              </SMSCard>
            ) : null}

            <SMSCard variant="elevated" style={styles.heroCard}>
              <View style={styles.heroTop}>
                <SMSAvatar name={lead.fullName} size="lg" goldRing />
                <View style={{ flex: 1, gap: 6 }}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontWeight: '800',
                      fontSize: 18,
                    }}
                  >
                    {lead.fullName}
                  </Text>
                  <View style={styles.badgeWrap}>
                    <LeadStatusBadge status={lead.status} />
                    <LeadSourceBadge
                      source={lead.leadSource}
                      detail={lead.sourceDetail}
                    />
                  </View>
                  <LeadAttentionBadges lead={lead} />
                </View>
              </View>

              <View
                style={[
                  styles.assigneeStrip,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                  Owner:
                </Text>
                <StaffAssigneeAvatar
                  staff={lead.activeAssignment?.staff}
                  isCrossBranch={lead.activeAssignment?.isCrossBranch}
                />
              </View>

              <View style={styles.actionsWrap}>
                {permissions.canFollowUp && !isTerminal ? (
                  <SMSButton
                    title="Log Follow-up"
                    size="sm"
                    leftIcon={<CalendarPlus size={14} color="#FFFFFF" />}
                    onPress={() => setFollowUpOpen(true)}
                    testID="lead-detail-followup-btn"
                  />
                ) : null}

                {permissions.canConvert && !isTerminal ? (
                  <SMSButton
                    title="Convert"
                    size="sm"
                    variant="secondary"
                    leftIcon={
                      <Sparkles size={14} color={theme.colors.primary} />
                    }
                    onPress={() => setConvertOpen(true)}
                    testID="lead-detail-convert-btn"
                  />
                ) : null}

                {permissions.canUpdate &&
                  stageTransitions.map((nextStatus) => (
                    <SMSButton
                      key={nextStatus}
                      title={`Mark ${getLeadStatusMeta(nextStatus).label}`}
                      size="sm"
                      variant="outline"
                      loading={transitionStatus.isPending}
                      onPress={() => {
                        void transitionStatus.mutateAsync({
                          id: lead.id,
                          toStatus: nextStatus,
                        });
                      }}
                    />
                  ))}

                {permissions.canAssign && lead.status !== 'converted' ? (
                  <SMSButton
                    title={lead.activeAssignment ? 'Reassign' : 'Assign'}
                    size="sm"
                    variant="outline"
                    leftIcon={
                      <UserPlus size={14} color={theme.colors.textPrimary} />
                    }
                    onPress={() => setAssignOpen(true)}
                    testID="lead-detail-assign-btn"
                  />
                ) : null}

                {permissions.canMarkLost && !isTerminal ? (
                  <SMSButton
                    title="Mark Lost"
                    size="sm"
                    variant="outline"
                    leftIcon={<XCircle size={14} color={theme.colors.danger} />}
                    onPress={() => setLostOpen(true)}
                    testID="lead-detail-lost-btn"
                  />
                ) : null}

                {permissions.canReopen && lead.status === 'lost' ? (
                  <SMSButton
                    title="Reopen Lead"
                    size="sm"
                    variant="outline"
                    leftIcon={
                      <RotateCcw size={14} color={theme.colors.warning} />
                    }
                    onPress={() => setReopenOpen(true)}
                    testID="lead-detail-reopen-btn"
                  />
                ) : null}

                {permissions.canDelete ? (
                  <SMSButton
                    title="Archive"
                    size="sm"
                    variant="danger"
                    leftIcon={<Archive size={14} color="#FFFFFF" />}
                    onPress={() => setArchiveConfirmOpen(true)}
                    testID="lead-detail-archive-btn"
                  />
                ) : null}
              </View>
            </SMSCard>

            {lead.status === 'converted' && convertedCustomerId ? (
              <SMSCard
                variant="outlined"
                style={[
                  styles.bannerCard,
                  {
                    backgroundColor: theme.colors.successSoft,
                    borderColor: theme.colors.success,
                  },
                ]}
              >
                <View style={styles.bannerRow}>
                  <CheckCircle2 size={18} color={theme.colors.success} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={{
                        color: theme.colors.success,
                        fontWeight: '700',
                        fontSize: 13,
                      }}
                    >
                      Converted to Customer
                      {lead.conversion?.customer?.fullName
                        ? `: ${lead.conversion.customer.fullName}`
                        : ''}
                    </Text>
                    {lead.conversion?.convertedAt ? (
                      <Text
                        style={{
                          color: theme.colors.textSecondary,
                          fontSize: 11,
                        }}
                      >
                        Converted {formatLeadDateTime(lead.conversion.convertedAt)}
                      </Text>
                    ) : null}
                  </View>
                  <SMSButton
                    title="Open Profile"
                    size="sm"
                    onPress={() => openCustomer(convertedCustomerId)}
                    rightIcon={<ExternalLink size={13} color="#FFFFFF" />}
                    testID="lead-open-converted-customer"
                  />
                </View>
              </SMSCard>
            ) : null}

            {lead.status === 'lost' && lead.lostReason ? (
              <SMSCard
                variant="outlined"
                style={[
                  styles.bannerCard,
                  {
                    backgroundColor: theme.colors.dangerSoft,
                    borderColor: theme.colors.danger,
                  },
                ]}
              >
                <Text
                  style={{
                    color: theme.colors.danger,
                    fontWeight: '700',
                    fontSize: 13,
                  }}
                >
                  Lost Reason: {getLostReasonLabel(lead.lostReason.category)}
                </Text>
                {lead.lostReason.notes ? (
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                    {lead.lostReason.notes}
                  </Text>
                ) : null}
              </SMSCard>
            ) : null}

            <SMSTabs<LeadDetailTab>
              scrollable
              items={detailTabs}
              activeKey={activeTab}
              onChange={setActiveTab}
            />

            {activeTab === 'overview' ? (
              <SMSCard variant="elevated" style={styles.sectionCard}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontWeight: '700',
                    fontSize: 15,
                  }}
                >
                  Overview & Contact
                </Text>
                <DetailLine
                  icon={<Phone size={15} color={theme.colors.primary} />}
                  label="Phone"
                  value={
                    lead.phoneNumber
                      ? `${lead.phoneCountryCode ? `${lead.phoneCountryCode} ` : ''}${lead.phoneNumber}`
                      : 'Not provided'
                  }
                />
                <DetailLine
                  icon={<Mail size={15} color={theme.colors.primary} />}
                  label="Email"
                  value={lead.email || 'Not provided'}
                />
                <DetailLine
                  icon={<Building2 size={15} color={theme.colors.primary} />}
                  label="Branch"
                  value={
                    lead.branch
                      ? `${lead.branch.name}${
                          lead.branch.code ? ` (${lead.branch.code})` : ''
                        }`
                      : 'Organization-wide / Unspecified'
                  }
                />
                <DetailLine
                  icon={<Sparkles size={15} color={theme.colors.primary} />}
                  label="Interested Service"
                  value={lead.interestedService?.name || 'Not specified'}
                />
                <DetailLine
                  label="Next Scheduled Follow-up"
                  value={
                    lead.nextFollowUpAt
                      ? formatLeadDateTime(lead.nextFollowUpAt)
                      : 'None scheduled'
                  }
                />
                <DetailLine
                  label="Captured By"
                  value={`${lead.createdBy?.displayName ?? 'System'} on ${formatLeadDateTime(lead.createdAt)}`}
                />
              </SMSCard>
            ) : null}

            {activeTab === 'followups' ? (
              <View style={{ gap: 10 }}>
                {(lead.leadFollowUps ?? []).length === 0 ? (
                  <SMSCard variant="outlined" style={styles.sectionCard}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>
                      No follow-ups logged yet.
                    </Text>
                  </SMSCard>
                ) : (
                  (lead.leadFollowUps ?? []).map((item) => (
                    <SMSCard
                      key={item.id}
                      variant="elevated"
                      style={styles.timelineCard}
                    >
                      <View style={styles.timelineTop}>
                        <SMSBadge
                          label={getFollowUpTypeLabel(item.followUpType)}
                          variant="primary"
                          size="sm"
                        />
                        <SMSBadge
                          label={getFollowUpOutcomeLabel(item.outcome)}
                          variant={
                            item.outcome === 'converted'
                              ? 'success'
                              : item.outcome === 'not_interested'
                                ? 'danger'
                                : 'info'
                          }
                          size="sm"
                        />
                      </View>
                      {item.notes ? (
                        <Text
                          style={{
                            color: theme.colors.textPrimary,
                            fontSize: 13,
                          }}
                        >
                          {item.notes}
                        </Text>
                      ) : null}
                      <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                        By {item.performedBy?.displayName ?? 'Staff'} ·{' '}
                        {formatLeadDateTime(item.performedAt)}
                      </Text>
                      {item.nextFollowUpAt ? (
                        <Text
                          style={{
                            color: theme.colors.primary,
                            fontSize: 11,
                            fontWeight: '600',
                          }}
                        >
                          Next scheduled: {formatLeadDateTime(item.nextFollowUpAt)}
                        </Text>
                      ) : null}
                    </SMSCard>
                  ))
                )}
              </View>
            ) : null}

            {activeTab === 'assignments' ? (
              <View style={{ gap: 10 }}>
                {(lead.leadAssignments ?? []).length === 0 ? (
                  <SMSCard variant="outlined" style={styles.sectionCard}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>
                      No assignment history recorded yet.
                    </Text>
                  </SMSCard>
                ) : (
                  (lead.leadAssignments ?? []).map((a) => (
                    <SMSCard
                      key={a.id}
                      variant="elevated"
                      style={styles.timelineCard}
                    >
                      <View style={styles.timelineTop}>
                        <StaffAssigneeAvatar
                          staff={a.staff}
                          isCrossBranch={a.isCrossBranch}
                        />
                        <SMSBadge
                          label={a.isActive ? 'Active' : 'Previous'}
                          variant={a.isActive ? 'success' : 'neutral'}
                          size="sm"
                        />
                      </View>
                      <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                        Assigned {formatLeadDateTime(a.assignedAt)}
                        {a.assignedBy?.displayName
                          ? ` by ${a.assignedBy.displayName}`
                          : ''}
                      </Text>
                      {a.unassignedAt ? (
                        <Text
                          style={{ color: theme.colors.textMuted, fontSize: 11 }}
                        >
                          Unassigned {formatLeadDateTime(a.unassignedAt)}
                          {a.unassignedReason ? ` (${a.unassignedReason})` : ''}
                        </Text>
                      ) : null}
                    </SMSCard>
                  ))
                )}
              </View>
            ) : null}

            {activeTab === 'status-history' ? (
              <View style={{ gap: 10 }}>
                {(lead.leadStatusLogs ?? []).length === 0 ? (
                  <SMSCard variant="outlined" style={styles.sectionCard}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>
                      No status transitions recorded.
                    </Text>
                  </SMSCard>
                ) : (
                  (lead.leadStatusLogs ?? []).map((log) => (
                    <SMSCard
                      key={log.id}
                      variant="elevated"
                      style={styles.timelineCard}
                    >
                      <View style={styles.timelineTop}>
                        <Text
                          style={{
                            color: theme.colors.textPrimary,
                            fontWeight: '700',
                            fontSize: 13,
                          }}
                        >
                          {log.fromStatus
                            ? `${getLeadStatusMeta(log.fromStatus).label} → `
                            : ''}
                          {getLeadStatusMeta(log.toStatus).label}
                        </Text>
                        <Text
                          style={{ color: theme.colors.textMuted, fontSize: 11 }}
                        >
                          {formatLeadDateTime(log.changedAt)}
                        </Text>
                      </View>
                      {log.lostReasonCategory ? (
                        <Text
                          style={{ color: theme.colors.danger, fontSize: 12 }}
                        >
                          Reason: {getLostReasonLabel(log.lostReasonCategory)}
                          {log.lostReasonNotes
                            ? ` — ${log.lostReasonNotes}`
                            : ''}
                        </Text>
                      ) : null}
                      {log.convertedCustomer ? (
                        <Text
                          style={{ color: theme.colors.success, fontSize: 12 }}
                        >
                          Customer: {log.convertedCustomer.fullName} (
                          {log.convertedCustomer.customerCode})
                        </Text>
                      ) : null}
                      <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                        By {log.changedBy?.displayName ?? 'System'}
                      </Text>
                    </SMSCard>
                  ))
                )}
              </View>
            ) : null}
          </View>
        )}

        <QuickCaptureLeadModal
          visible={editOpen}
          onClose={() => setEditOpen(false)}
          orgId={effectiveOrgId}
          leadToEdit={lead}
        />

        <AssignLeadModal
          visible={assignOpen}
          onClose={() => setAssignOpen(false)}
          lead={lead}
          orgId={effectiveOrgId}
        />

        <LogFollowUpModal
          visible={followUpOpen}
          onClose={() => setFollowUpOpen(false)}
          lead={lead}
          orgId={effectiveOrgId}
          onConversionRequested={() => setConvertOpen(true)}
        />

        <ConvertLeadModal
          visible={convertOpen}
          onClose={() => setConvertOpen(false)}
          lead={lead}
          orgId={effectiveOrgId}
          onOpenCustomer={openCustomer}
        />

        <MarkLostModal
          visible={lostOpen}
          onClose={() => setLostOpen(false)}
          lead={lead}
          orgId={effectiveOrgId}
        />

        <ReopenLeadModal
          visible={reopenOpen}
          onClose={() => setReopenOpen(false)}
          lead={lead}
          orgId={effectiveOrgId}
        />

        <SMSConfirmationDialog
          visible={archiveConfirmOpen}
          title="Archive Lead"
          message={
            lead
              ? `Archive "${lead.fullName}"? Archived leads are removed from active queues.`
              : ''
          }
          confirmLabel="Archive Lead"
          destructive
          loading={deleteLead.isPending}
          onConfirm={() => void handleArchive()}
          onCancel={() => setArchiveConfirmOpen(false)}
          testID="lead-archive-confirm-dialog"
        />
      </SMSScreen>
    </RoutePermissionGate>
  );
}

function DetailLine({
  icon,
  label,
  value,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
}) {
  const theme = useSmsTheme();
  return (
    <View style={styles.detailLine}>
      <View style={styles.detailLabelWrap}>
        {icon}
        <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
          {label}
        </Text>
      </View>
      <Text
        style={{
          color: theme.colors.textPrimary,
          fontSize: 13,
          fontWeight: '600',
        }}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
    paddingBottom: 28,
  },
  bannerCard: {
    padding: 12,
    gap: 6,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroCard: {
    gap: 12,
    padding: 16,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  assigneeStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
  actionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionCard: {
    padding: 16,
    gap: 12,
  },
  detailLine: {
    gap: 3,
  },
  detailLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  timelineCard: {
    padding: 14,
    gap: 6,
  },
  timelineTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
