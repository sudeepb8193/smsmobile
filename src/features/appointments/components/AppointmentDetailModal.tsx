import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  MapPin,
  PlayCircle,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  User,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import {
  SMSBadge,
  SMSButton,
  SMSInput,
  SMSModal,
  SMSSkeletonCard,
  SMSTabs,
  SMSTextarea,
} from '@/components/ui';
import { SMSErrorState } from '@/components/feedback';
import {
  useAppointmentDetail,
  useAppointmentMutations,
  useBookingResources,
  useBookingServices,
  useBookingStaff,
} from '../hooks/useAppointments';
import type {
  AppointmentPermissions,
  AppointmentRecord,
  AppointmentResourceBooking,
} from '../types';
import {
  EDITABLE_APPOINTMENT_STATUSES,
  TERMINAL_APPOINTMENT_STATUSES,
  extractAppointmentErrMsg,
  formatDateTimeStamp,
  formatDisplayDate,
  formatDurationLabel,
  formatMoney,
} from '../utils/appointmentConstants';
import {
  AppointmentStatusBadge,
  BookingSourceBadge,
  NoShowRiskBadge,
  ServiceLineStatusBadge,
} from './AppointmentBadges';

function ResourceReassignInline({
  orgId,
  branchId,
  serviceId,
  appointmentId,
  booking,
  onDone,
}: {
  orgId?: string | null;
  branchId: string;
  serviceId: string;
  appointmentId: string;
  booking: AppointmentResourceBooking;
  onDone: () => void;
}) {
  const theme = useSmsTheme();
  const [selectedResourceId, setSelectedResourceId] = useState('');
  const { data } = useBookingResources(
    { branchId, serviceId },
    orgId,
    Boolean(branchId && serviceId),
  );
  const { reassignResource } = useAppointmentMutations(orgId);

  const options = (data?.resources ?? [])
    .filter((r) => r.id !== booking.resourceId)
    .map((r) => ({
      value: r.id,
      label: `${r.label} (${r.resourceType?.name || 'Resource'})`,
    }));

  return (
    <View
      style={[
        styles.reassignBox,
        { backgroundColor: theme.colors.warningSoft, borderColor: theme.colors.warning },
      ]}
    >
      <View style={styles.inlineRow}>
        <AlertTriangle size={14} color={theme.colors.warning} />
        <Text style={{ fontSize: 12, fontWeight: '600', color: theme.colors.warning, flex: 1 }}>
          Resource under maintenance:
        </Text>
      </View>
      <SMSDropdown
        options={options}
        value={selectedResourceId}
        onChange={setSelectedResourceId}
        placeholder="Select replacement resource..."
      />
      <SMSButton
        title="Reassign"
        variant="primary"
        size="sm"
        loading={reassignResource.isPending}
        disabled={!selectedResourceId}
        onPress={async () => {
          await reassignResource.mutateAsync({
            id: appointmentId,
            bookingId: booking.id,
            payload: { newResourceId: selectedResourceId },
          });
          onDone();
        }}
      />
    </View>
  );
}

