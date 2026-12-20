import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CheckCircle2,
  Delete,
  KeyRound,
  QrCode,
  User,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSAvatar, SMSBadge, SMSButton, SMSCard, SMSInput } from '@/components/ui';
import { staffAttendanceApi } from '../api/staffAttendance.api';
import type {
  CurrentlyCheckedInResponse,
  KioskPunchResponse,
} from '../types';
import { formatTimeIso } from '../utils';

export interface AttendanceKioskTabProps {
  branchId: string;
  branchName: string;
  currentlyInData?: CurrentlyCheckedInResponse | null;
  onPunchSuccess?: () => void;
}

export function AttendanceKioskTab({
  branchId,
  branchName,
  currentlyInData,
  onPunchSuccess,
}: AttendanceKioskTabProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const [employeeCode, setEmployeeCode] = useState('');
  const [pin, setPin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastPunchResult, setLastPunchResult] =
    useState<KioskPunchResponse | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const currentlyIn = currentlyInData?.data ?? [];

  const handleKeyClick = (val: string) => {
    if (val === 'backspace') {
      setPin((prev) => prev.slice(0, -1));
    } else if (val === 'clear') {
      setPin('');
    } else if (pin.length < 8) {
      setPin((prev) => (prev + val).slice(0, 8));
    }
  };

  const handlePunch = async () => {
    if (!employeeCode.trim()) {
      showToast({
        variant: 'error',
        message: 'Please enter your Employee Code.',
      });
      return;
    }
    if (!pin || pin.length < 4) {
      showToast({
        variant: 'error',
        message: 'Please enter a valid 4 to 8-digit PIN.',
      });
      return;
    }
    if (!branchId) {
      showToast({
        variant: 'error',
        message: 'No active branch selected for kiosk.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await staffAttendanceApi.punchKiosk({
        branchId,
        employeeCode: employeeCode.trim(),
        pin,
      });

      setLastPunchResult(res);
      showToast({
        variant: 'success',
        message: res?.message || 'Punch processed successfully.',
      });
      setPin('');
      setEmployeeCode('');
      onPunchSuccess?.();

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setLastPunchResult(null);
      }, 6000);
    } catch (err) {
      const message = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Incorrect PIN or punch failed.';
      showToast({ variant: 'error', message });
      setPin('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View testID="attendance-kiosk-tab" style={styles.container}>
      <SMSCard style={styles.terminalCard}>
        <View
          style={[
            styles.terminalHeader,
            { borderBottomColor: theme.colors.borderSubtle },
          ]}
        >
          <View style={styles.headerTextWrap}>
            <View style={styles.kioskLabelRow}>
              <QrCode size={14} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.primary,
                  fontSize: 11,
                  fontWeight: '800',
                  textTransform: 'uppercase',
                }}
              >
                Front-Desk Attendance Kiosk
              </Text>
            </View>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 18,
                fontWeight: '800',
              }}
            >
              {branchName || 'Branch Terminal'}
            </Text>
          </View>
          <SMSBadge label="Online" variant="success" showDot />
        </View>

        {lastPunchResult ? (
          <View
            testID="kiosk-last-punch-banner"
            style={[
              styles.resultBanner,
              {
                backgroundColor: theme.colors.successSoft,
                borderColor: theme.colors.success,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <CheckCircle2 size={22} color={theme.colors.success} />
            <View style={styles.resultText}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 14,
                  fontWeight: '700',
                }}
              >
                {lastPunchResult.staffName} ({lastPunchResult.employeeCode})
              </Text>
              <Text style={{ color: theme.colors.success, fontSize: 12 }}>
                {lastPunchResult.message || 'Punch recorded successfully.'}
              </Text>
            </View>
            <SMSBadge
              label={
                lastPunchResult.action === 'check_in' ? 'CLOCK IN' : 'CLOCK OUT'
              }
              variant="success"
              size="sm"
            />
          </View>
        ) : null}

        <SMSInput
          testID="kiosk-employee-code-input"
          label="Step 1: Enter Employee Code"
          required
          placeholder="e.g. EMP-001"
          value={employeeCode}
          onChangeText={(txt) => setEmployeeCode(txt.toUpperCase().slice(0, 20))}
          autoCapitalize="characters"
          maxLength={20}
          leftIcon={<User size={16} color={theme.colors.textMuted} />}
          helperText={`${employeeCode.length}/20`}
        />

        <SMSInput
          testID="kiosk-pin-input"
          label="Step 2: Enter Staff PIN (4 to 8 Digits)"
          required
          placeholder="Enter digits or use keypad below"
          value={pin}
          onChangeText={(txt) => setPin(txt.replace(/\D/g, '').slice(0, 8))}
          keyboardType="numeric"
          secureTextEntry
          maxLength={8}
          leftIcon={<KeyRound size={16} color={theme.colors.textMuted} />}
          helperText={`${pin.length}/8`}
        />

        <View
          style={[
            styles.dotsBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
            <View
              key={idx}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    pin.length > idx
                      ? theme.colors.primary
                      : theme.colors.border,
                },
              ]}
            />
          ))}
        </View>

        <View style={styles.keypad}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <Pressable
              key={num}
              testID={`kiosk-key-${num}`}
              onPress={() => handleKeyClick(String(num))}
              style={[
                styles.keyBtn,
                {
                  backgroundColor: theme.colors.cardHover,
                  borderColor: theme.colors.borderSubtle,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 20,
                  fontWeight: '800',
                }}
              >
                {num}
              </Text>
            </Pressable>
          ))}

          <Pressable
            testID="kiosk-key-clear"
            onPress={() => handleKeyClick('clear')}
            style={[
              styles.keyBtn,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text
              style={{
                color: theme.colors.danger,
                fontSize: 12,
                fontWeight: '800',
              }}
            >
              CLEAR
            </Text>
          </Pressable>

          <Pressable
            testID="kiosk-key-0"
            onPress={() => handleKeyClick('0')}
            style={[
              styles.keyBtn,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 20,
                fontWeight: '800',
              }}
            >
              0
            </Text>
          </Pressable>

          <Pressable
            testID="kiosk-key-backspace"
            onPress={() => handleKeyClick('backspace')}
            style={[
              styles.keyBtn,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Delete size={20} color={theme.colors.textSecondary} />
          </Pressable>
        </View>

        <SMSButton
          testID="kiosk-submit-btn"
          title={
            isSubmitting ? 'Verifying PIN...' : 'Confirm Clock In / Clock Out'
          }
          variant="primary"
          size="lg"
          loading={isSubmitting}
          disabled={!employeeCode.trim() || !pin}
          leftIcon={<CheckCircle2 size={16} color="#FFFFFF" />}
          onPress={() => void handlePunch()}
          fullWidth
        />
      </SMSCard>

      <SMSCard style={styles.liveCard}>
        <View style={styles.liveHeader}>
          <View
            style={[styles.liveDot, { backgroundColor: theme.colors.success }]}
          />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 15,
              fontWeight: '700',
              flex: 1,
            }}
          >
            Currently Clocked In ({currentlyIn.length})
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Live View
          </Text>
        </View>

        {currentlyIn.length === 0 ? (
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: 12,
              textAlign: 'center',
              paddingVertical: 14,
            }}
          >
            No employees currently clocked in at this terminal.
          </Text>
        ) : (
          <View style={styles.liveList}>
            {currentlyIn.map((item) => (
              <View
                key={item.attendanceId}
                style={[
                  styles.liveRow,
                  {
                    backgroundColor: theme.colors.cardHover,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <SMSAvatar
                  name={item.fullName}
                  uri={item.profilePhotoUrl}
                  size="sm"
                />
                <View style={styles.liveInfo}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 13,
                      fontWeight: '700',
                    }}
                  >
                    {item.fullName}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    ID: {item.employeeCode}
                  </Text>
                </View>
                <View style={styles.liveRight}>
                  <Text
                    style={{
                      color: theme.colors.success,
                      fontSize: 12,
                      fontWeight: '800',
                    }}
                  >
                    {item.currentDurationFormatted}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    Since {formatTimeIso(item.checkInAt)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </SMSCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  terminalCard: { gap: 12 },
  terminalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  headerTextWrap: { flex: 1, gap: 2 },
  kioskLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  resultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  resultText: { flex: 1, gap: 2 },
  dotsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderWidth: 1,
  },
  dot: { width: 11, height: 11, borderRadius: 6 },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  keyBtn: {
    width: '31%',
    height: 52,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveCard: { gap: 10 },
  liveHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveList: { gap: 8 },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  liveInfo: { flex: 1, gap: 2 },
  liveRight: { alignItems: 'flex-end', gap: 2 },
});
