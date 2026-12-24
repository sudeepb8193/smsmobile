import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, Plus } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, useBranch, usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSButton, SMSCard, SMSModal, SMSTabs } from '@/components/ui';
import { SMSDropdown } from '@/components/forms';
import { SMSEmptyState } from '@/components/feedback';
import { RoutePermissionGate } from '@/features/auth';
import { useLeadMutations } from '../hooks/useLeads';
import type { LeadPermissions, LeadRecord, LeadWorkspaceTab } from '../types';
import { QuickCaptureLeadModal } from '../components/QuickCaptureLeadModal';
import { AssignLeadModal } from '../components/AssignLeadModal';
import { BulkAssignModal } from '../components/BulkAssignModal';
import { LogFollowUpModal } from '../components/LogFollowUpModal';
import { ConvertLeadModal } from '../components/ConvertLeadModal';
import { MarkLostModal, ReopenLeadModal } from '../components/MarkLostModal';
import { LeadActionSheet } from '../components/LeadActionSheet';
import { LeadDashboardTab } from './LeadDashboardTab';
import { AllLeadsTab } from './AllLeadsTab';
import { MyLeadsTab } from './MyLeadsTab';
import { DueFollowUpsTab } from './DueFollowUpsTab';

export interface LeadsWorkspaceScreenProps {
  initialTab?: LeadWorkspaceTab;
}

const LEAD_ALLOWED_ROLES = [
  OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
  OFFICIAL_ROLE_SLUGS.OWNER,
  OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
  OFFICIAL_ROLE_SLUGS.FRONT_DESK,
  OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
];

