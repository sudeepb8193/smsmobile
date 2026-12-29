import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CalendarPlus,
  CheckCircle2,
  Eye,
  LayoutGrid,
  List,
  RefreshCw,
  XCircle,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, usePermission } from '@/hooks';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSButton, SMSSkeletonCard, SMSTabs } from '@/components/ui';
import { SMSEmptyState, SMSErrorState } from '@/components/feedback';
import { PortalCustomerOnlyGate } from '@/features/customers';
import {
  useAppointmentMutations,
  usePortalAppointments,
} from '../hooks/useAppointments';
import type { AppointmentPermissions, AppointmentRecord } from '../types';
import {
  TERMINAL_APPOINTMENT_STATUSES,
  extractAppointmentErrMsg,
} from '../utils/appointmentConstants';
import { AppointmentCard } from '../components/AppointmentCard';
import { CreateAppointmentModal } from '../components/CreateAppointmentModal';
import { AppointmentDetailModal } from '../components/AppointmentDetailModal';
import { RescheduleAppointmentModal } from '../components/RescheduleAppointmentModal';
import { CancelAppointmentModal } from '../components/CancelAppointmentModal';

export function PortalAppointmentsScreen() {
  const theme = useSmsTheme();
  const { user, activeOrganization } = useAuth();
  const { can, canAny } = usePermission();

  const orgId = activeOrganization?.id ?? user?.organizationId ?? null;
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [view, setView] = useState<'upcoming' | 'all'>('upcoming');
  const [page, setPage] = useState(1);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [rescheduleTarget, setRescheduleTarget] =
    useState<AppointmentRecord | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AppointmentRecord | null>(null);

  const limit = viewMode === 'grid' ? 12 : 10;

  const permissions = useMemo<AppointmentPermissions>(
    () => ({
      canCreate: can('appointments.create'),
      canReschedule: canAny(['appointments.reschedule', 'appointments.edit']),
      canCancel: canAny(['appointments.cancel', 'appointments.delete']),
    }),
    [can, canAny],
  );

  const {
    data: listRes,
    isLoading,
    error,
    refetch,
  } = usePortalAppointments(
    {
      view,
      page,
      limit,
      sortBy: 'startTime',
      sortOrder: view === 'upcoming' ? 'asc' : 'desc',
    },
    orgId,
  );

  const { transitionStatus } = useAppointmentMutations(orgId);
  const appointments = listRes?.items ?? listRes?.data ?? [];
  const paginationMeta = listRes?.pagination;

  return (
    <PortalCustomerOnlyGate title="My Appointments">
      <SMSScreen
        scrollable
        header={
          <AppHeader
            title="My Appointments"
            subtitle="Book, confirm, reschedule & manage visits"
            rightAction={
              permissions.canCreate ? (
                <SMSButton
                  title="Book"
                  variant="primary"
                  size="sm"
                  leftIcon={
                    <CalendarPlus size={14} color={theme.colors.onPrimary} />
                  }
                  onPress={() => setWizardOpen(true)}
                />
              ) : undefined
            }
          />
        }
      >
        <View style={styles.content}>
          <View style={styles.tabsToggleRow}>
            <View style={{ flex: 1 }}>
              <SMSTabs
                activeKey={view}
                onChange={(v) => {
                  setView(v);
                  setPage(1);
                }}
                items={[
                  { key: 'upcoming', label: 'Upcoming Visits' },
                  { key: 'all', label: 'Booking History' },
                ]}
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

          {error ? (
            <SMSErrorState
              message={extractAppointmentErrMsg(error, 'Unable to load your appointments.')}
              onRetry={() => void refetch()}
            />
          ) : isLoading ? (
            <View style={{ gap: 10 }}>
              <SMSSkeletonCard />
              <SMSSkeletonCard />
            </View>
          ) : appointments.length === 0 ? (
            <SMSEmptyState
              icon={<CalendarPlus size={26} color={theme.colors.textMuted} />}
              title="No appointments yet"
              description="Book your next salon visit using our real-time booking availability."
              actionLabel={permissions.canCreate ? 'Book Appointment' : undefined}
              onAction={permissions.canCreate ? () => setWizardOpen(true) : undefined}
            />
          ) : (
            <View style={{ gap: 12 }}>
              {appointments.map((row) => {
                const isTerminal = TERMINAL_APPOINTMENT_STATUSES.includes(row.status);
                return (
                  <AppointmentCard
                    key={row.id}
                    appointment={row}
                    variant={viewMode}
                    showCustomer={false}
                    onPress={() => setDetailId(row.id)}
                    actions={
                      <>
                        {row.status === 'pending' ? (
                          <SMSButton
                            title="Confirm"
                            variant="primary"
                            size="sm"
                            leftIcon={
                              <CheckCircle2 size={13} color={theme.colors.onPrimary} />
                            }
                            loading={transitionStatus.isPending}
                            onPress={() =>
                              transitionStatus.mutate({
                                id: row.id,
                                isPortalConfirm: true,
                              })
                            }
                          />
                        ) : null}
                        {permissions.canReschedule &&
                        ['pending', 'confirmed'].includes(row.status) ? (
                          <SMSButton
                            title="Reschedule"
                            variant="secondary"
                            size="sm"
                            leftIcon={
                              <RefreshCw size={13} color={theme.colors.primary} />
                            }
                            onPress={() => setRescheduleTarget(row)}
                          />
                        ) : null}
                        {permissions.canCancel && !isTerminal ? (
                          <SMSButton
                            title="Cancel"
                            variant="danger"
                            size="sm"
                            leftIcon={<XCircle size={13} color="#FFFFFF" />}
                            onPress={() => setCancelTarget(row)}
                          />
                        ) : null}
                        <SMSButton
                          title="Details"
                          variant="outline"
                          size="sm"
                          leftIcon={
                            <Eye size={13} color={theme.colors.textPrimary} />
                          }
                          onPress={() => setDetailId(row.id)}
                        />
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
                    Page {paginationMeta.currentPage || page} of {paginationMeta.totalPages}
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

      <CreateAppointmentModal
        visible={wizardOpen}
        onClose={() => setWizardOpen(false)}
        orgId={orgId}
        mode="portal"
      />

      <AppointmentDetailModal
        visible={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        appointmentId={detailId}
        orgId={orgId}
        isPortal
        permissions={permissions}
        onOpenReschedule={(appt) => setRescheduleTarget(appt)}
        onOpenCancel={(appt) => setCancelTarget(appt)}
      />

      <RescheduleAppointmentModal
        visible={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        appointment={rescheduleTarget}
        orgId={orgId}
        isPortal
      />

      <CancelAppointmentModal
        visible={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        appointment={cancelTarget}
        orgId={orgId}
        isPortal
      />
    </PortalCustomerOnlyGate>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, paddingBottom: 24 },
  tabsToggleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  viewToggle: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  viewBtn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 9 },
  paginationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
});
