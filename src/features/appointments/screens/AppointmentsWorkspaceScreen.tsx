import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  LayoutGrid,
  List,
  MoreVertical,
  Plus,
  RefreshCw,
  Settings,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useSmsTheme } from '@/theme';
import { useAuth, useBranch, usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDatePicker, SMSDropdown, SMSSearchInput } from '@/components/forms';
import {
  SMSBottomSheet,
  SMSButton,
  SMSCard,
  SMSSkeletonCard,
  SMSTabs,
} from '@/components/ui';
import { SMSEmptyState, SMSErrorState } from '@/components/feedback';
import { RoutePermissionGate } from '@/features/auth';
import {
  useAppointmentFilterLookups,
  useAppointmentMutations,
  useAppointmentsList,
  useAppointmentsSummary,
} from '../hooks/useAppointments';
import type { AppointmentPermissions, AppointmentRecord } from '../types';
import {
  BOOKING_SOURCE_OPTIONS,
  TERMINAL_APPOINTMENT_STATUSES,
  extractAppointmentErrMsg,
  toIsoDateOnly,
} from '../utils/appointmentConstants';
import { AppointmentCard } from '../components/AppointmentCard';
import { CreateAppointmentModal } from '../components/CreateAppointmentModal';
import { AppointmentDetailModal } from '../components/AppointmentDetailModal';
import { RescheduleAppointmentModal } from '../components/RescheduleAppointmentModal';
import { CancelAppointmentModal } from '../components/CancelAppointmentModal';
import { NoShowAppointmentModal } from '../components/NoShowAppointmentModal';
import { AppointmentPolicyModal } from '../components/AppointmentPolicyModal';

type WorkspaceTab =
  | 'all'
  | 'today'
  | 'upcoming'
  | 'pending'
  | 'confirmed'
  | 'checked_in'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'reassignment';

const WORKSPACE_ROLES = [
  OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
  OFFICIAL_ROLE_SLUGS.OWNER,
  OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
  OFFICIAL_ROLE_SLUGS.FRONT_DESK,
];

function parseIsoToDate(iso?: string): Date | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.slice(0, 10));
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  return null;
}

export function AppointmentsWorkspaceScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const { user, activeOrganization } = useAuth();
  const {
    organisations,
    selectedOrganization,
    setSelectedOrganization,
    selectedBranch,
  } = useBranch();
  const { can, canAny } = usePermission();

  const isSuperAdmin =
    user?.roleSlug === OFFICIAL_ROLE_SLUGS.SUPER_ADMIN ||
    user?.role === 'SUPER_ADMIN';
  const orgId =
    selectedOrganization?.id ?? activeOrganization?.id ?? user?.organizationId ?? null;
  const effectiveBranchId = selectedBranch?.id ?? undefined;

  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('all');
  const [search, setSearch] = useState('');
  const [date, setDate] = useState('');
  const [staffId, setStaffId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [bookingSource, setBookingSource] = useState('');
  const [page, setPage] = useState(1);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [detailApptId, setDetailApptId] = useState<string | null>(null);
  const [rescheduleTarget, setRescheduleTarget] =
    useState<AppointmentRecord | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AppointmentRecord | null>(null);
  const [noShowTarget, setNoShowTarget] = useState<AppointmentRecord | null>(null);
  const [actionMenuAppt, setActionMenuAppt] = useState<AppointmentRecord | null>(null);

  const limit = viewMode === 'grid' ? 12 : 15;

  const permissions = useMemo<AppointmentPermissions>(
    () => ({
      canCreate: can('appointments.create'),
      canUpdate: canAny(['appointments.update', 'appointments.edit']),
      canCheckIn: canAny([
        'appointments.check_in',
        'appointments.update',
        'appointments.edit',
      ]),
      canReschedule: canAny([
        'appointments.reschedule',
        'appointments.edit',
        'appointments.update',
      ]),
      canCancel: canAny(['appointments.cancel', 'appointments.delete']),
      canNoShow: canAny([
        'appointments.no_show',
        'appointments.edit',
        'appointments.update',
      ]),
      canWaiveFee: canAny([
        'appointments.waive_fee',
        'appointments.manage',
        'appointments.approve',
      ]),
      canManage: can('appointments.manage'),
    }),
    [can, canAny],
  );

  const { staff, services } = useAppointmentFilterLookups(
    effectiveBranchId,
    orgId,
    Boolean(orgId),
  );
  const { data: summary } = useAppointmentsSummary(effectiveBranchId, orgId);
  const { checkIn } = useAppointmentMutations(orgId);

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = {
      search: search || undefined,
      branchId: effectiveBranchId,
      staffId: staffId || undefined,
      serviceId: serviceId || undefined,
      bookingSource: bookingSource || undefined,
      date: date || undefined,
      page,
      limit,
    };
    if (activeTab === 'today') {
      p.view = 'today';
      p.sortBy = 'startTime';
      p.sortOrder = 'asc';
    } else if (activeTab === 'upcoming') {
      p.view = 'upcoming';
      p.sortBy = 'startTime';
      p.sortOrder = 'asc';
    } else if (activeTab === 'reassignment') {
      p.needsResourceReassignment = true;
    } else if (activeTab !== 'all') {
      p.status = activeTab;
    }
    return p;
  }, [
    activeTab,
    search,
    effectiveBranchId,
    staffId,
    serviceId,
    bookingSource,
    date,
    page,
    limit,
  ]);

  const {
    data: listRes,
    isLoading,
    error,
    refetch,
  } = useAppointmentsList(queryParams, orgId);

  const appointments = listRes?.items ?? listRes?.data ?? [];
  const paginationMeta = listRes?.pagination;

  const tabs = useMemo(
    () => [
      { key: 'all' as const, label: 'All', badgeCount: summary?.total },
      { key: 'today' as const, label: "Today's", badgeCount: summary?.today },
      { key: 'upcoming' as const, label: 'Upcoming', badgeCount: summary?.upcoming },
      { key: 'pending' as const, label: 'Pending', badgeCount: summary?.pending },
      { key: 'confirmed' as const, label: 'Confirmed', badgeCount: summary?.confirmed },
      { key: 'checked_in' as const, label: 'Checked-In', badgeCount: summary?.checked_in },
      { key: 'in_progress' as const, label: 'In Progress', badgeCount: summary?.in_progress },
      { key: 'completed' as const, label: 'Completed', badgeCount: summary?.completed },
      { key: 'cancelled' as const, label: 'Cancelled', badgeCount: summary?.cancelled },
      { key: 'no_show' as const, label: 'No-Show', badgeCount: summary?.no_show },
      ...(summary && summary.needsResourceReassignment > 0
        ? [
            {
              key: 'reassignment' as const,
              label: 'Resource Alerts',
              badgeCount: summary.needsResourceReassignment,
            },
          ]
        : []),
    ],
    [summary],
  );

  const staffOptions = useMemo(
    () => [
      { value: '', label: 'All Staff' },
      ...staff.map((s) => ({ value: s.id, label: s.fullName })),
    ],
    [staff],
  );

  const serviceOptions = useMemo(
    () => [
      { value: '', label: 'All Services' },
      ...services.map((s) => ({ value: s.id, label: s.name })),
    ],
    [services],
  );

  const sourceOptions = useMemo(
    () => [{ value: '', label: 'All Channels' }, ...BOOKING_SOURCE_OPTIONS],
    [],
  );

  const hasFilters = Boolean(search || date || staffId || serviceId || bookingSource);
  const maxFilterDate = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 2);
    return d;
  }, []);

  const subtitle = isSuperAdmin
    ? `${selectedOrganization?.name || 'Organization'} · ${selectedBranch?.name || 'All Branches'}`
    : `${selectedBranch?.name || 'All Permitted Branches'}`;

  return (
    <RoutePermissionGate
      title="Appointment Management"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: WORKSPACE_ROLES,
        requiredPermission: 'appointments.view',
      }}
    >
      <SMSScreen
        scrollable
        header={
          <AppHeader
            title="Appointments"
            subtitle={subtitle}
            onBackPress={() => router.back()}
            rightAction={
              <View style={styles.headerBtns}>
                {permissions.canManage ? (
                  <SMSButton
                    title="Policies"
                    variant="outline"
                    size="sm"
                    leftIcon={<Settings size={14} color={theme.colors.textPrimary} />}
                    onPress={() => setPolicyOpen(true)}
                  />
                ) : null}
                {permissions.canCreate ? (
                  <SMSButton
                    title="Book"
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
                    onPress={() => setWizardOpen(true)}
                  />
                ) : null}
              </View>
            }
          />
        }
      >
        <View style={styles.content}>
          {isSuperAdmin && organisations.length > 0 ? (
            <SMSDropdown
              label="Organization Scope"
              options={organisations.map((o) => ({ value: o.id, label: o.name }))}
              value={orgId ?? ''}
              onChange={(val) => {
                const match = organisations.find((o) => o.id === val);
                if (match) void setSelectedOrganization(match);
              }}
            />
          ) : null}

          {/* Summary KPI Grid */}
          <View style={styles.kpiGrid}>
            <SMSCard variant="outlined" style={[styles.kpiCard, { padding: 12 }]}>
              <View style={styles.kpiTop}>
                <Text style={[styles.kpiLabel, { color: theme.colors.textMuted }]}>
                  Today&apos;s
                </Text>
                <Calendar size={15} color={theme.colors.primary} />
              </View>
              <Text style={[styles.kpiValue, { color: theme.colors.textPrimary }]}>
                {summary?.today ?? 0}
              </Text>
            </SMSCard>

            <SMSCard variant="outlined" style={[styles.kpiCard, { padding: 12 }]}>
              <View style={styles.kpiTop}>
                <Text style={[styles.kpiLabel, { color: theme.colors.textMuted }]}>
                  Upcoming
                </Text>
                <CalendarClock size={15} color={theme.colors.info} />
              </View>
              <Text style={[styles.kpiValue, { color: theme.colors.textPrimary }]}>
                {summary?.upcoming ?? 0}
              </Text>
            </SMSCard>

            <SMSCard variant="outlined" style={[styles.kpiCard, { padding: 12 }]}>
              <View style={styles.kpiTop}>
                <Text style={[styles.kpiLabel, { color: theme.colors.textMuted }]}>
                  Active Visit
                </Text>
                <Clock size={15} color={theme.colors.warning} />
              </View>
              <Text style={[styles.kpiValue, { color: theme.colors.textPrimary }]}>
                {(summary?.checked_in ?? 0) + (summary?.in_progress ?? 0)}
              </Text>
            </SMSCard>

            <SMSCard variant="outlined" style={[styles.kpiCard, { padding: 12 }]}>
              <View style={styles.kpiTop}>
                <Text style={[styles.kpiLabel, { color: theme.colors.textMuted }]}>
                  Completed
                </Text>
                <CheckCircle2 size={15} color={theme.colors.success} />
              </View>
              <Text style={[styles.kpiValue, { color: theme.colors.textPrimary }]}>
                {summary?.completed ?? 0}
              </Text>
            </SMSCard>
          </View>

          {/* Operational Status Tabs */}
          <SMSTabs
            scrollable
            items={tabs}
            activeKey={activeTab}
            onChange={(nextTab) => {
              setActiveTab(nextTab);
              setPage(1);
            }}
          />

          {/* Search & Filters Card (branch driven by global branch selector) */}
          <SMSCard variant="outlined" style={{ gap: 10, padding: 12 }}>
            <View style={styles.searchToggleRow}>
              <View style={{ flex: 1 }}>
                <SMSSearchInput
                  value={search}
                  onChangeText={(val) => {
                    setSearch(val);
                    setPage(1);
                  }}
                  placeholder="Search booking code, customer, phone..."
                />
              </View>
              <View
                style={[
                  styles.viewToggle,
                  { backgroundColor: theme.colors.input, borderColor: theme.colors.border },
                ]}
              >
                <Pressable
                  accessibilityLabel="List View"
                  onPress={() => {
                    setViewMode('list');
                    setPage(1);
                  }}
                  style={[
                    styles.viewBtn,
                    viewMode === 'list'
                      ? { backgroundColor: theme.colors.primary }
                      : null,
                  ]}
                >
                  <List
                    size={16}
                    color={
                      viewMode === 'list'
                        ? theme.colors.onPrimary
                        : theme.colors.textMuted
                    }
                  />
                </Pressable>
                <Pressable
                  accessibilityLabel="Grid View"
                  onPress={() => {
                    setViewMode('grid');
                    setPage(1);
                  }}
                  style={[
                    styles.viewBtn,
                    viewMode === 'grid'
                      ? { backgroundColor: theme.colors.primary }
                      : null,
                  ]}
                >
                  <LayoutGrid
                    size={16}
                    color={
                      viewMode === 'grid'
                        ? theme.colors.onPrimary
                        : theme.colors.textMuted
                    }
                  />
                </Pressable>
              </View>
            </View>

            <View style={styles.twoCol}>
              <SMSDatePicker
                placeholder="Date"
                value={parseIsoToDate(date)}
                maxDate={maxFilterDate}
                onChange={(d) => {
                  setDate(toIsoDateOnly(d));
                  setPage(1);
                }}
                containerStyle={{ flex: 1 }}
              />
              <SMSDropdown
                options={staffOptions}
                value={staffId}
                onChange={(val) => {
                  setStaffId(val);
                  setPage(1);
                }}
                placeholder="Staff"
                containerStyle={{ flex: 1 }}
              />
            </View>

            <View style={styles.twoCol}>
              <SMSDropdown
                options={serviceOptions}
                value={serviceId}
                onChange={(val) => {
                  setServiceId(val);
                  setPage(1);
                }}
                placeholder="Service"
                containerStyle={{ flex: 1 }}
              />
              <SMSDropdown
                options={sourceOptions}
                value={bookingSource}
                onChange={(val) => {
                  setBookingSource(val);
                  setPage(1);
                }}
                placeholder="Source"
                containerStyle={{ flex: 1 }}
              />
            </View>

            {hasFilters ? (
              <SMSButton
                title="Clear Filters"
                variant="outline"
                size="sm"
                onPress={() => {
                  setSearch('');
                  setDate('');
                  setStaffId('');
                  setServiceId('');
                  setBookingSource('');
                  setPage(1);
                }}
              />
            ) : null}
          </SMSCard>

          {/* List / Grid Results */}
          {error ? (
            <SMSErrorState
              message={extractAppointmentErrMsg(error, 'Failed to load appointments.')}
              onRetry={() => void refetch()}
            />
          ) : isLoading ? (
            <View style={{ gap: 10 }}>
              <SMSSkeletonCard />
              <SMSSkeletonCard />
              <SMSSkeletonCard />
            </View>
          ) : appointments.length === 0 ? (
            <SMSEmptyState
              icon={<Calendar size={26} color={theme.colors.textMuted} />}
              title="No appointments found"
              description="Adjust your filters or book a new appointment."
              actionLabel={permissions.canCreate ? 'Create Appointment' : undefined}
              onAction={permissions.canCreate ? () => setWizardOpen(true) : undefined}
            />
          ) : (
            <View style={{ gap: 12 }}>
              {appointments.map((row) => {
                const canCheckInRow =
                  permissions.canCheckIn &&
                  ['pending', 'confirmed'].includes(row.status);
                return (
                  <AppointmentCard
                    key={row.id}
                    appointment={row}
                    variant={viewMode}
                    onPress={() => setDetailApptId(row.id)}
                    actions={
                      <>
                        {canCheckInRow ? (
                          <SMSButton
                            title="Check In"
                            variant="primary"
                            size="sm"
                            leftIcon={
                              <UserCheck size={13} color={theme.colors.onPrimary} />
                            }
                            onPress={() => checkIn.mutate({ id: row.id, payload: {} })}
                          />
                        ) : null}
                        <Pressable
                          accessibilityLabel={`Actions for ${row.appointmentCode}`}
                          onPress={() => setActionMenuAppt(row)}
                          style={[
                            styles.moreActionBtn,
                            {
                              borderColor: theme.colors.border,
                              backgroundColor: theme.colors.input,
                            },
                          ]}
                        >
                          <MoreVertical size={16} color={theme.colors.textPrimary} />
                        </Pressable>
                      </>
                    }
                  />
                );
              })}

              {paginationMeta && paginationMeta.totalPages > 1 ? (
                <View style={styles.paginationBar}>
                  <SMSButton
                    title="Previous"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onPress={() => setPage((p) => Math.max(1, p - 1))}
                  />
                  <Text style={{ fontSize: 12, color: theme.colors.textMuted }}>
                    Page {paginationMeta.currentPage || page} of {paginationMeta.totalPages} (
                    {paginationMeta.totalRecords})
                  </Text>
                  <SMSButton
                    title="Next"
                    variant="outline"
                    size="sm"
                    disabled={page >= paginationMeta.totalPages}
                    onPress={() => setPage((p) => p + 1)}
                  />
                </View>
              ) : null}
            </View>
          )}
        </View>
      </SMSScreen>

      {/* Row Action Bottom Sheet */}
      <SMSBottomSheet
        visible={Boolean(actionMenuAppt)}
        onClose={() => setActionMenuAppt(null)}
        title={actionMenuAppt?.appointmentCode || 'Appointment Actions'}
      >
        {actionMenuAppt ? (
          <View style={{ gap: 8 }}>
            <SMSButton
              title="View Full Details"
              variant="outline"
              leftIcon={<Eye size={15} color={theme.colors.textPrimary} />}
              onPress={() => {
                const targetId = actionMenuAppt.id;
                setActionMenuAppt(null);
                setDetailApptId(targetId);
              }}
              fullWidth
            />
            {permissions.canCheckIn &&
            ['pending', 'confirmed'].includes(actionMenuAppt.status) ? (
              <SMSButton
                title="Check In Customer"
                variant="primary"
                leftIcon={<UserCheck size={15} color={theme.colors.onPrimary} />}
                onPress={() => {
                  const id = actionMenuAppt.id;
                  setActionMenuAppt(null);
                  checkIn.mutate({ id, payload: {} });
                }}
                fullWidth
              />
            ) : null}
            {permissions.canReschedule &&
            ['pending', 'confirmed', 'checked_in'].includes(actionMenuAppt.status) ? (
              <SMSButton
                title="Reschedule"
                variant="secondary"
                leftIcon={<RefreshCw size={15} color={theme.colors.primary} />}
                onPress={() => {
                  const target = actionMenuAppt;
                  setActionMenuAppt(null);
                  setRescheduleTarget(target);
                }}
                fullWidth
              />
            ) : null}
            {permissions.canNoShow &&
            ['pending', 'confirmed'].includes(actionMenuAppt.status) ? (
              <SMSButton
                title="Mark No-Show"
                variant="gold"
                leftIcon={<UserX size={15} color={theme.colors.onPrimary} />}
                onPress={() => {
                  const target = actionMenuAppt;
                  setActionMenuAppt(null);
                  setNoShowTarget(target);
                }}
                fullWidth
              />
            ) : null}
            {permissions.canCancel &&
            !TERMINAL_APPOINTMENT_STATUSES.includes(actionMenuAppt.status) ? (
              <SMSButton
                title="Cancel Appointment"
                variant="danger"
                leftIcon={<XCircle size={15} color="#FFFFFF" />}
                onPress={() => {
                  const target = actionMenuAppt;
                  setActionMenuAppt(null);
                  setCancelTarget(target);
                }}
                fullWidth
              />
            ) : null}
          </View>
        ) : null}
      </SMSBottomSheet>

      {/* Modals */}
      <CreateAppointmentModal
        visible={wizardOpen}
        onClose={() => setWizardOpen(false)}
        orgId={orgId}
        defaultBranchId={effectiveBranchId || ''}
        mode="staff"
      />

      <AppointmentDetailModal
        visible={Boolean(detailApptId)}
        onClose={() => setDetailApptId(null)}
        appointmentId={detailApptId}
        orgId={orgId}
        permissions={permissions}
        onOpenReschedule={(appt) => setRescheduleTarget(appt)}
        onOpenCancel={(appt) => setCancelTarget(appt)}
        onOpenNoShow={(appt) => setNoShowTarget(appt)}
      />

      <RescheduleAppointmentModal
        visible={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        appointment={rescheduleTarget}
        orgId={orgId}
        canOverrideCutoff={Boolean(permissions.canManage || permissions.canReschedule)}
      />

      <CancelAppointmentModal
        visible={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        appointment={cancelTarget}
        orgId={orgId}
        canWaiveFee={permissions.canWaiveFee}
      />

      <NoShowAppointmentModal
        visible={Boolean(noShowTarget)}
        onClose={() => setNoShowTarget(null)}
        appointment={noShowTarget}
        orgId={orgId}
        canWaiveFee={permissions.canWaiveFee}
      />

      <AppointmentPolicyModal
        visible={policyOpen}
        onClose={() => setPolicyOpen(false)}
        branchId={effectiveBranchId || ''}
        orgId={orgId}
      />
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  headerBtns: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  content: { gap: 12, paddingBottom: 24 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', minWidth: 140 },
  kpiTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kpiLabel: { fontSize: 12, fontWeight: '600' },
  kpiValue: { fontSize: 22, fontWeight: '800', marginTop: 6 },
  searchToggleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  viewToggle: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  viewBtn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 9 },
  twoCol: { flexDirection: 'row', gap: 8 },
  moreActionBtn: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paginationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
});
