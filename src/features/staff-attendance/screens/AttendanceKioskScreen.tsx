import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, Shield, Store } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, useBranch } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS, hasRole } from '@/lib/permissions';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDropdown } from '@/components/forms';
import { SMSBadge, SMSCard } from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import { AttendanceKioskTab } from '../components/AttendanceKioskTab';
import { useCurrentlyCheckedInQuery } from '../api/staffAttendance.queries';

export function AttendanceKioskScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { user } = useAuth();
  const { branches, selectedBranch, selectedOrganization } = useBranch();

  const isSuperAdmin = hasRole(user, [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN]);
  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? null
    : user?.organizationId ?? selectedOrganization?.id ?? null;

  const [branchOverrideId, setBranchOverrideId] = useState<string>('');
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());

  const selectedBranchId = useMemo(
    () => branchOverrideId || selectedBranch?.id || branches[0]?.id || '',
    [branchOverrideId, selectedBranch?.id, branches],
  );

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) ?? null,
    [branches, selectedBranchId],
  );

  const currentlyInQuery = useCurrentlyCheckedInQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    Boolean(selectedBranchId),
    15_000,
  );

  return (
    <RoutePermissionGate
      title="Attendance Kiosk"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
        ],
      }}
    >
      <SMSScreen
        scrollable
        header={
          <AppHeader
            testID="attendance-kiosk-header"
            title="Attendance Terminal"
            subtitle={
              activeBranch
                ? `${activeBranch.name} • Self-Service PIN Kiosk`
                : 'Secure Self-Service Check-In & Check-Out Kiosk'
            }
            onBackPress={() => router.back()}
          />
        }
      >
        <View style={styles.container}>
          <SMSCard style={styles.clockCard}>
            <View style={styles.clockRow}>
              <View style={styles.clockLeft}>
                <Shield size={16} color={theme.colors.success} />
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: 13,
                    fontWeight: '700',
                  }}
                >
                  Front-Desk Attendance Terminal
                </Text>
              </View>
              <SMSBadge label="PIN Protected" variant="success" size="sm" />
            </View>

            <View style={styles.timeRow}>
              <Clock size={16} color={theme.colors.primary} />
              <Text
                testID="kiosk-live-clock"
                style={{
                  color: theme.colors.primary,
                  fontSize: 20,
                  fontWeight: '800',
                }}
              >
                {currentTime.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                {currentTime.toLocaleDateString(undefined, {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </Text>
            </View>

            {branches.length > 1 ? (
              <SMSDropdown
                testID="kiosk-branch-select"
                label="Kiosk Branch"
                options={branches.map((b) => ({
                  value: b.id,
                  label: `${b.name}${b.code ? ` (${b.code})` : ''}`,
                }))}
                value={selectedBranchId}
                onChange={setBranchOverrideId}
              />
            ) : null}
          </SMSCard>

          <AttendanceKioskTab
            branchId={selectedBranchId}
            branchName={activeBranch?.name ?? 'Current Branch'}
            currentlyInData={currentlyInQuery.data}
            onPunchSuccess={() => {
              void currentlyInQuery.refetch();
            }}
          />

          <View
            style={[
              styles.footerBanner,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Store size={14} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 11, flex: 1 }}>
              Active Location:{' '}
              <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
                {activeBranch?.name ?? 'Default Branch'}
              </Text>{' '}
              • Protected by PIN Verification & IP Audit Protection
            </Text>
          </View>
        </View>
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, paddingBottom: 24 },
  clockCard: { gap: 10 },
  clockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  clockLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  footerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
});
