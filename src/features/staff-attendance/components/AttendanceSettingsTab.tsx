import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Clock,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSInput,
  SMSSwitch,
} from '@/components/ui';
import { isSmsApiError } from '@/lib/api/errors';
import { staffAttendanceApi } from '../api/staffAttendance.api';
import type { AttendancePolicyRecord } from '../types';

export interface AttendanceSettingsTabProps {
  policyData?: AttendancePolicyRecord | null;
  isLoading?: boolean;
  branchId: string;
  organizationId: string | null;
  onRefresh: () => void;
  canManage?: boolean;
}

export function AttendanceSettingsTab(props: AttendanceSettingsTabProps) {
  if (props.isLoading && !props.policyData) {
    return <SMSLoading label="Loading effective attendance policy..." />;
  }

  const key = [
    props.branchId || 'org',
    props.policyData?.id ?? 'default',
    props.policyData?.lateGraceMinutes ?? 10,
    props.policyData?.earlyExitGraceMinutes ?? 10,
    props.policyData?.halfDayThresholdMinutes ?? 240,
    props.policyData?.overtimeThresholdMinutes ?? 15,
    props.policyData?.absentCutoffMinutes ?? 120,
    props.policyData?.overtimeRequiresApproval ?? true,
    props.policyData?.allowedCheckinMethods ?? '',
    props.policyData?.isBranchOverride ?? false,
  ].join('|');

  return <AttendanceSettingsForm key={key} {...props} />;
}

function parseMethods(raw?: string): string[] {
  const parts = (raw ?? '')
    .split(',')
    .map((m) => m.trim().toLowerCase())
    .filter(Boolean);
  return parts.length > 0 ? parts : ['biometric', 'geofenced_app', 'manual'];
}

