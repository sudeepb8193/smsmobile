import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Calendar, Clock } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { queryKeys } from '@/lib/query/queryKeys';
import { SMSDatePicker } from '@/components/forms';
import {
  SMSButton,
  SMSModal,
  SMSSkeletonCard,
  SMSSwitch,
  SMSTextarea,
} from '@/components/ui';
import { SMSEmptyState } from '@/components/feedback';
import { appointmentsApi } from '../api/appointments.api';
import { useAppointmentMutations } from '../hooks/useAppointments';
import type { AppointmentRecord, AvailableSlotOption } from '../types';
import { extractAppointmentErrMsg, toIsoDateOnly } from '../utils/appointmentConstants';

export interface RescheduleAppointmentModalProps {
  visible: boolean;
  onClose: () => void;
  appointment: AppointmentRecord | null;
  orgId?: string | null;
  isPortal?: boolean;
  canOverrideCutoff?: boolean;
  onRescheduled?: (updated: AppointmentRecord) => void;
}

function parseIsoToDate(iso?: string): Date {
  if (!iso) return new Date();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.slice(0, 10));
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  return new Date();
}

function RescheduleAppointmentContent({
  visible,
  onClose,
  appointment,
  orgId,
  isPortal = false,
  canOverrideCutoff = false,
  onRescheduled,
}: RescheduleAppointmentModalProps & { appointment: AppointmentRecord }) {
  const theme = useSmsTheme();
  const todayStr = useMemo(() => toIsoDateOnly(new Date()), []);
  const [newDate, setNewDate] = useState(appointment.appointmentDate || todayStr);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlotOption | null>(null);
  const [overrideCutoff, setOverrideCutoff] = useState(false);
  const [reason, setReason] = useState('');
  const [alternatives, setAlternatives] = useState<{
    anyStaffSlots?: AvailableSlotOption[];
  } | null>(null);
  const [useAnyStaff, setUseAnyStaff] = useState(false);

  const { reschedule } = useAppointmentMutations(orgId);

  const servicesPayload = useMemo(
    () =>
      (appointment.services || [])
        .filter((s) => s.status !== 'skipped')
        .map((s) => ({
          serviceId: s.serviceId,
          staffId: useAnyStaff ? undefined : s.staffId || undefined,
          addons: (s.addons || []).map((a) => ({
            addonId: a.addonId,
            quantity: a.quantity || 1,
          })),
        })),
    [appointment.services, useAnyStaff],
  );

  const slotsQuery = useQuery({
    queryKey: queryKeys.appointments.rescheduleSlots(
      orgId,
      appointment.id,
      newDate,
      useAnyStaff,
      isPortal,
    ),
    queryFn: () => {
      const payload = {
        branchId: appointment.branchId,
        date: newDate,
        channel: isPortal ? 'online_portal' : 'staff_desk',
        excludeAppointmentId: appointment.id,
        services: servicesPayload,
      };
      return isPortal
        ? appointmentsApi.checkPortalAvailableSlots(payload, orgId)
        : appointmentsApi.checkAvailableSlots(payload, orgId);
    },
    enabled: Boolean(visible && appointment.id && newDate),
    retry: false,
  });

  const slotsData = slotsQuery.data;
  const slotErr = slotsQuery.isError
    ? extractAppointmentErrMsg(slotsQuery.error, 'Failed to load available slots')
    : '';

  const handleSubmit = async () => {
    if (!selectedSlot) return;
    try {
      const staffOverrides = useAnyStaff
        ? (appointment.services || [])
            .filter((s) => s.status !== 'skipped')
            .map((s, idx) => ({
              lineItemId: s.id,
              staffId: selectedSlot.lineItems?.[idx]?.staffId || s.staffId,
            }))
            .filter((o) => Boolean(o.staffId))
        : undefined;

      const updated = await reschedule.mutateAsync({
        id: appointment.id,
        isPortal,
        payload: {
          newDate,
          newStartTime: selectedSlot.startTime,
          reason: reason.trim() || undefined,
          overrideCutoff: !isPortal && overrideCutoff,
          staffOverrides,
        },
      });
      onRescheduled?.(updated);
      onClose();
    } catch (err: unknown) {
      const maybeDetails = (err as { details?: { alternatives?: { anyStaffSlots?: AvailableSlotOption[] } } })
        ?.details;
      if (maybeDetails?.alternatives) {
        setAlternatives(maybeDetails.alternatives);
      }
    }
  };

  return (
    <SMSModal
      visible={visible}
      onClose={onClose}
      title={`Reschedule ${appointment.appointmentCode}`}
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="ghost"
            onPress={onClose}
            disabled={reschedule.isPending}
          />
          <SMSButton
            title="Confirm Reschedule"
            variant="primary"
            leftIcon={<Calendar size={15} color={theme.colors.onPrimary} />}
            loading={reschedule.isPending}
            disabled={!selectedSlot || (overrideCutoff && !reason.trim())}
            onPress={() => void handleSubmit()}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <View
          style={[
            styles.currentBox,
            { backgroundColor: theme.colors.input, borderColor: theme.colors.border },
          ]}
        >
          <Text style={{ fontSize: 12, color: theme.colors.textMuted }}>
            Current Booking:{' '}
            <Text style={{ fontWeight: '700', color: theme.colors.textPrimary }}>
              {appointment.appointmentDate} • {appointment.startTimeLocal} –{' '}
              {appointment.endTimeLocal}
            </Text>
          </Text>
          <Text style={{ fontSize: 12, color: theme.colors.textSecondary }}>
            {(appointment.services || []).map((s) => s.serviceName).join(', ')}
          </Text>
        </View>

        <SMSDatePicker
          label="New Appointment Date"
          value={parseIsoToDate(newDate)}
          minDate={new Date()}
          onChange={(d) => {
            setNewDate(toIsoDateOnly(d));
            setSelectedSlot(null);
          }}
        />

        <View
          style={[
            styles.switchBox,
            { backgroundColor: theme.colors.input, borderColor: theme.colors.border },
          ]}
        >
          <SMSSwitch
            label="Allow alternative staff if original is busy"
            value={useAnyStaff}
            onValueChange={(checked) => {
              setUseAnyStaff(checked);
              setSelectedSlot(null);
            }}
          />
        </View>

        {slotErr ? (
          <View
            style={[
              styles.errBox,
              { backgroundColor: theme.colors.dangerSoft, borderColor: theme.colors.danger },
            ]}
          >
            <Text style={{ fontSize: 12, color: theme.colors.danger }}>{slotErr}</Text>
          </View>
        ) : null}

        {alternatives?.anyStaffSlots?.length ? (
          <View
            style={[
              styles.altBox,
              { backgroundColor: theme.colors.warningSoft, borderColor: theme.colors.warning },
            ]}
          >
            <View style={styles.altHeader}>
              <AlertTriangle size={14} color={theme.colors.warning} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.colors.warning, flex: 1 }}>
                Original staff/slot unavailable. Try an alternative option:
              </Text>
            </View>
            <View style={styles.slotsWrap}>
              {alternatives.anyStaffSlots.map((alt) => (
                <Pressable
                  key={alt.startTime}
                  onPress={() => {
                    setUseAnyStaff(true);
                    setSelectedSlot(alt);
                  }}
                  style={[
                    styles.altSlotChip,
                    { backgroundColor: theme.colors.card, borderColor: theme.colors.primary },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: theme.colors.primary }}>
                    {alt.startTime} – {alt.endTime} ({alt.lineItems?.[0]?.staffName || 'Available staff'})
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {slotsQuery.isFetching ? (
          <SMSSkeletonCard />
        ) : !slotsData?.slots?.length ? (
          <SMSEmptyState
            icon={<Clock size={22} color={theme.colors.textMuted} />}
            title="No available slots for original staff"
            description="Try enabling 'Allow alternative staff' above or choosing a different date."
          />
        ) : (
          <View style={styles.slotsWrap}>
            {slotsData.slots.map((slot) => {
              const active = selectedSlot?.startTime === slot.startTime;
              return (
                <Pressable
                  key={slot.startTime}
                  onPress={() => setSelectedSlot(slot)}
                  style={[
                    styles.slotButton,
                    {
                      borderColor: active ? theme.colors.primary : theme.colors.border,
                      backgroundColor: active ? theme.colors.primary : theme.colors.input,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '700',
                      color: active ? theme.colors.onPrimary : theme.colors.textPrimary,
                    }}
                  >
                    {slot.startTime}
                  </Text>
                  <Text
                    style={{
                      fontSize: 11,
                      color: active ? theme.colors.onPrimary : theme.colors.textMuted,
                    }}
                  >
                    to {slot.endTime}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {!isPortal && canOverrideCutoff ? (
          <View
            style={[
              styles.switchBox,
              { backgroundColor: theme.colors.input, borderColor: theme.colors.border },
            ]}
          >
            <SMSSwitch
              label="Override Reschedule Cutoff"
              description="Required inside branch cutoff window (reason mandatory)."
              value={overrideCutoff}
              onValueChange={setOverrideCutoff}
            />
          </View>
        ) : null}

        <SMSTextarea
          label={
            overrideCutoff
              ? 'Reschedule / Override Reason (Required)'
              : 'Reason (Optional)'
          }
          required={overrideCutoff}
          minHeight={72}
          maxLength={255}
          showCharCount
          placeholder="e.g. Customer requested a later time slot..."
          value={reason}
          onChangeText={setReason}
        />
      </View>
    </SMSModal>
  );
}

export function RescheduleAppointmentModal(props: RescheduleAppointmentModalProps) {
  if (!props.visible || !props.appointment) return null;
  return (
    <RescheduleAppointmentContent
      key={props.appointment.id}
      {...props}
      appointment={props.appointment}
    />
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  currentBox: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 4 },
  switchBox: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  errBox: { borderWidth: 1, borderRadius: 12, padding: 10 },
  altBox: { borderWidth: 1, borderRadius: 12, padding: 10, gap: 8 },
  altHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  altSlotChip: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  slotsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotButton: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: '30%',
    alignItems: 'center',
  },
  footerRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});
