import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, AlertTriangle } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSModal } from '@/components/ui';
import type { UserSummary } from '../types';

export interface DeleteUserModalProps {
  visible: boolean;
  user: UserSummary | null;
  blockerInfo: Record<string, unknown> | null;
  loading?: boolean;
  onClose: () => void;
  onConfirmDelete: () => Promise<void> | void;
  onSwitchToDeactivate: (user: UserSummary) => void;
}

export function DeleteUserModal({
  visible,
  user,
  blockerInfo,
  loading = false,
  onClose,
  onConfirmDelete,
  onSwitchToDeactivate,
}: DeleteUserModalProps) {
  const theme = useSmsTheme();

  return (
    <SMSModal
      testID="delete-user-modal"
      visible={visible && Boolean(user)}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={blockerInfo ? 'Cannot Delete User Account' : 'Delete User Account'}
      subtitle={user?.displayName}
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={loading}
            onPress={onClose}
            style={styles.footerBtn}
          />
          {blockerInfo && user ? (
            <SMSButton
              testID="deactivate-instead-button"
              title="Deactivate Instead"
              variant="primary"
              onPress={() => onSwitchToDeactivate(user)}
              style={styles.footerBtn}
            />
          ) : (
            <SMSButton
              testID="confirm-delete-user-button"
              title="Confirm Delete"
              variant="danger"
              loading={loading}
              onPress={() => {
                void onConfirmDelete();
              }}
              style={styles.footerBtn}
            />
          )}
        </View>
      }
    >
      <ScrollView style={styles.scroll}>
        {user ? (
          <View style={styles.stack}>
            <View
              style={[
                styles.targetBanner,
                {
                  backgroundColor: theme.colors.dangerSoft,
                  borderColor: theme.colors.danger,
                },
              ]}
            >
              <AlertTriangle size={18} color={theme.colors.danger} />
              <View style={styles.targetText}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {user.displayName}
                </Text>
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                  }}
                >
                  {user.email || user.phoneNumber || 'No contact'}
                </Text>
              </View>
            </View>

            {blockerInfo ? (
              <View
                testID="delete-user-blocker-box"
                style={[
                  styles.blockerCard,
                  {
                    backgroundColor: theme.colors.goldSoft,
                    borderColor: theme.colors.gold,
                  },
                ]}
              >
                <View style={styles.blockerHeader}>
                  <AlertCircle size={15} color={theme.colors.goldText} />
                  <Text
                    style={{
                      color: theme.colors.goldText,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    Historical Records Blocker
                  </Text>
                </View>
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: theme.typography.fontSizes.xs,
                  }}
                >
                  This user has historical transactions, appointments, or audit logs attached. Deactivate the account instead to revoke access without breaking audit history.
                </Text>

                <View
                  style={[
                    styles.blockerMetrics,
                    { backgroundColor: theme.colors.input },
                  ]}
                >
                  {Object.entries(blockerInfo)
                    .filter(([, v]) =>
                      typeof v === 'number' ? v > 0 : typeof v === 'string',
                    )
                    .map(([k, v]) => (
                      <View key={k} style={styles.metricRow}>
                        <Text
                          style={{
                            color: theme.colors.textMuted,
                            fontSize: 11,
                          }}
                        >
                          {k.replace(/([A-Z])/g, ' $1').trim()}
                        </Text>
                        <Text
                          style={{
                            color: theme.colors.textPrimary,
                            fontSize: 11,
                            fontWeight: theme.typography.fontWeights.bold,
                          }}
                        >
                          {String(v)}
                        </Text>
                      </View>
                    ))}
                </View>
              </View>
            ) : (
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                Are you sure you want to delete this account? Session tokens and active role assignments will be revoked cleanly.
              </Text>
            )}
          </View>
        ) : null}
      </ScrollView>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 340,
  },
  stack: {
    gap: 10,
  },
  targetBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  targetText: {
    flex: 1,
  },
  blockerCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  blockerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  blockerMetrics: {
    borderRadius: 8,
    padding: 8,
    gap: 4,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  footerBtn: {
    flex: 1,
  },
});
