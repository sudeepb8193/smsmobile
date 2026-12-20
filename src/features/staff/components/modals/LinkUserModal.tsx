import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import { SMSLoading } from '@/components/feedback';
import { SMSButton, SMSCard, SMSModal } from '@/components/ui';
import { userApi } from '@/features/user';
import { queryKeys } from '@/lib/query/queryKeys';
import type { StaffRecord } from '../../types';

export interface LinkUserModalProps {
  visible: boolean;
  onClose: () => void;
  staff: StaffRecord | null;
  onLink: (userId: string) => Promise<void> | void;
  loading?: boolean;
  existingStaffList?: StaffRecord[];
}

export function LinkUserModal(props: LinkUserModalProps) {
  if (!props.visible || !props.staff) return null;
  return (
    <LinkUserModalBody
      key={props.staff.id}
      {...props}
      staff={props.staff}
    />
  );
}

function LinkUserModalBody({
  visible,
  onClose,
  staff,
  onLink,
  loading = false,
  existingStaffList = [],
}: LinkUserModalProps & { staff: StaffRecord }) {
  const theme = useSmsTheme();
  const [selectedUserId, setSelectedUserId] = useState('');
  const [error, setError] = useState('');

  const linkedUserIds = useMemo(() => {
    const ids = new Set<string>();
    existingStaffList.forEach((s) => {
      if (s.id !== staff.id) {
        if (s.userId) ids.add(s.userId);
        if (s.user?.id) ids.add(s.user.id);
      }
    });
    return ids;
  }, [existingStaffList, staff.id]);

  const usersQuery = useQuery({
    queryKey: queryKeys.users.list(staff.organizationId, {
      limit: 25,
      context: 'staff-link',
    }),
    queryFn: () =>
      userApi.getUsers({
        organizationId: staff.organizationId,
        limit: 25,
        status: 'active',
      }),
    enabled: Boolean(visible && staff.organizationId),
  });

  const availableUsers = useMemo(() => {
    const items = usersQuery.data?.items ?? [];
    return items.filter((u) => {
      if (linkedUserIds.has(u.id)) return false;
      return true;
    });
  }, [usersQuery.data, linkedUserIds]);

  const handleSubmit = async () => {
    if (!selectedUserId) {
      setError('Please select a user account to link');
      return;
    }
    setError('');
    await onLink(selectedUserId);
  };

  return (
    <SMSModal
      testID="staff-link-user-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={`Link Login Account – ${staff.fullName}`}
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={loading}
            style={styles.btn}
          />
          <SMSButton
            testID="staff-link-user-submit-btn"
            title="Link Account"
            variant="primary"
            loading={loading}
            disabled={usersQuery.isLoading || availableUsers.length === 0}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <Text
          style={{
            color: theme.colors.textSecondary,
            fontSize: theme.typography.fontSizes.xs,
            lineHeight: 18,
          }}
        >
          Linking an employee profile to a user account allows this person to log in with their assigned roles and permissions.
        </Text>

        {usersQuery.isLoading ? (
          <SMSLoading label="Loading available user accounts..." />
        ) : usersQuery.isError ? (
          <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
            Unable to load users list.
          </Text>
        ) : availableUsers.length === 0 ? (
          <SMSCard style={styles.emptyBox}>
            <Users size={20} color={theme.colors.textMuted} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
                textAlign: 'center',
              }}
            >
              No Unlinked User Accounts Available
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 11,
                textAlign: 'center',
              }}
            >
              All active user accounts in your organization are already linked to employee records.
            </Text>
          </SMSCard>
        ) : (
          <SMSDropdown
            testID="staff-link-user-select"
            label="Select User Account"
            required
            searchable
            placeholder="Search user account by name or email..."
            options={availableUsers.map((u) => ({
              value: u.id,
              label: `${u.displayName || u.email} (${u.email ?? ''})`,
            }))}
            value={selectedUserId}
            error={error}
            onChange={(val) => {
              setSelectedUserId(val);
              if (error) setError('');
            }}
          />
        )}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  emptyBox: { alignItems: 'center', gap: 6, paddingVertical: 18 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