function AddServiceInlinePanel({
  orgId,
  appointment,
  onClose,
}: {
  orgId?: string | null;
  appointment: AppointmentRecord;
  onClose: () => void;
}) {
  const theme = useSmsTheme();
  const [serviceId, setServiceId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [debouncedServiceSearch, setDebouncedServiceSearch] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedServiceSearch(serviceSearch), 250);
    return () => clearTimeout(t);
  }, [serviceSearch]);

  const { data: services = [], isFetching: loadingServices } = useBookingServices(
    {
      branchId: appointment.branchId,
      date: appointment.appointmentDate,
      search: debouncedServiceSearch,
    },
    orgId,
    false,
    Boolean(appointment.branchId),
  );
  const { data: staffList = [] } = useBookingStaff(
    { branchId: appointment.branchId, serviceId },
    orgId,
    false,
    Boolean(appointment.branchId && serviceId),
  );
  const { addServiceLine } = useAppointmentMutations(orgId);

  const serviceOptions = services.map((s) => ({
    value: s.id,
    label: s.name,
    description: `${formatDurationLabel(
      s.effectiveDurationMinutes ?? s.baseDurationMinutes,
    )} • ${formatMoney(s.effectivePriceAmount ?? s.basePriceAmount)}`,
  }));

  const staffOptions = [
    { value: '', label: 'Any eligible staff' },
    ...staffList.map((s) => ({ value: s.id, label: s.fullName })),
  ];

  return (
    <View
      style={[
        styles.addServicePanel,
        { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primaryBorder },
      ]}
    >
      <SMSDropdown
        label="Service to Add"
        searchable
        options={serviceOptions}
        value={serviceId}
        onChange={(v) => {
          setServiceId(v);
          setStaffId('');
        }}
        onSearchChange={setServiceSearch}
        disableClientFilter
        isLoading={loadingServices}
        placeholder="Select service (latest 5) or search..."
        searchPlaceholder="Search service by name..."
      />

      <SMSDropdown
        label="Staff (Optional)"
        options={staffOptions}
        value={staffId}
        onChange={setStaffId}
        disabled={!serviceId}
      />

      <View style={styles.inlineEnd}>
        <SMSButton title="Cancel" variant="ghost" size="sm" onPress={onClose} />
        <SMSButton
          title="Add & Recalculate"
          variant="primary"
          size="sm"
          disabled={!serviceId}
          loading={addServiceLine.isPending}
          onPress={async () => {
            await addServiceLine.mutateAsync({
              id: appointment.id,
              payload: { serviceId, staffId: staffId || undefined },
            });
            onClose();
          }}
        />
      </View>
    </View>
  );
}

export interface AppointmentDetailBodyProps {
  appointmentId?: string | null;
  orgId?: string | null;
  isPortal?: boolean;
  permissions?: AppointmentPermissions;
  onOpenReschedule?: (appointment: AppointmentRecord) => void;
  onOpenCancel?: (appointment: AppointmentRecord) => void;
  onOpenNoShow?: (appointment: AppointmentRecord) => void;
  onActionBarRender?: (appt: AppointmentRecord | null) => void;
}

