import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, ShieldPlus } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSInput, SMSModal, SMSTextarea } from '@/components/ui';
import type { CreateRolePayload, RoleSummary } from '../types';

export interface CreateRoleModalProps {
  visible: boolean;
  onClose: () => void;
  roles: RoleSummary[];
  loading?: boolean;
  onSubmit: (payload: CreateRolePayload) => Promise<unknown>;
}

export function CreateRoleModal({
  visible,
  onClose,
  roles,
  loading = false,
  onSubmit,
}: CreateRoleModalProps) {
  const theme = useSmsTheme();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [cloneFromRoleId, setCloneFromRoleId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const resetAndClose = () => {
    setName('');
    setDescription('');
    setCloneFromRoleId('');
    setError(null);
    onClose();
  };

  const handleCreate = async () => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Role name must be at least 2 characters.');
      return;
    }
    if (trimmedName.length > 80) {
      setError('Role name cannot exceed 80 characters.');
      return;
    }
    setError(null);

    try {
      await onSubmit({
        name: trimmedName,
        description: description.trim() || undefined,
        cloneFromRoleId: cloneFromRoleId || undefined,
      });
      resetAndClose();
    } catch {
      // Mutation toast handles API errors
    }
  };

  return (
    <SMSModal
      testID="create-role-modal"
      visible={visible}
      onClose={loading ? () => undefined : resetAndClose}
      dismissOnBackdropPress={!loading}
      title="Create Custom Role"
      subtitle="Define a new role or clone permissions from an existing template"
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={loading}
            onPress={resetAndClose}
            style={styles.footerBtn}
          />
          <SMSButton
            testID="submit-create-role-button"
            title="Create Role"
            variant="primary"
            loading={loading}
            leftIcon={<ShieldPlus size={16} color={theme.colors.onPrimary} />}
            onPress={handleCreate}
            style={styles.footerBtn}
          />
        </View>
      }
    >
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <SMSInput
          testID="create-role-name-input"
          label="Role Name"
          required
          placeholder="e.g. Senior Stylist Lead"
          value={name}
          onChangeText={(val) => {
            setName(val);
            if (error) setError(null);
          }}
          error={error ?? undefined}
          maxLength={80}
        />

        <SMSTextarea
          testID="create-role-description-input"
          label="Description"
          placeholder="Optional summary of responsibilities..."
          value={description}
          onChangeText={setDescription}
          maxLength={255}
          showCharCount
          minHeight={82}
          containerStyle={styles.fieldGap}
        />

        <View style={styles.fieldGap}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.semibold,
              marginBottom: 8,
            }}
          >
            Clone Permissions From (Optional)
          </Text>

          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: cloneFromRoleId === '' }}
            onPress={() => setCloneFromRoleId('')}
            style={[
              styles.cloneOption,
              {
                borderColor:
                  cloneFromRoleId === '' ? theme.colors.primary : theme.colors.border,
                backgroundColor:
                  cloneFromRoleId === '' ? theme.colors.primarySoft : theme.colors.surface,
              },
            ]}
          >
            <View style={styles.cloneTextWrap}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.semibold,
                }}
              >
                Start fresh (no permissions)
              </Text>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  marginTop: 2,
                }}
              >
                Begin with an empty permission matrix
              </Text>
            </View>
            {cloneFromRoleId === '' ? <Check size={16} color={theme.colors.primary} /> : null}
          </Pressable>

          {roles.map((r) => {
            const selected = cloneFromRoleId === r.id;
            return (
              <Pressable
                key={r.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => setCloneFromRoleId(r.id)}
                style={[
                  styles.cloneOption,
                  {
                    borderColor: selected ? theme.colors.primary : theme.colors.border,
                    backgroundColor: selected
                      ? theme.colors.primarySoft
                      : theme.colors.surface,
                  },
                ]}
              >
                <View style={styles.cloneTextWrap}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.sm,
                      fontWeight: theme.typography.fontWeights.semibold,
                    }}
                  >
                    {r.name}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: theme.typography.fontSizes.xs,
                      marginTop: 2,
                    }}
                  >
                    {r.roleType === 'system' || r.isSystem ? 'System Role' : 'Custom Role'}
                    {typeof r.permissionsCount === 'number'
                      ? ` • ${r.permissionsCount} permissions`
                      : ''}
                  </Text>
                </View>
                {selected ? <Check size={16} color={theme.colors.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 400,
  },
  fieldGap: {
    marginTop: 12,
  },
  cloneOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  cloneTextWrap: {
    flex: 1,
    paddingRight: 8,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
  },
  footerBtn: {
    flex: 1,
  },
});