export function LeadsWorkspaceScreen({
  initialTab = 'dashboard',
}: LeadsWorkspaceScreenProps) {
  const theme = useSmsTheme();
  const router = useRouter();
  const { user, activeOrganization } = useAuth();
  const {
    organisations,
    selectedOrganization,
    setSelectedOrganization,
    selectedBranch,
  } = useBranch();
  const { can } = usePermission();

  const isSuperAdmin =
    user?.roleSlug === OFFICIAL_ROLE_SLUGS.SUPER_ADMIN ||
    user?.role === 'SUPER_ADMIN';
  const effectiveOrgId =
    selectedOrganization?.id ?? activeOrganization?.id ?? null;
  const activeBranchId = selectedBranch?.id ?? undefined;

  const [activeTab, setActiveTab] = useState<LeadWorkspaceTab>(initialTab);
  const [allLeadsPreset, setAllLeadsPreset] = useState<
    { needsReassignment?: boolean; status?: string } | undefined
  >(undefined);
  const [orgModalOpen, setOrgModalOpen] = useState(false);

  // Shared modal states
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [actionLead, setActionLead] = useState<LeadRecord | null>(null);
  const [assignLead, setAssignLead] = useState<LeadRecord | null>(null);
  const [followUpLead, setFollowUpLead] = useState<LeadRecord | null>(null);
  const [convertLead, setConvertLead] = useState<LeadRecord | null>(null);
  const [lostLead, setLostLead] = useState<LeadRecord | null>(null);
  const [reopenLead, setReopenLead] = useState<LeadRecord | null>(null);
  const [bulkAssignState, setBulkAssignState] = useState<{
    leadIds: string[];
    clearSelection: () => void;
  } | null>(null);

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

  const { transitionStatus } = useLeadMutations(effectiveOrgId);

  const openLeadDetail = useCallback(
    (lead: LeadRecord) => {
      router.push({
        pathname: '/(staff)/leads/[id]',
        params: { id: lead.id },
      });
    },
    [router],
  );

  const openCustomerProfile = useCallback(
    (customerId: string) => {
      router.push({
        pathname: '/(staff)/customers/[id]',
        params: { id: customerId },
      });
    },
    [router],
  );

  const orgOptions = useMemo(
    () =>
      organisations.map((o) => ({
        label: o.name,
        value: o.id,
      })),
    [organisations],
  );

  const headerSubtitle = useMemo(() => {
    const orgLabel =
      selectedOrganization?.name ?? activeOrganization?.name ?? '';
    const branchLabel = selectedBranch?.name ?? 'All Branches';
    if (orgLabel) {
      return `${orgLabel} · ${branchLabel}`;
    }
    return branchLabel;
  }, [selectedOrganization?.name, activeOrganization?.name, selectedBranch?.name]);

  const tabItems = [
    { key: 'dashboard' as const, label: 'Dashboard' },
    { key: 'all' as const, label: 'All Leads' },
    { key: 'my' as const, label: 'My Leads' },
    { key: 'follow-ups' as const, label: 'Follow-ups' },
  ];

  return (
    <RoutePermissionGate
      title="Lead Management"
      policy={{
        allowedRoles: LEAD_ALLOWED_ROLES,
        requiredPermission: 'leads.view',
      }}
    >
      <SMSScreen
        scrollable={false}
        padded={false}
        header={
          <AppHeader
            title="Lead Management"
            subtitle={headerSubtitle}
            rightAction={
              permissions.canCreate && effectiveOrgId ? (
                <SMSButton
                  title="Capture"
                  size="sm"
                  variant="secondary"
                  leftIcon={<Plus size={15} color={theme.colors.primary} />}
                  onPress={() => setQuickCaptureOpen(true)}
                  testID="lead-capture-header-btn"
                />
              ) : undefined
            }
          />
        }
      >
        {isSuperAdmin && !effectiveOrgId ? (
          <View style={styles.emptyOrgContainer}>
            <SMSEmptyState
              title="Select an Organization"
              description="Choose an organization workspace to manage leads, pipelines, and follow-up queues."
              actionLabel="Select Organization"
              onAction={() => setOrgModalOpen(true)}
            />
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <View
              style={[
                styles.tabsBar,
                {
                  borderBottomColor: theme.colors.borderSubtle,
                  backgroundColor: theme.colors.background,
                },
              ]}
            >
              <SMSTabs<LeadWorkspaceTab>
                scrollable
                items={tabItems}
                activeKey={activeTab}
                onChange={(nextTab) => {
                  if (nextTab !== 'all') {
                    setAllLeadsPreset(undefined);
                  }
                  setActiveTab(nextTab);
                }}
              />
              {isSuperAdmin && organisations.length > 0 ? (
                <SMSCard
                  variant="outlined"
                  onPress={() => setOrgModalOpen(true)}
                  style={styles.orgStrip}
                >
                  <Building2 size={14} color={theme.colors.primary} />
                  <Text
                    numberOfLines={1}
                    style={{
                      color: theme.colors.primary,
                      fontSize: 12,
                      fontWeight: '700',
                      flex: 1,
                    }}
                  >
                    Org: {selectedOrganization?.name ?? 'Switch Organization'}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.primary,
                      fontSize: 11,
                      fontWeight: '600',
                    }}
                  >
                    Change
                  </Text>
                </SMSCard>
              ) : null}
            </View>

            <View style={{ flex: 1 }}>
              {activeTab === 'dashboard' ? (
                <LeadDashboardTab
                  orgId={effectiveOrgId}
                  branchId={activeBranchId}
                  permissions={permissions}
                  onNavigateAllLeads={(preset) => {
                    setAllLeadsPreset(preset);
                    setActiveTab('all');
                  }}
                  onNavigateFollowUps={() => setActiveTab('follow-ups')}
                  onOpenLead={openLeadDetail}
                />
              ) : null}

              {activeTab === 'all' ? (
                <AllLeadsTab
                  key={JSON.stringify(allLeadsPreset ?? {})}
                  orgId={effectiveOrgId}
                  activeBranchId={activeBranchId}
                  permissions={permissions}
                  initialPreset={allLeadsPreset}
                  onViewLead={openLeadDetail}
                  onOpenActions={setActionLead}
                  onOpenQuickCapture={() => setQuickCaptureOpen(true)}
                  onOpenBulkAssign={(leadIds, clearSelection) =>
                    setBulkAssignState({ leadIds, clearSelection })
                  }
                />
              ) : null}

              {activeTab === 'my' ? (
                <MyLeadsTab
                  orgId={effectiveOrgId}
                  branchId={activeBranchId}
                  permissions={permissions}
                  onViewLead={openLeadDetail}
                  onOpenActions={setActionLead}
                  onLogFollowUp={setFollowUpLead}
                />
              ) : null}

              {activeTab === 'follow-ups' ? (
                <DueFollowUpsTab
                  orgId={effectiveOrgId}
                  branchId={activeBranchId}
                  permissions={permissions}
                  onViewLead={openLeadDetail}
                  onLogFollowUp={setFollowUpLead}
                />
              ) : null}
            </View>
          </View>
        )}

        <LeadActionSheet
          visible={Boolean(actionLead)}
          onClose={() => setActionLead(null)}
          lead={actionLead}
          permissions={permissions}
          onViewDetails={openLeadDetail}
          onLogFollowUp={setFollowUpLead}
          onAssign={setAssignLead}
          onTransitionStatus={(lead, toStatus) => {
            void transitionStatus.mutateAsync({ id: lead.id, toStatus });
          }}
          onConvert={setConvertLead}
          onMarkLost={setLostLead}
          onReopen={setReopenLead}
          onOpenCustomer={openCustomerProfile}
        />

        <QuickCaptureLeadModal
          visible={quickCaptureOpen}
          onClose={() => setQuickCaptureOpen(false)}
          orgId={effectiveOrgId}
          defaultBranchId={activeBranchId}
          onOpenCustomer={openCustomerProfile}
        />

        <AssignLeadModal
          visible={Boolean(assignLead)}
          onClose={() => setAssignLead(null)}
          lead={assignLead}
          orgId={effectiveOrgId}
        />

        <BulkAssignModal
          visible={Boolean(bulkAssignState)}
          onClose={() => setBulkAssignState(null)}
          selectedLeadIds={bulkAssignState?.leadIds ?? []}
          orgId={effectiveOrgId}
          branchId={activeBranchId}
          onSuccess={() => bulkAssignState?.clearSelection()}
        />

        <LogFollowUpModal
          visible={Boolean(followUpLead)}
          onClose={() => setFollowUpLead(null)}
          lead={followUpLead}
          orgId={effectiveOrgId}
          onConversionRequested={(lead) => setConvertLead(lead)}
        />

        <ConvertLeadModal
          visible={Boolean(convertLead)}
          onClose={() => setConvertLead(null)}
          lead={convertLead}
          orgId={effectiveOrgId}
          onOpenCustomer={openCustomerProfile}
        />

        <MarkLostModal
          visible={Boolean(lostLead)}
          onClose={() => setLostLead(null)}
          lead={lostLead}
          orgId={effectiveOrgId}
        />

        <ReopenLeadModal
          visible={Boolean(reopenLead)}
          onClose={() => setReopenLead(null)}
          lead={reopenLead}
          orgId={effectiveOrgId}
        />

        <SMSModal
          visible={orgModalOpen}
          onClose={() => setOrgModalOpen(false)}
          title="Select Organization"
          footer={
            <SMSButton
              title="Close"
              variant="outline"
              onPress={() => setOrgModalOpen(false)}
            />
          }
        >
          <SMSDropdown
            label="Organization"
            options={orgOptions}
            value={effectiveOrgId ?? ''}
            onChange={(orgId) => {
              const found = organisations.find((o) => o.id === orgId) ?? null;
              setSelectedOrganization(found);
              setOrgModalOpen(false);
            }}
            searchable={orgOptions.length > 6}
          />
        </SMSModal>
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  emptyOrgContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  tabsBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 8,
    borderBottomWidth: 1,
  },
  orgStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
});