export function AppointmentDetailActionsBar({
  appt,
  orgId,
  isPortal = false,
  permissions = {},
  onOpenReschedule,
  onOpenCancel,
  onOpenNoShow,
}: {
  appt: AppointmentRecord;
  orgId?: string | null;
  isPortal?: boolean;
  permissions?: AppointmentPermissions;
  onOpenReschedule?: (appointment: AppointmentRecord) => void;
  onOpenCancel?: (appointment: AppointmentRecord) => void;
  onOpenNoShow?: (appointment: AppointmentRecord) => void;
}) {
  const theme = useSmsTheme();
  const { checkIn, transitionStatus } = useAppointmentMutations(orgId);
  const isTerminal = TERMINAL_APPOINTMENT_STATUSES.includes(appt.status);
  const isEditable = EDITABLE_APPOINTMENT_STATUSES.includes(appt.status);

  return (
    <View style={styles.actionsWrap}>
      {!isPortal &&
      permissions.canCheckIn &&
      ['pending', 'confirmed'].includes(appt.status) ? (
        <SMSButton
          title="Check In"
          variant="primary"
          size="sm"
          leftIcon={<UserCheck size={14} color={theme.colors.onPrimary} />}
          loading={checkIn.isPending}
          onPress={() => checkIn.mutate({ id: appt.id, payload: {} })}
        />
      ) : null}

      {isPortal && appt.status === 'pending' ? (
        <SMSButton
          title="Confirm"
          variant="primary"
          size="sm"
          leftIcon={<CheckCircle2 size={14} color={theme.colors.onPrimary} />}
          loading={transitionStatus.isPending}
          onPress={() =>
            transitionStatus.mutate({ id: appt.id, isPortalConfirm: true })
          }
        />
      ) : null}

      {!isPortal && permissions.canUpdate && appt.status === 'pending' ? (
        <SMSButton
          title="Confirm"
          variant="secondary"
          size="sm"
          leftIcon={<CheckCircle2 size={14} color={theme.colors.primary} />}
          loading={transitionStatus.isPending}
          onPress={() =>
            transitionStatus.mutate({
              id: appt.id,
              payload: { status: 'confirmed' },
            })
          }
        />
      ) : null}

      {!isPortal && permissions.canUpdate && appt.status === 'checked_in' ? (
        <SMSButton
          title="Start Visit"
          variant="secondary"
          size="sm"
          leftIcon={<PlayCircle size={14} color={theme.colors.primary} />}
          loading={transitionStatus.isPending}
          onPress={() =>
            transitionStatus.mutate({
              id: appt.id,
              payload: { status: 'in_progress' },
            })
          }
        />
      ) : null}

      {!isPortal &&
      permissions.canUpdate &&
      ['checked_in', 'in_progress'].includes(appt.status) ? (
        <SMSButton
          title="Complete Visit"
          variant="primary"
          size="sm"
          leftIcon={<CheckCircle2 size={14} color={theme.colors.onPrimary} />}
          loading={transitionStatus.isPending}
          onPress={() =>
            transitionStatus.mutate({
              id: appt.id,
              payload: { status: 'completed' },
            })
          }
        />
      ) : null}

      {permissions.canReschedule && isEditable ? (
        <SMSButton
          title="Reschedule"
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw size={14} color={theme.colors.textPrimary} />}
          onPress={() => onOpenReschedule?.(appt)}
        />
      ) : null}

      {!isPortal &&
      permissions.canNoShow &&
      ['pending', 'confirmed'].includes(appt.status) ? (
        <SMSButton
          title="No-Show"
          variant="gold"
          size="sm"
          leftIcon={<UserX size={14} color={theme.colors.onPrimary} />}
          onPress={() => onOpenNoShow?.(appt)}
        />
      ) : null}

      {permissions.canCancel && !isTerminal ? (
        <SMSButton
          title="Cancel"
          variant="danger"
          size="sm"
          leftIcon={<XCircle size={14} color="#FFFFFF" />}
          onPress={() => onOpenCancel?.(appt)}
        />
      ) : null}
    </View>
  );
}

