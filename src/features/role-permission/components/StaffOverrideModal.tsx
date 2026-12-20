import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ban, Check, ShieldCheck } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSInput, SMSModal, SMSTextarea } from '@/components/ui';
import type {
  CreateStaffOverridePayload,
  PermissionCatalogItem,
  RoleBranchOption,
  StaffOverrideType,
} from '../types';

export interface StaffOverrideModalProps {
  visible: boolean;
  onClose: () => void;
  staffName: string;
  availablePermissions: PermissionCatalogItem[];
  branches: RoleBranchOption[];
  loading?: boolean;
  onSubmit: (payload: Omit<CreateStaffOverridePayload, 'staffId'>) => Promise<unknown>;
}

type ExpiryPresetKey = 'permanent' | '24h' | '7d' | '30d' | 'custom';

function computeExpiryIso(preset: ExpiryPresetKey, customDate: string): string | null {
  if (preset === 'permanent') return null;
  if (preset === 'custom') {
    const parsed = new Date(customDate.trim());
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  const now = Date.now();
  const hours = preset === '24h' ? 24 : preset === '7d' ? 24 * 7 : 24 * 30;
  return new Date(now + hours * 3600 * 1000).toISOString();
}

export function StaffOverrideModal({
  visible,
  onClose,
  staffName,
  availablePermissions,
  branches,
  loading = false,
  onSubmit,
}: StaffOverrideModalProps) {
  const theme = useSmsTheme();

  const [overrideType, setOverrideType] = useState<StaffOverrideType>('grant');
  const [permQuery, setPermQuery] = useState('');
  const [permissionKey, setPermissionKey] = useState('');
  const [branchId, setBranchId] = useState<string>('');
  const [expiryPreset, setExpiryPreset] = useState<ExpiryPresetKey>('permanent');
  const [customExpiry, setCustomExpiry] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const filteredPermissions = useMemo(() => {
    const q = permQuery.trim().toLowerCase();
    const list = q
      ? availablePermissions.filter(
          (p) =>
            p.permissionKey.toLowerCase().includes(q) ||
            p.label.toLowerCase().includes(q),
        )
      : availablePermissions;
    return list.slice(0, 30);
  }, [availablePermissions, permQuery]);

  const resetAndClose = () => {
    setOverrideType('grant');
    setPermQuery('');
    setPermissionKey('');
    setBranchId('');
    setExpiryPreset('permanent');
    setCustomExpiry('');
    setReason('');
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!permissionKey) {
      setError('Please select a target permission.');
      return;
    }
    const trimmedReason = reason.trim();
    if (trimmedReason.length < 3) {
      setError('Provide a reason of at least 3 characters for audit logging.');
      return;
    }
    if (expiryPreset === 'custom') {
      const parsed = new Date(customExpiry.trim());
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        setError('Custom expiration date must be a valid future date (YYYY-MM-DD).');
        return;
      }
    }
    setError(null);

    try {
      await onSubmit({
        permissionKey,
        overrideType,
        branchId: branchId || null,
        reason: trimmedReason,
        expiresAt: computeExpiryIso(expiryPreset, customExpiry),
      });
      resetAndClose();
    } catch {
      // Handled via mutation toast
    }
  };

  return (
    <SMSModal
      testID="staff-override-modal"
      visible={visible}
      onClose={loading ? () => undefined : resetAndClose}
      dismissOnBackdropPress={!loading}
      title="Add Permission Exception"
      subtitle={`Applies directly to ${staffName}`}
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
            testID="submit-staff-override-button"
            title={overrideType === 'grant' ? 'Grant Exception' : 'Revoke Exception'}
            variant={overrideType === 'grant' ? 'primary' : 'danger'}
            loading={loading}
            onPress={handleSubmit}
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
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.sm,
            fontWeight: theme.typography.fontWeights.semibold,
            marginBottom: 8,
          }}
        >
          Override Action
        </Text>
        <View style={styles.typeRow}>
          <Pressable
            testID="override-type-grant"
            onPress={() => setOverrideType('grant')}
            style={[
              styles.typeCard,
              {
                borderColor:
                  overrideType === 'grant' ? theme.colors.success : theme.colors.border,
                backgroundColor:
                  overrideType === 'grant' ? theme.colors.successSoft : theme.colors.surface,
              },
            ]}
          >
            <ShieldCheck
              size={16}
              color={overrideType === 'grant' ? theme.colors.success : theme.colors.textMuted}
            />
            <View style={styles.typeTextWrap}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Grant
              </Text>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                Allow extra access
              </Text>
            </View>
          </Pressable>

          <Pressable
            testID="override-type-revoke"
            onPress={() => setOverrideType('revoke')}
            style={[
              styles.typeCard,
              {
                borderColor:
                  overrideType === 'revoke' ? theme.colors.danger : theme.colors.border,
                backgroundColor:
                  overrideType === 'revoke' ? theme.colors.dangerSoft : theme.colors.surface,
              },
            ]}
          >
            <Ban
              size={16}
              color={overrideType === 'revoke' ? theme.colors.danger : theme.colors.textMuted}
            />
            <View style={styles.typeTextWrap}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Revoke
              </Text>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                Explicitly block
              </Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.fieldGap}>
          <SMSInput
            testID="override-permission-search"
            label="Target Permission"
            required
            placeholder="Search permission key or label..."
            value={permQuery}
            onChangeText={setPermQuery}
          />
          <View
            style={[
              styles.permPickerList,
              { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
            ]}
          >
            {filteredPermissions.length === 0 ? (
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  padding: 10,
                }}
              >
                No matching permissions found.
              </Text>
            ) : (
              filteredPermissions.map((p) => {
                const selected = permissionKey === p.permissionKey;
                return (
                  <Pressable
                    key={p.permissionKey}
                    testID={`override-perm-option-${p.permissionKey}`}
                    onPress={() => {
                      setPermissionKey(p.permissionKey);
                      if (error) setError(null);
                    }}
                    style={[
                      styles.permItem,
                      {
                        borderBottomColor: theme.colors.borderSubtle,
                        backgroundColor: selected
                          ? theme.colors.primarySoft
                          : 'transparent',
                      },
                    ]}
                  >
                    <View style={styles.permTextWrap}>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.xs,
                          fontWeight: theme.typography.fontWeights.semibold,
                        }}
                      >
                        {p.label}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: 11,
                          fontFamily: 'monospace',
                        }}
                      >
                        {p.permissionKey}
                      </Text>
                    </View>
                    {selected ? <Check size={14} color={theme.colors.primary} /> : null}
                  </Pressable>
                );
              })
            )}
          </View>
        </View>

        <View style={styles.fieldGap}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.semibold,
              marginBottom: 8,
            }}
          >
            Branch Scope
          </Text>
          <View style={styles.chipWrap}>
            <Pressable
              onPress={() => setBranchId('')}
              style={[
                styles.chip,
                {
                  borderColor: branchId === '' ? theme.colors.primary : theme.colors.border,
                  backgroundColor:
                    branchId === '' ? theme.colors.primarySoft : theme.colors.surface,
                },
              ]}
            >
              <Text
                style={{
                  color: branchId === '' ? theme.colors.primary : theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.semibold,
                }}
              >
                All Branches
              </Text>
            </Pressable>
            {branches.map((br) => {
              const selected = branchId === br.id;
              return (
                <Pressable
                  key={br.id}
                  onPress={() => setBranchId(br.id)}
                  style={[
                    styles.chip,
                    {
                      borderColor: selected ? theme.colors.primary : theme.colors.border,
                      backgroundColor: selected
                        ? theme.colors.primarySoft
                        : theme.colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: selected ? theme.colors.primary : theme.colors.textSecondary,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.semibold,
                    }}
                  >
                    {br.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.fieldGap}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.semibold,
              marginBottom: 8,
            }}
          >
            Expiration
          </Text>
          <View style={styles.chipWrap}>
            {(
              [
                { key: 'permanent', label: 'Permanent' },
                { key: '24h', label: '+24h' },
                { key: '7d', label: '+7d' },
                { key: '30d', label: '+30d' },
                { key: 'custom', label: 'Custom Date' },
              ] as const
            ).map((opt) => {
              const active = expiryPreset === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setExpiryPreset(opt.key)}
                  style={[
                    styles.chip,
                    {
                      borderColor: active ? theme.colors.primary : theme.colors.border,
                      backgroundColor: active
                        ? theme.colors.primarySoft
                        : theme.colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? theme.colors.primary : theme.colors.textSecondary,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.semibold,
                    }}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {expiryPreset === 'custom' ? (
            <SMSInput
              placeholder="YYYY-MM-DD (e.g. 2026-12-31)"
              value={customExpiry}
              onChangeText={setCustomExpiry}
              containerStyle={styles.customExpiryInput}
            />
          ) : null}
        </View>

        <SMSTextarea
          testID="override-reason-input"
          label="Audit Reason"
          required
          placeholder="Explain why this permission exception is needed..."
          value={reason}
          onChangeText={(val) => {
            setReason(val);
            if (error) setError(null);
          }}
          maxLength={255}
          showCharCount
          minHeight={82}
          containerStyle={styles.fieldGap}
        />

        {error ? (
          <Text
            style={{
              color: theme.colors.danger,
              fontSize: theme.typography.fontSizes.xs,
              marginTop: 8,
            }}
          >
            {error}
          </Text>
        ) : null}
      </ScrollView>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 420,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  typeTextWrap: {
    flex: 1,
  },
  fieldGap: {
    marginTop: 12,
  },
  permPickerList: {
    marginTop: 8,
    maxHeight: 140,
    borderWidth: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  permItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  permTextWrap: {
    flex: 1,
    paddingRight: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  customExpiryInput: {
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
  },
  footerBtn: {
    flex: 1,
  },
});
