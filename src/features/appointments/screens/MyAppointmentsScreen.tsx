import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, Eye, LayoutGrid, List } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useSmsTheme } from '@/theme';
import { useAuth, usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDatePicker, SMSSearchInput } from '@/components/forms';
import { SMSButton, SMSCard, SMSSkeletonCard, SMSTabs } from '@/components/ui';
import { SMSEmptyState, SMSErrorState } from '@/components/feedback';
import { RoutePermissionGate } from '@/features/auth';
import { useMyAppointments } from '../hooks/useAppointments';
import type { AppointmentPermissions } from '../types';
import { extractAppointmentErrMsg, toIsoDateOnly } from '../utils/appointmentConstants';
import { AppointmentCard } from '../components/AppointmentCard';
import { AppointmentDetailModal } from '../components/AppointmentDetailModal';

const MY_APPOINTMENT_ROLES = [
  OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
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

export function MyAppointmentsScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const { user, activeOrganization } = useAuth();
  const { canAny } = usePermission();

  const orgId = activeOrganization?.id ?? user?.organizationId ?? null;
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [activeTab, setActiveTab] = useState<'today' | 'upcoming' | 'all'>('today');
  const [search, setSearch] = useState('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);

  const limit = viewMode === 'grid' ? 12 : 15;

  const permissions = useMemo<AppointmentPermissions>(
    () => ({
      canUpdate: canAny(['appointments.update', 'appointments.edit']),
      canCheckIn: false,
      canReschedule: false,
      canCancel: false,
      canNoShow: false,
      canWaiveFee: false,
      canManage: false,
    }),
    [canAny],
  );

  const {
    data: listRes,
    isLoading,
    error,
    refetch,
  } = useMyAppointments(
    {
      search: search || undefined,
      date: date || undefined,
      view: activeTab,
      page,
      limit,
      sortBy: 'startTime',
      sortOrder: activeTab === 'all' ? 'desc' : 'asc',
    },
    orgId,
  );

  const appointments = listRes?.items ?? listRes?.data ?? [];
  const paginationMeta = listRes?.pagination;

  const maxDate = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 2);
    return d;
  }, []);

  return (
    <RoutePermissionGate
      title="My Appointments"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: MY_APPOINTMENT_ROLES,
        requiredAnyPermissions: ['appointments.view', 'appointments.view_own'],
      }}
    >
      <SMSScreen
        scrollable
        header={
          <AppHeader
            title="My Appointments"
            subtitle="Assigned bookings & service progress"
            onBackPress={() => router.back()}
          />
        }
      >
        <View style={styles.content}>
          <SMSTabs
            activeKey={activeTab}
            onChange={(t) => {
              setActiveTab(t);
              setPage(1);
            }}
            items={[
              { key: 'today', label: "Today's Schedule" },
              { key: 'upcoming', label: 'Upcoming' },
              { key: 'all', label: 'All Assigned' },
            ]}
          />

          <SMSCard variant="outlined" style={{ gap: 10, padding: 12 }}>
            <View style={styles.searchToggleRow}>
              <View style={{ flex: 1 }}>
                <SMSSearchInput
                  value={search}
                  onChangeText={(val) => {
                    setSearch(val);
                    setPage(1);
                  }}
                  placeholder="Search booking code, customer, or service..."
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
                    viewMode === 'list' ? { backgroundColor: theme.colors.primary } : null,
                  ]}
                >
                  <List
                    size={16}
                    color={
                      viewMode === 'list' ? theme.colors.onPrimary : theme.colors.textMuted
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
                    viewMode === 'grid' ? { backgroundColor: theme.colors.primary } : null,
                  ]}
                >
                  <LayoutGrid
                    size={16}
                    color={
                      viewMode === 'grid' ? theme.colors.onPrimary : theme.colors.textMuted
                    }
                  />
                </Pressable>
              </View>
            </View>

            <View style={styles.dateRow}>
              <SMSDatePicker
                placeholder="Filter by date"
                value={parseIsoToDate(date)}
                maxDate={maxDate}
                onChange={(d) => {
                  setDate(toIsoDateOnly(d));
                  setPage(1);
                }}
                containerStyle={{ flex: 1 }}
              />
              {search || date ? (
                <SMSButton
                  title="Clear"
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    setSearch('');
                    setDate('');
                    setPage(1);
                  }}
                />
              ) : null}
            </View>
          </SMSCard>

          {error ? (
            <SMSErrorState
              message={extractAppointmentErrMsg(
                error,
                'Failed to load your assigned appointments.',
              )}
              onRetry={() => void refetch()}
            />
          ) : isLoading ? (
            <View style={{ gap: 10 }}>
              <SMSSkeletonCard />
              <SMSSkeletonCard />
            </View>
          ) : appointments.length === 0 ? (
            <SMSEmptyState
              icon={<Calendar size={26} color={theme.colors.textMuted} />}
              title="No assigned appointments"
              description="No bookings are assigned to you for this view."
            />
          ) : (
            <View style={{ gap: 12 }}>
              {appointments.map((row) => (
                <AppointmentCard
                  key={row.id}
                  appointment={row}
                  variant={viewMode}
                  onPress={() => setDetailId(row.id)}
                  actions={
                    <SMSButton
                      title="View"
                      variant="secondary"
                      size="sm"
                      leftIcon={<Eye size={13} color={theme.colors.primary} />}
                      onPress={() => setDetailId(row.id)}
                    />
                  }
                />
              ))}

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

      <AppointmentDetailModal
        visible={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        appointmentId={detailId}
        orgId={orgId}
        permissions={permissions}
      />
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, paddingBottom: 24 },
  searchToggleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  viewToggle: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  viewBtn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 9 },
  dateRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  paginationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
});