export function AppointmentDetailBody({
  appointmentId,
  orgId,
  isPortal = false,
  permissions = {},
  onLoaded,
}: AppointmentDetailBodyProps & { onLoaded?: (appt: AppointmentRecord | null) => void }) {
  const theme = useSmsTheme();
  const [historyTab, setHistoryTab] = useState<'status' | 'reschedule'>('status');
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [showAddService, setShowAddService] = useState(false);
  const [waiveReason, setWaiveReason] = useState('');
  const [showWaiveInput, setShowWaiveInput] = useState(false);

  const {
    data: appt,
    isLoading,
    error,
    refetch,
  } = useAppointmentDetail(appointmentId, orgId, isPortal);

  useEffect(() => {
    onLoaded?.(appt ?? null);
  }, [appt, onLoaded]);

  const { updateLineStatus, removeServiceLine, updateNotes, waiveFee } =
    useAppointmentMutations(orgId);

  if (isLoading) {
    return (
      <View style={{ gap: 10 }}>
        <SMSSkeletonCard />
        <SMSSkeletonCard />
        <SMSSkeletonCard />
      </View>
    );
  }

  if (error) {
    return (
      <SMSErrorState
        message={extractAppointmentErrMsg(error, 'Unable to load appointment details.')}
        onRetry={() => void refetch()}
      />
    );
  }

  if (!appt) return null;

  const isTerminal = TERMINAL_APPOINTMENT_STATUSES.includes(appt.status);
  const isEditable = EDITABLE_APPOINTMENT_STATUSES.includes(appt.status);

  return (
    <View style={styles.detailStack}>
      {/* Badges & Created Timestamp */}
      <View style={styles.badgeHeaderWrap}>
        <View style={styles.badgesRow}>
          <AppointmentStatusBadge status={appt.status} />
          <BookingSourceBadge source={appt.bookingSource} size="md" />
          {appt.isEarlyCheckIn ? (
            <SMSBadge label="Early Check-In" variant="warning" size="sm" />
          ) : null}
          {!isPortal ? <NoShowRiskBadge risk={appt.noShowRisk} size="md" /> : null}
        </View>
        <Text style={{ fontSize: 11, color: theme.colors.textMuted }}>
          Created {formatDateTimeStamp(appt.createdAt)}
        </Text>
      </View>

      {appt.needsResourceReassignment ? (
        <View
          style={[
            styles.alertBanner,
            { backgroundColor: theme.colors.warningSoft, borderColor: theme.colors.warning },
          ]}
        >
          <ShieldAlert size={16} color={theme.colors.warning} />
          <Text style={{ fontSize: 12, color: theme.colors.warning, flex: 1 }}>
            One or more reserved resources entered Under Maintenance. Reassign the affected resource below.
          </Text>
        </View>
      ) : null}

      {appt.rescheduleLogs?.length ? (
        <View
          style={[
            styles.alertBanner,
            { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primaryBorder },
          ]}
        >
          <Text style={{ fontSize: 12, color: theme.colors.textPrimary, flex: 1 }}>
            Rescheduled from{' '}
            <Text style={{ fontWeight: '700' }}>
              {appt.rescheduleLogs[appt.rescheduleLogs.length - 1]!.previousDate}{' '}
              {appt.rescheduleLogs[appt.rescheduleLogs.length - 1]!.previousStartLocal}
            </Text>
            {appt.rescheduleLogs.length > 1
              ? ` (${appt.rescheduleLogs.length} times)`
              : ''}
          </Text>
          <Pressable onPress={() => setHistoryTab('reschedule')}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.colors.primary }}>
              View history
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Core 2x2 Summary Card */}
      <View
        style={[
          styles.summaryGrid,
          { backgroundColor: theme.colors.input, borderColor: theme.colors.border },
        ]}
      >
        <View style={styles.summaryCell}>
          <View style={styles.inlineRow}>
            <User size={13} color={theme.colors.textMuted} />
            <Text style={[styles.summaryLabel, { color: theme.colors.textMuted }]}>
              Customer
            </Text>
          </View>
          <Text
            numberOfLines={1}
            style={[styles.summaryTitle, { color: theme.colors.textPrimary }]}
          >
            {appt.customer?.fullName || 'Customer'}
          </Text>
          {appt.customer?.phoneNumber ? (
            <Text numberOfLines={1} style={[styles.summarySub, { color: theme.colors.textMuted }]}>
              {appt.customer.phoneNumber}
            </Text>
          ) : null}
          {appt.customer?.email || (!appt.customer?.phoneNumber && appt.customer?.customerCode) ? (
            <Text numberOfLines={1} style={[styles.summarySub, { color: theme.colors.textMuted }]}>
              {appt.customer?.email || appt.customer?.customerCode}
            </Text>
          ) : null}
        </View>

        <View style={styles.summaryCell}>
          <View style={styles.inlineRow}>
            <MapPin size={13} color={theme.colors.textMuted} />
            <Text style={[styles.summaryLabel, { color: theme.colors.textMuted }]}>
              Branch
            </Text>
          </View>
          <Text
            numberOfLines={2}
            style={[styles.summaryTitle, { color: theme.colors.textPrimary }]}
          >
            {appt.branch?.name || '—'}
          </Text>
          <Text numberOfLines={1} style={[styles.summarySub, { color: theme.colors.textMuted }]}>
            {appt.branch?.code || '—'}
          </Text>
        </View>

        <View style={styles.summaryCell}>
          <View style={styles.inlineRow}>
            <Calendar size={13} color={theme.colors.textMuted} />
            <Text style={[styles.summaryLabel, { color: theme.colors.textMuted }]}>
              Date &amp; Time
            </Text>
          </View>
          <Text style={[styles.summaryTitle, { color: theme.colors.textPrimary }]}>
            {formatDisplayDate(appt.appointmentDate)}
          </Text>
          <Text style={[styles.summarySub, { color: theme.colors.textMuted }]}>
            {appt.startTimeLocal} – {appt.endTimeLocal} ({formatDurationLabel(appt.totalDurationMinutes)})
          </Text>
        </View>

        <View style={styles.summaryCell}>
          <View style={styles.inlineRow}>
            <Clock size={13} color={theme.colors.textMuted} />
            <Text style={[styles.summaryLabel, { color: theme.colors.textMuted }]}>
              Snapshot Total
            </Text>
          </View>
          <Text style={[styles.summaryTitle, { color: theme.colors.textPrimary }]}>
            {formatMoney(appt.totalAmount)}
          </Text>
          <Text style={[styles.summarySub, { color: theme.colors.textMuted }]}>
            {appt.services?.length || 0} service(s)
          </Text>
        </View>
      </View>

      {/* Service Timeline & Resource Allocation */}
      <View style={{ gap: 10 }}>
        <View style={styles.sectionHeaderBetween}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.colors.textPrimary, flex: 1 }}>
            Service Timeline &amp; Resource Allocation
          </Text>
          {!isPortal && permissions.canUpdate && isEditable ? (
            <SMSButton
              title="Add Service"
              variant="outline"
              size="sm"
              leftIcon={<Plus size={13} color={theme.colors.textPrimary} />}
              onPress={() => setShowAddService((v) => !v)}
            />
          ) : null}
        </View>

        {showAddService ? (
          <AddServiceInlinePanel
            orgId={orgId}
            appointment={appt}
            onClose={() => setShowAddService(false)}
          />
        ) : null}

        {(appt.services ?? []).map((line) => (
          <View
            key={line.id}
            style={[
              styles.lineCard,
              { backgroundColor: theme.colors.input, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.lineTopRow}>
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <View style={styles.badgesRow}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.colors.primary }}>
                    #{line.sequenceOrder}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 14, fontWeight: '700', color: theme.colors.textPrimary, flexShrink: 1 }}
                  >
                    {line.serviceName}
                  </Text>
                  <ServiceLineStatusBadge status={line.status} size="sm" />
                </View>
                <Text style={{ fontSize: 12, color: theme.colors.textMuted }}>
                  {line.startTimeLocal} – {line.endTimeLocal} (
                  {formatDurationLabel(line.durationMinutesSnapshot)}) • Staff:{' '}
                  <Text style={{ fontWeight: '700', color: theme.colors.textPrimary }}>
                    {line.staff?.fullName || 'Unassigned'}
                  </Text>
                </Text>
              </View>

              <View style={styles.inlineRow}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.colors.textPrimary }}>
                  {formatMoney(line.lineTotalAmount)}
                </Text>
                {!isPortal &&
                permissions.canUpdate &&
                isEditable &&
                line.status === 'scheduled' &&
                (appt.services ?? []).length > 1 ? (
                  <Pressable
                    onPress={() =>
                      removeServiceLine.mutate({ id: appt.id, lineItemId: line.id })
                    }
                    style={{ padding: 6 }}
                    accessibilityLabel="Remove service line item"
                  >
                    <Trash2 size={14} color={theme.colors.danger} />
                  </Pressable>
                ) : null}
              </View>
            </View>

            {line.addons?.length ? (
              <View style={styles.badgesRow}>
                {line.addons.map((a) => (
                  <SMSBadge
                    key={a.id}
                    label={`+ ${a.name} ×${a.quantity} (${formatMoney(a.lineTotalAmount)}${
                      a.durationMinutesSnapshot > 0
                        ? `, +${a.durationMinutesSnapshot}m`
                        : ''
                    })`}
                    variant="neutral"
                    size="sm"
                  />
                ))}
              </View>
            ) : null}

            {line.resourceBookings?.length ? (
              <View style={{ gap: 6 }}>
                <View style={styles.badgesRow}>
                  {line.resourceBookings.map((rb) => (
                    <SMSBadge
                      key={rb.id}
                      label={`Resource: ${rb.resourceLabel}${
                        rb.needsReassignment
                          ? ' (Needs Reassignment)'
                          : rb.isReleased
                            ? ' (Released)'
                            : ''
                      }`}
                      variant={
                        rb.needsReassignment
                          ? 'danger'
                          : rb.isReleased
                            ? 'neutral'
                            : 'info'
                      }
                      size="sm"
                    />
                  ))}
                </View>
                {!isPortal && permissions.canManage
                  ? line.resourceBookings
                      .filter((rb) => rb.needsReassignment && !rb.isReleased)
                      .map((rb) => (
                        <ResourceReassignInline
                          key={rb.id}
                          orgId={orgId}
                          branchId={appt.branchId}
                          serviceId={line.serviceId}
                          appointmentId={appt.id}
                          booking={rb}
                          onDone={() => {
                            void refetch();
                          }}
                        />
                      ))
                  : null}
              </View>
            ) : null}

            {!isPortal &&
            permissions.canUpdate &&
            !isTerminal &&
            ['scheduled', 'in_progress'].includes(line.status) ? (
              <View style={[styles.lineActionsRow, { borderTopColor: theme.colors.borderSubtle }]}>
                {line.status === 'scheduled' ? (
                  <SMSButton
                    title="Start Service"
                    variant="secondary"
                    size="sm"
                    leftIcon={<PlayCircle size={13} color={theme.colors.primary} />}
                    loading={updateLineStatus.isPending}
                    onPress={() =>
                      updateLineStatus.mutate({
                        id: appt.id,
                        lineItemId: line.id,
                        payload: { status: 'in_progress' },
                      })
                    }
                  />
                ) : null}
                <SMSButton
                  title="Mark Completed"
                  variant="outline"
                  size="sm"
                  leftIcon={<CheckCircle2 size={13} color={theme.colors.textPrimary} />}
                  loading={updateLineStatus.isPending}
                  onPress={() =>
                    updateLineStatus.mutate({
                      id: appt.id,
                      lineItemId: line.id,
                      payload: { status: 'completed' },
                    })
                  }
                />
                {(appt.services ?? []).filter((l) => l.status !== 'skipped').length > 1 ? (
                  <SMSButton
                    title="Skip"
                    variant="outline"
                    size="sm"
                    leftIcon={<XCircle size={13} color={theme.colors.danger} />}
                    loading={updateLineStatus.isPending}
                    onPress={() =>
                      updateLineStatus.mutate({
                        id: appt.id,
                        lineItemId: line.id,
                        payload: { status: 'skipped' },
                      })
                    }
                  />
                ) : null}
              </View>
            ) : null}
          </View>
        ))}
      </View>

      {/* Appointment Notes */}
      <View
        style={[
          styles.notesBox,
          { backgroundColor: theme.colors.input, borderColor: theme.colors.border },
        ]}
      >
        <View style={styles.sectionHeaderBetween}>
          <Text style={[styles.summaryLabel, { color: theme.colors.textMuted }]}>
            Appointment Notes
          </Text>
          {!isPortal && permissions.canUpdate && !isTerminal && !editingNotes ? (
            <Pressable
              onPress={() => {
                setNotesDraft(appt.notes || '');
                setEditingNotes(true);
              }}
              style={styles.inlineRow}
            >
              <Edit3 size={13} color={theme.colors.primary} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.colors.primary }}>
                Edit
              </Text>
            </Pressable>
          ) : null}
        </View>

        {editingNotes ? (
          <View style={{ gap: 8 }}>
            <SMSTextarea
              minHeight={72}
              maxLength={500}
              showCharCount
              value={notesDraft}
              onChangeText={setNotesDraft}
            />
            <View style={styles.inlineEnd}>
              <SMSButton
                title="Cancel"
                variant="ghost"
                size="sm"
                onPress={() => setEditingNotes(false)}
              />
              <SMSButton
                title="Save Notes"
                variant="primary"
                size="sm"
                loading={updateNotes.isPending}
                onPress={async () => {
                  await updateNotes.mutateAsync({
                    id: appt.id,
                    payload: { notes: notesDraft },
                  });
                  setEditingNotes(false);
                }}
              />
            </View>
          </View>
        ) : (
          <Text style={{ fontSize: 12, color: theme.colors.textPrimary, lineHeight: 18 }}>
            {appt.notes || 'No special notes recorded for this visit.'}
          </Text>
        )}
      </View>

      {/* Cancellation / Fee / Waiver Card */}
      {appt.cancellation ? (
        <View
          style={[
            styles.cancelBox,
            { backgroundColor: theme.colors.dangerSoft, borderColor: theme.colors.danger },
          ]}
        >
          <View style={styles.sectionHeaderBetween}>
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                textTransform: 'uppercase',
                color: theme.colors.danger,
              }}
            >
              {appt.cancellation.isNoShow ? 'No-Show Record' : 'Cancellation Record'}
            </Text>
            <Text style={{ fontSize: 11, color: theme.colors.textMuted }}>
              {formatDateTimeStamp(appt.cancellation.cancelledAt)}
            </Text>
          </View>
          <Text style={{ fontSize: 12, color: theme.colors.textPrimary }}>
            <Text style={{ fontWeight: '700' }}>Reason:</Text>{' '}
            {appt.cancellation.cancellationReason.replace('_', ' ')}
            {appt.cancellation.cancellationNotes
              ? ` — ${appt.cancellation.cancellationNotes}`
              : ''}
          </Text>

          {(appt.cancellation.cancellationFeeAmount ?? 0) > 0 ? (
            <View style={[styles.feeRow, { borderTopColor: theme.colors.borderSubtle }]}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.colors.textPrimary }}>
                  Policy Fee: {formatMoney(appt.cancellation.cancellationFeeAmount)}
                </Text>
                {appt.cancellation.feeWaived ? (
                  <SMSBadge
                    label={`Waived by ${appt.cancellation.feeWaivedBy?.displayName || 'Staff'}${
                      appt.cancellation.feeWaiveReason
                        ? ` (${appt.cancellation.feeWaiveReason})`
                        : ''
                    }`}
                    variant="success"
                    size="sm"
                  />
                ) : appt.cancellation.feeOutstanding ? (
                  <SMSBadge
                    label="Outstanding (Next Invoice)"
                    variant="warning"
                    size="sm"
                  />
                ) : (
                  <SMSBadge label="Applied" variant="neutral" size="sm" />
                )}
              </View>

              {!isPortal && permissions.canWaiveFee && !appt.cancellation.feeWaived ? (
                <SMSButton
                  title="Waive Fee"
                  variant="secondary"
                  size="sm"
                  onPress={() => setShowWaiveInput((v) => !v)}
                />
              ) : null}
            </View>
          ) : null}

          {showWaiveInput ? (
            <View style={{ gap: 8 }}>
              <SMSInput
                placeholder="Reason for waiving fee..."
                value={waiveReason}
                onChangeText={setWaiveReason}
              />
              <SMSButton
                title="Confirm Waiver"
                variant="primary"
                size="sm"
                disabled={!waiveReason.trim()}
                loading={waiveFee.isPending}
                onPress={async () => {
                  await waiveFee.mutateAsync({
                    id: appt.id,
                    payload: { reason: waiveReason.trim() },
                  });
                  setShowWaiveInput(false);
                  setWaiveReason('');
                }}
              />
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Chronological History Tabs */}
      <View style={{ gap: 10 }}>
        <SMSTabs
          activeKey={historyTab}
          onChange={(k) => setHistoryTab(k)}
          items={[
            {
              key: 'status',
              label: 'Status History',
              badgeCount: appt.statusLogs?.length ?? 0,
            },
            {
              key: 'reschedule',
              label: 'Reschedule History',
              badgeCount: appt.rescheduleLogs?.length ?? 0,
            },
          ]}
        />

        {historyTab === 'status' ? (
          <View style={{ gap: 8 }}>
            {(appt.statusLogs ?? []).map((log) => (
              <View
                key={log.id}
                style={[
                  styles.logCard,
                  { backgroundColor: theme.colors.input, borderColor: theme.colors.border },
                ]}
              >
                <View style={styles.sectionHeaderBetween}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.colors.textPrimary, flex: 1 }}>
                    {log.fromStatus ? `${log.fromStatus.replace('_', ' ')} → ` : ''}
                    {log.toStatus.replace('_', ' ')}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.colors.textMuted }}>
                    {formatDateTimeStamp(log.changedAt)}
                  </Text>
                </View>
                {log.note ? (
                  <Text style={{ fontSize: 12, color: theme.colors.textSecondary }}>{log.note}</Text>
                ) : null}
                <Text style={{ fontSize: 11, color: theme.colors.textMuted }}>
                  By: {log.changedBy?.displayName || 'System'}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {!(appt.rescheduleLogs?.length) ? (
              <Text style={{ fontSize: 12, color: theme.colors.textMuted, paddingVertical: 6 }}>
                This appointment has not been rescheduled.
              </Text>
            ) : (
              appt.rescheduleLogs.map((rl) => (
                <View
                  key={rl.id}
                  style={[
                    styles.logCard,
                    { backgroundColor: theme.colors.input, borderColor: theme.colors.border },
                  ]}
                >
                  <View style={styles.sectionHeaderBetween}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.colors.textPrimary, flex: 1 }}>
                      {rl.previousDate} {rl.previousStartLocal} → {rl.newDate} {rl.newStartLocal}
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.colors.textMuted }}>
                      {formatDateTimeStamp(rl.rescheduledAt)}
                    </Text>
                  </View>
                  {rl.cutoffOverridden ? (
                    <SMSBadge label="Cutoff Override" variant="warning" size="sm" />
                  ) : null}
                  {rl.reason ? (
                    <Text style={{ fontSize: 12, color: theme.colors.textSecondary }}>{rl.reason}</Text>
                  ) : null}
                  <Text style={{ fontSize: 11, color: theme.colors.textMuted }}>
                    By: {rl.rescheduledBy?.displayName || 'Customer Self-Service'}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}
      </View>
    </View>
  );
}

