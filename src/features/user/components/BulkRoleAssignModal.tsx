import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, CheckCircle2, Users } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSBadge, SMSButton, SMSCheckbox, SMSModal, SMSSwitch } from '@/components/ui';
import { SMSSearchInput } from '@/components/forms';
import type {
  AvailableRoleOption,
  BulkAssignRolePayload,
  BulkAssignRoleResponse,
  UserSummary,
} from '../types';

export interface BulkRoleAssignModalProps {
  visible: boolean;
  onClose: () => void;
  users: UserSummary[];
  availableRoles: AvailableRoleOption[];
  loading?: boolean;
  onSubmit: (payload: BulkAssignRolePayload) => Promise<BulkAssignRoleResponse>;
}

export function BulkRoleAssignModal({
  visible,
  onClose,
  users,
  availableRoles,
  loading = false,
  onSubmit,
}: BulkRoleAssignModalProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultSummary, setResultSummary] = useState<BulkAssignRoleResponse | null>(null);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName?.toLowerCase().includes(q) ||
        (u.email ?? '').toLowerCase().includes(q),
    );
  }, [searchQuery, users]);

  const handleClose = () => {
    if (loading) return;
    setSelectedUserIds([]);
    setSelectedRoleId('');
    setIsPrimary(false);
    setSearchQuery('');
    setErrorMsg(null);
    setResultSummary(null);
    onClose();
  };

  const toggleUser = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    if (selectedUserIds.length === filteredUsers.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(filteredUsers.map((u) => u.id));
    }
  };

  const handleSubmit = async () => {
    if (selectedUserIds.length === 0) {
      setErrorMsg('Please select at least one user.');
      return;
    }
    if (!selectedRoleId) {
      setErrorMsg('Please choose a target role to assign.');
      return;
    }
    setErrorMsg(null);
    try {
      const res = await onSubmit({
        userIds: selectedUserIds,
        roleId: selectedRoleId,
        isPrimary,
      });
      setResultSummary(res);
      showToast({
        variant: 'success',
        message: `Role assigned to ${res.assignedCount} user(s).`,
      });
    } catch (err) {
      const msg = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Failed to assign bulk roles.';
      setErrorMsg(msg);
      showToast({ variant: 'error', message: msg });
    }
  };

  return (
    <SMSModal
      testID="bulk-role-assign-modal"
      visible={visible}
      onClose={handleClose}
      dismissOnBackdropPress={!loading}
      title="Bulk Role Assignment"
      subtitle="Update roles for multiple team members simultaneously"
      footer={
        resultSummary ? (
          <SMSButton
            testID="bulk-assign-done-btn"
            title="Done"
            variant="primary"
            onPress={handleClose}
            fullWidth
          />
        ) : (
          <View style={styles.footerRow}>
            <SMSButton
              title="Cancel"
              variant="outline"
              disabled={loading}
              onPress={handleClose}
              style={styles.footerBtn}
            />
            <SMSButton
              testID="submit-bulk-assign-button"
              title={`Assign (${selectedUserIds.length})`}
              variant="primary"
              loading={loading}
              disabled={selectedUserIds.length === 0 || !selectedRoleId}
              leftIcon={<Users size={15} color={theme.colors.onPrimary} />}
              onPress={handleSubmit}
              style={styles.footerBtn}
            />
          </View>
        )
      }
    >
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {resultSummary ? (
          <View
            testID="bulk-assign-summary"
            style={[
              styles.summaryBox,
              {
                backgroundColor: theme.colors.successSoft,
                borderColor: theme.colors.success,
              },
            ]}
          >
            <View style={styles.summaryHeader}>
              <CheckCircle2 size={18} color={theme.colors.success} />
              <Text
                style={{
                  color: theme.colors.success,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Bulk Assignment Complete
              </Text>
            </View>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                marginTop: 6,
              }}
            >
              Assigned {resultSummary.roleName ?? 'selected role'} to{' '}
              {resultSummary.assignedCount} of {resultSummary.totalRequested} user(s).
            </Text>
            {resultSummary.skippedCount > 0 ? (
              <Text
                style={{
                  color: theme.colors.goldText,
                  fontSize: theme.typography.fontSizes.xs,
                  marginTop: 4,
                }}
              >
                {resultSummary.skippedCount} skipped (already assigned or ineligible).
              </Text>
            ) : null}
          </View>
        ) : (
          <View style={styles.stack}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              1. Select Target Role *
            </Text>

            <View style={styles.rolesWrap}>
              {availableRoles.map((role) => {
                const selected = selectedRoleId === role.id;
                const inactive = role.status !== 'active';
                return (
                  <Pressable
                    key={role.id}
                    testID={`bulk-role-option-${role.id}`}
                    disabled={inactive}
                    onPress={() => setSelectedRoleId(role.id)}
                    style={[
                      styles.roleChip,
                      {
                        opacity: inactive ? 0.5 : 1,
                        borderColor: selected
                          ? theme.colors.primary
                          : theme.colors.border,
                        backgroundColor: selected
                          ? theme.colors.primarySoft
                          : theme.colors.surface,
                      },
                    ]}
                  >
                    {selected ? <Check size={12} color={theme.colors.primary} /> : null}
                    <Text
                      style={{
                        color: selected
                          ? theme.colors.primary
                          : theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.semibold,
                      }}
                    >
                      {role.name}
                    </Text>
                    {inactive ? (
                      <SMSBadge label="Inactive" variant="gold" size="sm" />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            <SMSSwitch
              label="Set as Primary Role for target users"
              value={isPrimary}
              onValueChange={setIsPrimary}
            />

            <View style={styles.usersHeader}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                2. Select Users ({selectedUserIds.length} of {users.length})
              </Text>
              <SMSButton
                title={
                  selectedUserIds.length === filteredUsers.length &&
                  filteredUsers.length > 0
                    ? 'Deselect All'
                    : 'Select All'
                }
                variant="ghost"
                size="sm"
                onPress={toggleSelectAll}
              />
            </View>

            <SMSSearchInput
              placeholder="Filter users by name or email..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />

            <View
              style={[
                styles.userListBox,
                {
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surface,
                },
              ]}
            >
              {filteredUsers.length === 0 ? (
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                    padding: 12,
                  }}
                >
                  No users match your search.
                </Text>
              ) : (
                filteredUsers.map((u) => {
                  const checked = selectedUserIds.includes(u.id);
                  return (
                    <View
                      key={u.id}
                      style={[
                        styles.userCheckRow,
                        { borderBottomColor: theme.colors.borderSubtle },
                      ]}
                    >
                      <SMSCheckbox
                        testID={`bulk-user-check-${u.id}`}
                        checked={checked}
                        onChange={() => toggleUser(u.id)}
                        label={u.displayName}
                        description={u.email || u.phoneNumber || 'No contact'}
                      />
                    </View>
                  );
                })
              )}
            </View>

            {errorMsg ? (
              <Text
                style={{
                  color: theme.colors.danger,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                {errorMsg}
              </Text>
            ) : null}
          </View>
        )}
      </ScrollView>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 430,
  },
  stack: {
    gap: 10,
  },
  rolesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  usersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  userListBox: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  userCheckRow: {
    borderBottomWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  summaryBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  summaryHeader: {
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
