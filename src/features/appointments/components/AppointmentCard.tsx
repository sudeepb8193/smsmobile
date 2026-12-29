import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Clock, MapPin, User } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge } from '@/components/ui/SMSBadge';
import { SMSCard } from '@/components/ui/SMSCard';
import type { AppointmentRecord } from '../types';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatMoney,
} from '../utils/appointmentConstants';
import { AppointmentStatusBadge, BookingSourceBadge } from './AppointmentBadges';

export interface AppointmentCardProps {
  appointment: AppointmentRecord;
  variant?: 'list' | 'grid';
  showCustomer?: boolean;
  onPress: () => void;
  actions?: ReactNode;
}

export function AppointmentCard({
  appointment,
  variant = 'list',
  showCustomer = true,
  onPress,
  actions,
}: AppointmentCardProps) {
  const theme = useSmsTheme();
  const isGrid = variant === 'grid';

  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.92 : 1 })}>
      <SMSCard variant="outlined" style={[styles.card, { padding: 14 }]}>
        {/* Top Row: Ref, Source & Status */}
        <View style={[styles.topRow, { borderBottomColor: theme.colors.borderSubtle }]}>
          <View style={styles.codeCol}>
            <View style={styles.codeLine}>
              <Text
                numberOfLines={1}
                style={[styles.codeText, { color: theme.colors.textPrimary }]}
              >
                {appointment.appointmentCode}
              </Text>
              {appointment.needsResourceReassignment ? (
                <AlertTriangle size={15} color={theme.colors.warning} />
              ) : null}
            </View>
            <View style={styles.badgesRow}>
              <BookingSourceBadge source={appointment.bookingSource} size="sm" />
              {appointment.isEarlyCheckIn ? (
                <SMSBadge label="Early Arrival" variant="warning" size="sm" />
              ) : null}
            </View>
          </View>
          <AppointmentStatusBadge status={appointment.status} size="sm" />
        </View>

        {/* Client, Branch & Time */}
        <View style={styles.metaSection}>
          {showCustomer ? (
            <View style={styles.customerWrap}>
              <View style={styles.iconRow}>
                <User size={13} color={theme.colors.textMuted} />
                <Text
                  numberOfLines={1}
                  style={[styles.customerName, { color: theme.colors.textPrimary }]}
                >
                  {appointment.customer?.fullName || 'Customer'}
                </Text>
              </View>
              {appointment.customer?.phoneNumber || appointment.customer?.email ? (
                <Text
                  numberOfLines={1}
                  style={[styles.subText, { color: theme.colors.textMuted, paddingLeft: 19 }]}
                >
                  {appointment.customer.phoneNumber || appointment.customer.email}
                </Text>
              ) : null}
            </View>
          ) : null}

          <View style={styles.iconRow}>
            <MapPin size={13} color={theme.colors.textMuted} />
            <Text
              numberOfLines={1}
              style={[styles.subText, { color: theme.colors.textSecondary }]}
            >
              {appointment.branch?.name || 'Branch'}
            </Text>
          </View>

          <View style={styles.iconRow}>
            <Clock size={13} color={theme.colors.primary} />
            <Text
              numberOfLines={1}
              style={[styles.timeText, { color: theme.colors.textPrimary }]}
            >
              {formatDisplayDate(appointment.appointmentDate)} • {appointment.startTimeLocal} –{' '}
              {appointment.endTimeLocal} ({formatDurationLabel(appointment.totalDurationMinutes)})
            </Text>
          </View>
        </View>

        {/* Services Snapshot */}
        <View
          style={[
            styles.servicesBox,
            {
              backgroundColor: theme.colors.input,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.md,
              minHeight: isGrid ? 58 : undefined,
            },
          ]}
        >
          {(appointment.services || []).slice(0, 2).map((line) => (
            <View key={line.id} style={styles.serviceRow}>
              <Text
                numberOfLines={1}
                style={[styles.serviceName, { color: theme.colors.textPrimary }]}
              >
                {line.serviceName}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.staffName, { color: theme.colors.textMuted }]}
              >
                {line.staff?.fullName || 'Unassigned'}
              </Text>
            </View>
          ))}
          {(appointment.services?.length || 0) > 2 ? (
            <Text style={[styles.moreServices, { color: theme.colors.primary }]}>
              +{(appointment.services?.length || 0) - 2} more service(s)
            </Text>
          ) : null}
        </View>

        {/* Bottom Footer: Total & Quick Actions */}
        <View style={[styles.footerRow, { borderTopColor: theme.colors.borderSubtle }]}>
          <Text style={[styles.totalText, { color: theme.colors.textPrimary }]}>
            {formatMoney(appointment.totalAmount)}
          </Text>
          {actions ? <View style={styles.actionsWrap}>{actions}</View> : null}
        </View>
      </SMSCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  codeCol: { flex: 1, minWidth: 0, gap: 6 },
  codeLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  codeText: { fontSize: 14, fontWeight: '700', flexShrink: 1 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  metaSection: { gap: 5 },
  customerWrap: { gap: 2 },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  customerName: { fontSize: 13, fontWeight: '600', flex: 1 },
  subText: { fontSize: 12, flex: 1 },
  timeText: { fontSize: 12, fontWeight: '600', flex: 1 },
  servicesBox: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 4,
    justifyContent: 'center',
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  serviceName: { fontSize: 12, fontWeight: '500', flex: 1 },
  staffName: { fontSize: 11, maxWidth: 115 },
  moreServices: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    minHeight: 38,
  },
  totalText: { fontSize: 14, fontWeight: '700' },
  actionsWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
});