export interface AppointmentDetailModalProps {
  visible: boolean;
  onClose: () => void;
  appointmentId?: string | null;
  orgId?: string | null;
  isPortal?: boolean;
  permissions?: AppointmentPermissions;
  onOpenReschedule?: (appointment: AppointmentRecord) => void;
  onOpenCancel?: (appointment: AppointmentRecord) => void;
  onOpenNoShow?: (appointment: AppointmentRecord) => void;
}

export function AppointmentDetailModal({
  visible,
  onClose,
  appointmentId,
  orgId,
  isPortal = false,
  permissions = {},
  onOpenReschedule,
  onOpenCancel,
  onOpenNoShow,
}: AppointmentDetailModalProps) {
  const [loadedAppt, setLoadedAppt] = useState<AppointmentRecord | null>(null);

  if (!visible) return null;

  return (
    <SMSModal
      visible={visible}
      onClose={onClose}
      title={
        loadedAppt
          ? `Appointment ${loadedAppt.appointmentCode}`
          : 'Appointment Details'
      }
      footer={
        loadedAppt ? (
          <AppointmentDetailActionsBar
            appt={loadedAppt}
            orgId={orgId}
            isPortal={isPortal}
            permissions={permissions}
            onOpenReschedule={onOpenReschedule}
            onOpenCancel={onOpenCancel}
            onOpenNoShow={onOpenNoShow}
          />
        ) : undefined
      }
    >
      <AppointmentDetailBody
        appointmentId={appointmentId}
        orgId={orgId}
        isPortal={isPortal}
        permissions={permissions}
        onLoaded={setLoadedAppt}
      />
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  detailStack: { gap: 14 },
  badgeHeaderWrap: { gap: 6 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  alertBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summaryGrid: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  summaryCell: { width: '47%', minWidth: 130, gap: 2 },
  summaryLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase' },
  summaryTitle: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  summarySub: { fontSize: 11 },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  inlineEnd: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  sectionHeaderBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  addServicePanel: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 10 },
  lineCard: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 8 },
  lineTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  lineActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  reassignBox: { borderWidth: 1, borderRadius: 12, padding: 10, gap: 8 },
  notesBox: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 8 },
  cancelBox: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 8 },
  feeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  logCard: { borderWidth: 1, borderRadius: 12, padding: 10, gap: 4 },
  actionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
