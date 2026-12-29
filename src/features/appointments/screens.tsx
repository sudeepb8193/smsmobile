import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, useBranch, usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSButton } from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import { PortalCustomerOnlyGate } from '@/features/customers';
import { CreateAppointmentFormBody } from './components/CreateAppointmentModal';
import {
  AppointmentDetailActionsBar,
  AppointmentDetailBody,
} from './components/AppointmentDetailModal';
import { RescheduleAppointmentModal } from './components/RescheduleAppointmentModal';
import { CancelAppointmentModal } from './components/CancelAppointmentModal';
import { NoShowAppointmentModal } from './components/NoShowAppointmentModal';
import type { AppointmentPermissions, AppointmentRecord } from './types';

export function StaffNewAppointmentScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const { user, activeOrganization } = useAuth();
  const { selectedOrganization, selectedBranch } = useBranch();
  const orgId =
    selectedOrganization?.id ?? activeOrganization?.id ?? user?.organizationId ?? null;

  const [footerState, setFooterState] = useState<{
    summaryText: string;
    canSubmit: boolean;
    isPending: boolean;
    onSubmit: () => void;
  }>({
    summaryText: 'Select services & time slot to book',
    canSubmit: false,
    isPending: false,
    onSubmit: () => undefined,
  });

  return (
    <RoutePermissionGate
      title="New Appointment"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
        ],
        requiredPermission: 'appointments.create',
      }}
    >
      <SMSScreen
        scrollable
        header={
          <AppHeader
            title="Create Appointment"
            subtitle={selectedBranch?.name || 'All-in-one booking'}
            onBackPress={() => router.back()}
          />
        }
        footer={
          <View
            style={[
              styles.stickyFooter,
              { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border },
            ]}
          >
            <Text numberOfLines={1} style={{ fontSize: 12, color: theme.colors.textMuted }}>
              {footerState.summaryText}
            </Text>
            <SMSButton
              title="Confirm Booking"
              variant="primary"
              leftIcon={<Check size={15} color={theme.colors.onPrimary} />}
              loading={footerState.isPending}
              disabled={!footerState.canSubmit}
              onPress={footerState.onSubmit}
              fullWidth
            />
          </View>
        }
      >
        <View style={styles.screenPad}>
          <CreateAppointmentFormBody
            visible
            onClose={() => router.back()}
            orgId={orgId}
            defaultBranchId={selectedBranch?.id ?? ''}
            mode="staff"
            onBooked={(created) => {
              router.replace({
                pathname: '/(staff)/appointments/[id]',
                params: { id: created.id },
              });
            }}
            onFooterStateChange={setFooterState}
          />
        </View>
      </SMSScreen>
    </RoutePermissionGate>
  );
}

export function StaffAppointmentDetailScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const appointmentId = typeof params.id === 'string' ? params.id : '';

  const { user, activeOrganization } = useAuth();
  const { selectedOrganization } = useBranch();
  const { can, canAny } = usePermission();

  const orgId =
    selectedOrganization?.id ?? activeOrganization?.id ?? user?.organizationId ?? null;

  const [loadedAppt, setLoadedAppt] = useState<AppointmentRecord | null>(null);
  const [rescheduleTarget, setRescheduleTarget] =
    useState<AppointmentRecord | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AppointmentRecord | null>(null);
  const [noShowTarget, setNoShowTarget] = useState<AppointmentRecord | null>(null);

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

  const handleLoaded = useCallback((appt: AppointmentRecord | null) => {
    setLoadedAppt(appt);
  }, []);

  return (
    <RoutePermissionGate
      title="Appointment Detail"
      onBackPress={() => router.back()}
      policy={{
        requiredAnyPermissions: ['appointments.view', 'appointments.view_own'],
      }}
    >
      <SMSScreen
        scrollable
        header={
          <AppHeader
            title={
              loadedAppt
                ? `Appointment ${loadedAppt.appointmentCode}`
                : 'Appointment Details'
            }
            subtitle={loadedAppt?.branch?.name || undefined}
            onBackPress={() => router.back()}
          />
        }
        footer={
          loadedAppt ? (
            <View
              style={[
                styles.stickyFooter,
                { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border },
              ]}
            >
              <AppointmentDetailActionsBar
                appt={loadedAppt}
                orgId={orgId}
                permissions={permissions}
                onOpenReschedule={(appt) => setRescheduleTarget(appt)}
                onOpenCancel={(appt) => setCancelTarget(appt)}
                onOpenNoShow={(appt) => setNoShowTarget(appt)}
              />
            </View>
          ) : undefined
        }
      >
        <View style={styles.screenPad}>
          <AppointmentDetailBody
            appointmentId={appointmentId}
            orgId={orgId}
            permissions={permissions}
            onLoaded={handleLoaded}
          />
        </View>
      </SMSScreen>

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
    </RoutePermissionGate>
  );
}

export function PortalNewBookingScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const { user, activeOrganization } = useAuth();
  const orgId = activeOrganization?.id ?? user?.organizationId ?? null;

  const [footerState, setFooterState] = useState<{
    summaryText: string;
    canSubmit: boolean;
    isPending: boolean;
    onSubmit: () => void;
  }>({
    summaryText: 'Select services & time slot to book',
    canSubmit: false,
    isPending: false,
    onSubmit: () => undefined,
  });

  return (
    <PortalCustomerOnlyGate title="Book Appointment" onBackPress={() => router.back()}>
      <SMSScreen
        scrollable
        header={
          <AppHeader
            title="Book an Appointment"
            subtitle="Choose branch, services, stylist & slot"
            onBackPress={() => router.back()}
          />
        }
        footer={
          <View
            style={[
              styles.stickyFooter,
              { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border },
            ]}
          >
            <Text numberOfLines={1} style={{ fontSize: 12, color: theme.colors.textMuted }}>
              {footerState.summaryText}
            </Text>
            <SMSButton
              title="Confirm Booking"
              variant="primary"
              leftIcon={<Check size={15} color={theme.colors.onPrimary} />}
              loading={footerState.isPending}
              disabled={!footerState.canSubmit}
              onPress={footerState.onSubmit}
              fullWidth
            />
          </View>
        }
      >
        <View style={styles.screenPad}>
          <CreateAppointmentFormBody
            visible
            onClose={() => router.replace('/(customer)/(tabs)/appointments')}
            orgId={orgId}
            mode="portal"
            onFooterStateChange={setFooterState}
          />
        </View>
      </SMSScreen>
    </PortalCustomerOnlyGate>
  );
}

const styles = StyleSheet.create({
  screenPad: { paddingBottom: 24 },
  stickyFooter: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
});
