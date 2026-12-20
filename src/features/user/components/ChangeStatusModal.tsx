import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, CheckCircle2, Clock, UserX } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSBadge, SMSButton, SMSModal, SMSTextarea } from '@/components/ui';
import type { ChangeUserStatusPayload, UserSummary } from '../types';

export interface ChangeStatusModalProps {
  visible: boolean;
  targetUser: UserSummary | null;
  currentUserId?: string | null;
  onClose: () => void;
  onSubmit: (userId: string, payload: ChangeUserStatusPayload) => Promise<unknown>;
  loading?: boolean;
}

export function ChangeStatusModal({
  visible,
  targetUser,
  currentUserId,
  onClose,
  onSubmit,
  loading = false,
}: ChangeStatusModalProps) {
  const theme = useSmsTheme();
  const [draftUserId, setDraftUserId] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<'active' | 'suspended' | 'deactivated'>(
    'deactivated',
  );
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentStatus = targetUser?.status ?? 'active';
  const defaultNextStatus = currentStatus === 'active' ? 'deactivated' : 'active';
  const activeId = targetUser?.id ?? null;

  const resolvedStatus =
    draftUserId === activeId ? selectedStatus : defaultNextStatus;
  const resolvedReason = draftUserId === activeId ? reason : '';

  const isSelf = Boolean(targetUser?.id && currentUserId && targetUser.id === currentUserId);
  const isDeactivating =
    resolvedStatus === 'deactivated' || resolvedStatus === 'suspended';

  const handleClose = () => {
    if (loading) return;
    setDraftUserId(null);
    setReason('');
    setErrorMsg(null);
    onClose();
  };

  const handleConfirm = async () => {
    if (!targetUser) return;
    if (isSelf && isDeactivating) {
      setErrorMsg('You cannot deactivate or suspend your own account.');
      return;
    }
    setErrorMsg(null);
    try {
      await onSubmit(targetUser.id, {
        status: resolvedStatus,
        reason: resolvedReason.trim() || undefined,
      });
      handleClose();
    } catch (err) {
      const msg = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Failed to update user status.';
      setErrorMsg(msg);
    }
  };

  return (
    <SMSModal
      testID="change-status-modal"
      visible={visible && Boolean(targetUser)}
      onClose={handleClose}
      dismissOnBackdropPress={!loading}
      title={
        currentStatus === 'active'
          ? 'Deactivate / Suspend User'
          : 'Reactivate User Account'
      }
      subtitle={targetUser?.displayName}
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={loading}
            onPress={handleClose}
            style={styles.footerBtn}
          />
          <SMSButton
            testID="submit-change-status-button"
            title={
              resolvedStatus === 'deactivated'
                ? 'Deactivate'
                : resolvedStatus === 'suspended'
                  ? 'Suspend'
                  : 'Reactivate'
            }
            variant={resolvedStatus === 'deactivated' ? 'danger' : 'primary'}
            loading={loading}
            disabled={isSelf && isDeactivating}
            onPress={handleConfirm}
            style={styles.footerBtn}
          />
        </View>
      }
    >
      <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll}>
        {targetUser ? (
          <View style={styles.stack}>
            <View
              style={[
                styles.userBox,
                {
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.input,
                },
              ]}
            >
              <View style={styles.userBoxText}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {targetUser.displayName}
                </Text>
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                  }}
                >
                  {targetUser.email || targetUser.phoneNumber || 'No contact'}
                </Text>
              </View>
              <SMSBadge
                label={currentStatus.replace('_', ' ')}
                variant={currentStatus === 'active' ? 'success' : 'neutral'}
                size="sm"
              />
            </View>

            {isSelf && isDeactivating ? (
              <View
                testID="self-deactivate-guard-alert"
                style={[
                  styles.alertBox,
                  {
                    backgroundColor: theme.colors.goldSoft,
                    borderColor: theme.colors.gold,
                  },
                ]}
              >
                <AlertTriangle size={16} color={theme.colors.goldText} />
                <Text
                  style={{
                    flex: 1,
                    color: theme.colors.goldText,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.semibold,
                  }}
                >
                  Self-Action Prohibited: You cannot deactivate or suspend your own active account.
                </Text>
              </View>
            ) : null}

            {currentStatus === 'active' ? (
              <View style={styles.choiceRow}>
                <Pressable
                  testID="status-choice-deactivated"
                  onPress={() => {
                    setDraftUserId(activeId);
                    setSelectedStatus('deactivated');
                  }}
                  style={[
                    styles.choiceCard,
                    {
                      borderColor:
                        resolvedStatus === 'deactivated'
                          ? theme.colors.danger
                          : theme.colors.border,
                      backgroundColor:
                        resolvedStatus === 'deactivated'
                          ? theme.colors.dangerSoft
                          : theme.colors.surface,
                    },
                  ]}
                >
                  <View style={styles.choiceHeader}>
                    <UserX size={15} color={theme.colors.danger} />
                    <Text
                      style={{
                        color: theme.colors.danger,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      Deactivate
                    </Text>
                  </View>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Revokes login access permanently while retaining audit history.
                  </Text>
                </Pressable>

                <Pressable
                  testID="status-choice-suspended"
                  onPress={() => {
                    setDraftUserId(activeId);
                    setSelectedStatus('suspended');
                  }}
                  style={[
                    styles.choiceCard,
                    {
                      borderColor:
                        resolvedStatus === 'suspended'
                          ? theme.colors.gold
                          : theme.colors.border,
                      backgroundColor:
                        resolvedStatus === 'suspended'
                          ? theme.colors.goldSoft
                          : theme.colors.surface,
                    },
                  ]}
                >
                  <View style={styles.choiceHeader}>
                    <Clock size={15} color={theme.colors.goldText} />
                    <Text
                      style={{
                        color: theme.colors.goldText,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      Suspend
                    </Text>
                  </View>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Temporarily freezes authentication during leave or review.
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View
                style={[
                  styles.alertBox,
                  {
                    backgroundColor: theme.colors.successSoft,
                    borderColor: theme.colors.success,
                  },
                ]}
              >
                <CheckCircle2 size={16} color={theme.colors.success} />
                <Text
                  style={{
                    flex: 1,
                    color: theme.colors.success,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.semibold,
                  }}
                >
                  Reactivating immediately restores login access with existing roles.
                </Text>
              </View>
            )}

            <SMSTextarea
              testID="change-status-reason-input"
              label="Audit Reason (Optional)"
              placeholder="Reason for status change..."
              value={resolvedReason}
              onChangeText={(val) => {
                setDraftUserId(activeId);
                setReason(val);
              }}
              maxLength={255}
              showCharCount
              minHeight={78}
            />

            {errorMsg ? (
              <Text style={{ color: theme.colors.danger, fontSize: theme.typography.fontSizes.xs }}>
                {errorMsg}
              </Text>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 400,
  },
  stack: {
    gap: 12,
  },
  userBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  userBoxText: {
    flex: 1,
  },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  choiceRow: {
    flexDirection: 'row',
    gap: 8,
  },
  choiceCard: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  choiceHeader: {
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
