import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { isSmsApiError } from '@/lib/api/errors';
import { queryKeys } from '@/lib/query/queryKeys';
import { SMSBadge, SMSButton, SMSModal } from '@/components/ui';
import { SMSLoading } from '@/components/feedback';
import { userApi } from '../api/user.api';
import type { UserRoleRef } from '../types';

export interface RemoveRoleImpactModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirmRemove: (roleId: string) => Promise<unknown>;
  userId?: string | null;
  userDisplayName?: string;
  roleToRemove: UserRoleRef | null;
  loading?: boolean;
}

export function RemoveRoleImpactModal({
  visible,
  onClose,
  onConfirmRemove,
  userId,
  userDisplayName = '',
  roleToRemove,
  loading = false,
}: RemoveRoleImpactModalProps) {
  const theme = useSmsTheme();
  const targetRoleId = roleToRemove ? roleToRemove.roleId || roleToRemove.id : null;

  const impactQuery = useQuery({
    queryKey: queryKeys.users.removalImpact(userId ?? 'none', targetRoleId ?? 'none'),
    queryFn: () => userApi.getRoleRemovalImpact(userId!, targetRoleId!),
    enabled: Boolean(visible && userId && targetRoleId),
  });

  const impact = impactQuery.data ?? null;
  const isLastRole = Boolean(impact?.isLastRole);

  const handleConfirm = async () => {
    if (!targetRoleId || isLastRole) return;
    await onConfirmRemove(targetRoleId);
    onClose();
  };

  const errorMessage = impactQuery.error
    ? isSmsApiError(impactQuery.error)
      ? impactQuery.error.message
      : 'Failed to calculate role removal impact.'
    : null;

  return (
    <SMSModal
      testID="remove-role-impact-modal"
      visible={visible && Boolean(roleToRemove)}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={isLastRole ? 'Role Removal Blocked' : 'Confirm Role Removal Impact'}
      subtitle={
        roleToRemove ? `${roleToRemove.name} • ${userDisplayName}` : undefined
      }
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title={isLastRole ? 'Close' : 'Cancel'}
            variant="outline"
            disabled={loading}
            onPress={onClose}
            style={styles.footerBtn}
          />
          {!isLastRole ? (
            <SMSButton
              testID="confirm-remove-role-button"
              title="Confirm Removal"
              variant="danger"
              loading={loading}
              disabled={impactQuery.isLoading || Boolean(errorMessage)}
              onPress={() => {
                void handleConfirm().catch(() => undefined);
              }}
              style={styles.footerBtn}
            />
          ) : null}
        </View>
      }
    >
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {impactQuery.isLoading ? (
          <SMSLoading label="Calculating permission impact summary..." />
        ) : errorMessage ? (
          <Text style={{ color: theme.colors.danger, fontSize: theme.typography.fontSizes.xs }}>
            {errorMessage}
          </Text>
        ) : isLastRole ? (
          <View
            testID="last-role-blocked-banner"
            style={[
              styles.alertBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
              },
            ]}
          >
            <ShieldAlert size={20} color={theme.colors.danger} />
            <View style={styles.alertTextWrap}>
              <Text
                style={{
                  color: theme.colors.danger,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Cannot Remove Only Remaining Role
              </Text>
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  marginTop: 4,
                }}
              >
                A user must hold at least one active role to retain login access. Deactivate the account instead if all access should be revoked.
              </Text>
            </View>
          </View>
        ) : impact ? (
          <View style={styles.stack}>
            <View
              style={[
                styles.alertBox,
                {
                  backgroundColor: theme.colors.goldSoft,
                  borderColor: theme.colors.gold,
                },
              ]}
            >
              <Info size={18} color={theme.colors.goldText} />
              <View style={styles.alertTextWrap}>
                <Text
                  style={{
                    color: theme.colors.goldText,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  Access Loss Warning
                </Text>
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: theme.typography.fontSizes.xs,
                    marginTop: 2,
                  }}
                >
                  Removing {roleToRemove?.name} revokes {impact.lostPermissionsCount} exclusive permission(s) not granted by other roles.
                </Text>
              </View>
            </View>

            {impact.lostPermissionsCount === 0 ? (
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                No exclusive permissions will be lost.
              </Text>
            ) : (
              <View style={styles.permList}>
                {impact.lostPermissions.map((perm) => (
                  <View
                    key={perm.id || perm.permissionKey}
                    style={[
                      styles.permRow,
                      {
                        borderColor: theme.colors.borderSubtle,
                        backgroundColor: theme.colors.surface,
                      },
                    ]}
                  >
                    <View style={styles.permLeft}>
                      <AlertTriangle size={13} color={theme.colors.goldText} />
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.xs,
                          fontWeight: theme.typography.fontWeights.semibold,
                          flex: 1,
                        }}
                      >
                        {perm.label || perm.permissionKey}
                      </Text>
                    </View>
                    <SMSBadge
                      label={perm.moduleLabel || perm.moduleCode || 'Module'}
                      variant="neutral"
                      size="sm"
                    />
                  </View>
                ))}
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 380,
  },
  stack: {
    gap: 10,
  },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  alertTextWrap: {
    flex: 1,
  },
  permList: {
    gap: 6,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  permLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  footerBtn: {
    flex: 1,
  },
});