function AttendanceSettingsForm({
  policyData,
  branchId,
  organizationId,
  onRefresh,
  canManage = false,
}: AttendanceSettingsTabProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const [lateGrace, setLateGrace] = useState(() =>
    String(policyData?.lateGraceMinutes ?? 10),
  );
  const [earlyExitGrace, setEarlyExitGrace] = useState(() =>
    String(policyData?.earlyExitGraceMinutes ?? 10),
  );
  const [halfDayThreshold, setHalfDayThreshold] = useState(() =>
    String(policyData?.halfDayThresholdMinutes ?? 240),
  );
  const [overtimeThreshold, setOvertimeThreshold] = useState(() =>
    String(policyData?.overtimeThresholdMinutes ?? 15),
  );
  const [overtimeApproval, setOvertimeApproval] = useState(
    () => policyData?.overtimeRequiresApproval ?? true,
  );
  const [absentCutoff, setAbsentCutoff] = useState(() =>
    String(policyData?.absentCutoffMinutes ?? 120),
  );
  const [allowedMethods, setAllowedMethods] = useState<string[]>(() =>
    parseMethods(policyData?.allowedCheckinMethods),
  );
  const [isSaving, setIsSaving] = useState(false);

  const isBranchOverride = Boolean(policyData?.isBranchOverride);

  const sanitizeDigits = (setter: (v: string) => void, maxChars: number) => {
    return (raw: string) => {
      setter(raw.replace(/\D/g, '').slice(0, maxChars));
    };
  };

  const toggleMethod = (methodKey: string) => {
    setAllowedMethods((prev) =>
      prev.includes(methodKey)
        ? prev.filter((m) => m !== methodKey)
        : [...prev, methodKey],
    );
  };

  const handleSave = async (isBranch: boolean) => {
    if (allowedMethods.length === 0) {
      showToast({
        variant: 'error',
        message: 'At least one punch capture method must be enabled.',
      });
      return;
    }

    const lateVal = Number(lateGrace);
    const earlyVal = Number(earlyExitGrace);
    const halfVal = Number(halfDayThreshold);
    const otVal = Number(overtimeThreshold);
    const absentVal = Number(absentCutoff);

    if (lateGrace === '' || Number.isNaN(lateVal) || lateVal < 0 || lateVal > 120) {
      showToast({
        variant: 'error',
        message: 'Late Grace Period must be between 0 and 120 minutes.',
      });
      return;
    }
    if (
      earlyExitGrace === '' ||
      Number.isNaN(earlyVal) ||
      earlyVal < 0 ||
      earlyVal > 120
    ) {
      showToast({
        variant: 'error',
        message: 'Early Exit Grace Period must be between 0 and 120 minutes.',
      });
      return;
    }
    if (
      halfDayThreshold === '' ||
      Number.isNaN(halfVal) ||
      halfVal < 60 ||
      halfVal > 720
    ) {
      showToast({
        variant: 'error',
        message:
          'Half-Day Threshold must be between 60 and 720 minutes (1h - 12h).',
      });
      return;
    }
    if (
      absentCutoff === '' ||
      Number.isNaN(absentVal) ||
      absentVal < 30 ||
      absentVal > 480
    ) {
      showToast({
        variant: 'error',
        message: 'Absent Cutoff must be between 30 and 480 minutes (0.5h - 8h).',
      });
      return;
    }
    if (
      overtimeThreshold === '' ||
      Number.isNaN(otVal) ||
      otVal < 0 ||
      otVal > 240
    ) {
      showToast({
        variant: 'error',
        message: 'Overtime Threshold must be between 0 and 240 minutes.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        branchId: isBranch && branchId ? branchId : undefined,
        lateGraceMinutes: lateVal,
        earlyExitGraceMinutes: earlyVal,
        halfDayThresholdMinutes: halfVal,
        overtimeThresholdMinutes: otVal,
        overtimeRequiresApproval: Boolean(overtimeApproval),
        absentCutoffMinutes: absentVal,
        allowedCheckinMethods: allowedMethods.join(','),
      };

      if (isBranch && branchId) {
        await staffAttendanceApi.saveBranchPolicy(
          branchId,
          payload,
          organizationId,
        );
        showToast({
          variant: 'success',
          message: 'Branch attendance policy override saved successfully.',
        });
      } else {
        await staffAttendanceApi.saveOrganizationPolicy(payload, organizationId);
        showToast({
          variant: 'success',
          message: 'Organization default attendance policy saved.',
        });
      }
      onRefresh();
    } catch (err) {
      const message = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Failed to save policy.';
      showToast({ variant: 'error', message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveOverride = async () => {
    if (!branchId) return;
    setIsSaving(true);
    try {
      await staffAttendanceApi.deleteBranchPolicy(branchId, organizationId);
      showToast({
        variant: 'success',
        message:
          'Branch policy override removed. Inheriting organization default.',
      });
      onRefresh();
    } catch (err) {
      const message = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Failed to remove branch override.';
      showToast({ variant: 'error', message });
    } finally {
      setIsSaving(false);
    }
  };

  const simLate = Number(lateGrace) || 10;
  const simCutoff = Number(absentCutoff) || 120;
  const simOT = Number(overtimeThreshold) || 15;
  const simCutoffHour = Math.floor((9 * 60 + simCutoff) / 60);
  const simCutoffMin = String((9 * 60 + simCutoff) % 60).padStart(2, '0');

  return (
    <View testID="attendance-settings-tab" style={styles.container}>
      <SMSCard style={styles.bannerCard}>
        <View style={styles.scopeHeader}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 13,
              fontWeight: '700',
            }}
          >
            Current Policy Resolution
          </Text>
          <SMSBadge
            label={
              isBranchOverride
                ? 'Branch Override Active'
                : 'Inheriting Org Default'
            }
            variant={isBranchOverride ? 'warning' : 'success'}
            size="sm"
          />
        </View>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          {isBranchOverride
            ? 'This branch uses custom overtime, grace, and cutoff rules.'
            : 'Branch adheres to the organization-wide attendance baseline.'}
        </Text>
        {canManage && isBranchOverride ? (
          <SMSButton
            testID="policy-revert-override-btn"
            title="Revert to Org Default"
            variant="outline"
            size="sm"
            disabled={isSaving}
            leftIcon={<RotateCcw size={14} color={theme.colors.danger} />}
            onPress={() => void handleRemoveOverride()}
          />
        ) : null}
      </SMSCard>

      <SMSCard style={styles.sectionCard}>
        <View style={styles.sectionTitle}>
          <Clock size={15} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 14,
              fontWeight: '700',
            }}
          >
            Grace Periods
          </Text>
        </View>

        <SMSInput
          testID="policy-late-grace-input"
          label="Late Grace Period (Minutes)"
          keyboardType="numeric"
          value={lateGrace}
          onChangeText={sanitizeDigits(setLateGrace, 3)}
          maxLength={3}
          placeholder="0 - 120"
          helperText="Minutes past scheduled shift start before arrival is marked Late (0 - 120 mins)."
          error={
            lateGrace !== '' && Number(lateGrace) > 120
              ? 'Late grace period cannot exceed 120 minutes'
              : undefined
          }
        />

        <SMSInput
          testID="policy-early-exit-input"
          label="Early Exit Grace Period (Minutes)"
          keyboardType="numeric"
          value={earlyExitGrace}
          onChangeText={sanitizeDigits(setEarlyExitGrace, 3)}
          maxLength={3}
          placeholder="0 - 120"
          helperText="Minutes before scheduled shift end that still counts as on-time (0 - 120 mins)."
          error={
            earlyExitGrace !== '' && Number(earlyExitGrace) > 120
              ? 'Early exit grace cannot exceed 120 minutes'
              : undefined
          }
        />
      </SMSCard>

      <SMSCard style={styles.sectionCard}>
        <View style={styles.sectionTitle}>
          <AlertTriangle size={15} color={theme.colors.warning} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 14,
              fontWeight: '700',
            }}
          >
            Half-Day & Absence Rules
          </Text>
        </View>

        <SMSInput
          testID="policy-halfday-input"
          label="Half-Day Threshold (Minutes Worked)"
          keyboardType="numeric"
          value={halfDayThreshold}
          onChangeText={sanitizeDigits(setHalfDayThreshold, 3)}
          maxLength={3}
          placeholder="60 - 720"
          helperText={`Worked duration under ${halfDayThreshold || 0} mins (${((Number(halfDayThreshold) || 0) / 60).toFixed(1)} hrs) is Half Day (60 - 720 mins).`}
          error={
            halfDayThreshold !== '' &&
            (Number(halfDayThreshold) < 60 || Number(halfDayThreshold) > 720)
              ? 'Threshold must be between 60 and 720 minutes (1h - 12h)'
              : undefined
          }
        />

        <SMSInput
          testID="policy-absent-cutoff-input"
          label="Absent Cutoff (Minutes past shift start)"
          keyboardType="numeric"
          value={absentCutoff}
          onChangeText={sanitizeDigits(setAbsentCutoff, 3)}
          maxLength={3}
          placeholder="30 - 480"
          helperText={`Pre-flags employee as Absent if no punch exists ${absentCutoff || 0}m after shift start (30 - 480 mins).`}
          error={
            absentCutoff !== '' &&
            (Number(absentCutoff) < 30 || Number(absentCutoff) > 480)
              ? 'Absent cutoff must be between 30 and 480 minutes'
              : undefined
          }
        />
      </SMSCard>

      <SMSCard style={styles.sectionCard}>
        <View style={styles.sectionTitle}>
          <ShieldCheck size={15} color={theme.colors.success} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 14,
              fontWeight: '700',
            }}
          >
            Overtime Rules
          </Text>
        </View>

        <SMSInput
          testID="policy-overtime-input"
          label="Overtime Threshold (Minutes past shift end)"
          keyboardType="numeric"
          value={overtimeThreshold}
          onChangeText={sanitizeDigits(setOvertimeThreshold, 3)}
          maxLength={3}
          placeholder="0 - 240"
          helperText="Minutes beyond scheduled shift before worked time qualifies as overtime (0 - 240 mins)."
          error={
            overtimeThreshold !== '' && Number(overtimeThreshold) > 240
              ? 'Overtime threshold cannot exceed 240 minutes (4h)'
              : undefined
          }
        />

        <SMSSwitch
          testID="policy-overtime-approval-switch"
          label="Require Manager Pre-Approval"
          description="Overtime must be formally signed off by manager before payroll inclusion."
          value={overtimeApproval}
          onValueChange={setOvertimeApproval}
          disabled={!canManage}
        />
      </SMSCard>

      <SMSCard style={styles.sectionCard}>
        <View style={styles.sectionTitle}>
          <Settings size={15} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 14,
              fontWeight: '700',
            }}
          >
            Permitted Punch Methods
          </Text>
        </View>

        <SMSSwitch
          testID="policy-method-geofenced"
          label="Geofenced Mobile App (GPS Verified)"
          description="Enforces 100m geofence radius around salon coordinates"
          value={allowedMethods.includes('geofenced_app')}
          onValueChange={() => toggleMethod('geofenced_app')}
          disabled={!canManage}
        />

        <SMSSwitch
          testID="policy-method-manual"
          label="Front-Desk Kiosk (Staff PIN Pad)"
          description="PIN-authenticated punches at salon reception terminal"
          value={allowedMethods.includes('manual')}
          onValueChange={() => toggleMethod('manual')}
          disabled={!canManage}
        />

        <SMSSwitch
          testID="policy-method-biometric"
          label="Biometric Terminal Integration"
          description="Hardware biometric device attendance webhook sync"
          value={allowedMethods.includes('biometric')}
          onValueChange={() => toggleMethod('biometric')}
          disabled={!canManage}
        />
      </SMSCard>

      <SMSCard style={styles.sectionCard}>
        <View style={styles.sectionTitle}>
          <Sparkles size={15} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.primary,
              fontSize: 12,
              fontWeight: '800',
              textTransform: 'uppercase',
            }}
          >
            Live Policy Simulator
          </Text>
        </View>

        <View
          style={[
            styles.simBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Grace Arrival Test
          </Text>
          <Text style={{ color: theme.colors.textPrimary, fontSize: 12 }}>
            Shift 9:00 AM → 09:08 AM (within {simLate}m grace) = PRESENT
          </Text>
        </View>

        <View
          style={[
            styles.simBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Late Threshold Test
          </Text>
          <Text style={{ color: theme.colors.textPrimary, fontSize: 12 }}>
            Shift 9:00 AM → 09:15 AM (past {simLate}m grace) = LATE
          </Text>
        </View>

        <View
          style={[
            styles.simBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Absence Cutoff Test
          </Text>
          <Text style={{ color: theme.colors.textPrimary, fontSize: 12 }}>
            Shift 9:00 AM with no punch at {simCutoffHour}:{simCutoffMin} AM =
            ABSENT FLAG
          </Text>
        </View>

        <View
          style={[
            styles.simBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Overtime Kick-In Test
          </Text>
          <Text style={{ color: theme.colors.textPrimary, fontSize: 12 }}>
            Shift ends 5:00 PM → Clock-out 5:{String(simOT + 15).padStart(2, '0')}{' '}
            PM = OVERTIME ACCRUED
          </Text>
        </View>
      </SMSCard>

      {canManage ? (
        <View style={styles.saveRow}>
          <SMSButton
            testID="policy-save-org-btn"
            title="Save Org Default"
            variant="secondary"
            loading={isSaving}
            onPress={() => void handleSave(false)}
            style={styles.flexBtn}
          />
          {branchId ? (
            <SMSButton
              testID="policy-save-branch-btn"
              title="Save Branch Override"
              variant="primary"
              loading={isSaving}
              leftIcon={<Save size={14} color="#FFFFFF" />}
              onPress={() => void handleSave(true)}
              style={styles.flexBtn}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  bannerCard: { gap: 8 },
  scopeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionCard: { gap: 10 },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  simBox: { borderWidth: 1, padding: 10, gap: 2 },
  saveRow: { flexDirection: 'row', gap: 10 },
  flexBtn: { flex: 1 },
});
