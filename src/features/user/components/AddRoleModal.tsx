import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, ShieldPlus } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSBadge, SMSButton, SMSModal, SMSSwitch } from '@/components/ui';
import { SMSEmptyState } from '@/components/feedback';
import type { AssignUserRolePayload, AvailableRoleOption } from '../types';

export interface AddRoleModalProps {
  visible: boolean;
  onClose: () => void;
  onAssign: (payload: AssignUserRolePayload) => Promise<unknown>;
  userDisplayName: string;
  assignedRoleIds: string[];
  availableRoles: AvailableRoleOption[];
  loading?: boolean;
}

export function AddRoleModal({
  visible,
  onClose,
  onAssign,
  userDisplayName,
  assignedRoleIds,
  availableRoles,
  loading = false,
}: AddRoleModalProps) {
  const theme = useSmsTheme();
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectableRoles = availableRoles.filter(
    (r) => !assignedRoleIds.includes(r.id),
  );

  const handleClose = () => {
    if (loading) return;
    setSelectedRoleId('');
    setIsPrimary(false);
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!selectedRoleId) {
      setErrorMsg('Please select a role to assign.');
      return;
    }
    setErrorMsg(null);
    try {
      await onAssign({ roleId: selectedRoleId, isPrimary });
      handleClose();
    } catch (err) {
      setErrorMsg(
        isSmsApiError(err)
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Failed to assign role.',
      );
    }
  };

  return (
    <SMSModal
      testID="add-role-modal"
      visible={visible}
      onClose={handleClose}
      dismissOnBackdropPress={!loading}
      title="Add Role Assignment"
      subtitle={`Assigning access role to ${userDisplayName}`}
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
            testID="submit-add-role-button"
            title="Assign Role"
            variant="primary"
            loading={loading}
            disabled={!selectedRoleId || selectableRoles.length === 0}
            leftIcon={<ShieldPlus size={15} color={theme.colors.onPrimary} />}
            onPress={handleSubmit}
            style={styles.footerBtn}
          />
        </View>
      }
    >
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {selectableRoles.length === 0 ? (
          <SMSEmptyState
            title="No Available Roles"
            description="User already holds all available roles in this organization."
          />
        ) : (
          <View style={styles.stack}>
            {selectableRoles.map((role) => {
              const selected = selectedRoleId === role.id;
              const inactive = role.status !== 'active';
              return (
                <Pressable
                  key={role.id}
                  testID={`add-role-option-${role.id}`}
                  disabled={inactive}
                  onPress={() => setSelectedRoleId(role.id)}
                  style={[
                    styles.roleOption,
                    {
                      opacity: inactive ? 0.5 : 1,
                      borderColor: selected ? theme.colors.primary : theme.colors.border,
                      backgroundColor: selected
                        ? theme.colors.primarySoft
                        : theme.colors.surface,
                    },
                  ]}
                >
                  <View style={styles.roleInfo}>
                    <View style={styles.roleNameRow}>
                      <Text
                        style={{
                          color: selected
                            ? theme.colors.primary
                            : theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.sm,
                          fontWeight: theme.typography.fontWeights.bold,
                        }}
                      >
                        {role.name}
                      </Text>
                      {inactive ? (
                        <SMSBadge label="Inactive" variant="gold" size="sm" />
                      ) : null}
                    </View>
                    {role.description ? (
                      <Text
                        numberOfLines={1}
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: theme.typography.fontSizes.xs,
                          marginTop: 2,
                        }}
                      >
                        {role.description}
                      </Text>
                    ) : null}
                  </View>
                  {selected ? <Check size={16} color={theme.colors.primary} /> : null}
                </Pressable>
              );
            })}

            <SMSSwitch
              testID="add-role-primary-switch"
              label="Mark as Primary Role"
              description="Drives the default dashboard experience for this user"
              value={isPrimary}
              onValueChange={setIsPrimary}
            />
          </View>
        )}

        {errorMsg ? (
          <Text
            style={{
              color: theme.colors.danger,
              fontSize: theme.typography.fontSizes.xs,
              marginTop: 8,
            }}
          >
            {errorMsg}
          </Text>
        ) : null}
      </ScrollView>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 360,
  },
  stack: {
    gap: 10,
  },
  roleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  roleInfo: {
    flex: 1,
  },
  roleNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
