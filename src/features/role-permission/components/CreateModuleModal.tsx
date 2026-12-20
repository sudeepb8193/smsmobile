import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, Layers } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSInput, SMSModal, SMSTextarea } from '@/components/ui';
import type { CreateModulePayload } from '../types';

type ModuleActionOption = CreateModulePayload['actions'][number];

const ACTION_OPTIONS: readonly { key: ModuleActionOption; label: string; locked?: boolean }[] = [
  { key: 'view', label: 'View (Required)', locked: true },
  { key: 'create', label: 'Create' },
  { key: 'edit', label: 'Edit' },
  { key: 'delete', label: 'Delete' },
  { key: 'approve', label: 'Approve' },
  { key: 'export', label: 'Export' },
  { key: 'print', label: 'Print' },
];

export interface CreateModuleModalProps {
  visible: boolean;
  onClose: () => void;
  loading?: boolean;
  onSubmit: (payload: CreateModulePayload) => Promise<unknown>;
}

export function CreateModuleModal({
  visible,
  onClose,
  loading = false,
  onSubmit,
}: CreateModuleModalProps) {
  const theme = useSmsTheme();
  const [moduleCode, setModuleCode] = useState('');
  const [moduleLabel, setModuleLabel] = useState('');
  const [description, setDescription] = useState('');
  const [selectedActions, setSelectedActions] = useState<ModuleActionOption[]>([
    'view',
    'create',
    'edit',
    'delete',
  ]);
  const [error, setError] = useState<string | null>(null);

  const resetAndClose = () => {
    setModuleCode('');
    setModuleLabel('');
    setDescription('');
    setSelectedActions(['view', 'create', 'edit', 'delete']);
    setError(null);
    onClose();
  };

  const toggleAction = (action: ModuleActionOption, locked?: boolean) => {
    if (locked) return;
    setSelectedActions((prev) =>
      prev.includes(action) ? prev.filter((item) => item !== action) : [...prev, action],
    );
  };

  const handleSubmit = async () => {
    const cleanCode = moduleCode.trim().toLowerCase();
    const cleanLabel = moduleLabel.trim();

    if (!/^[a-z0-9_]{2,40}$/.test(cleanCode)) {
      setError('Module code must be 2–40 lowercase letters, numbers, or underscores.');
      return;
    }
    if (!cleanLabel) {
      setError('Module display label is required.');
      return;
    }
    setError(null);

    const normalizedActions: ModuleActionOption[] = selectedActions.includes('view')
      ? selectedActions
      : ['view', ...selectedActions];

    try {
      await onSubmit({
        moduleCode: cleanCode,
        moduleLabel: cleanLabel,
        description: description.trim() || undefined,
        actions: normalizedActions,
      });
      resetAndClose();
    } catch {
      // Toast shows API failure
    }
  };

  return (
    <SMSModal
      testID="create-module-modal"
      visible={visible}
      onClose={loading ? () => undefined : resetAndClose}
      dismissOnBackdropPress={!loading}
      title="Add Permission Module"
      subtitle="Register a dynamic module and scaffold its action keys"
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
            testID="submit-create-module-button"
            title="Add Module"
            variant="primary"
            loading={loading}
            leftIcon={<Layers size={16} color={theme.colors.onPrimary} />}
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
        <SMSInput
          testID="create-module-code-input"
          label="Module Code"
          required
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="e.g. loyalty_rewards"
          helperText="Lowercase letters, numbers, and underscores only"
          value={moduleCode}
          onChangeText={(val) => {
            setModuleCode(val.toLowerCase().replace(/[^a-z0-9_]/g, ''));
            if (error) setError(null);
          }}
        />

        <SMSInput
          testID="create-module-label-input"
          label="Display Label"
          required
          placeholder="e.g. Loyalty & Rewards"
          value={moduleLabel}
          onChangeText={(val) => {
            setModuleLabel(val);
            if (error) setError(null);
          }}
          containerStyle={styles.fieldGap}
        />

        <SMSTextarea
          label="Description"
          placeholder="Optional description of module capabilities..."
          value={description}
          onChangeText={setDescription}
          minHeight={72}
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
            Module Actions
          </Text>
          <View style={styles.chipWrap}>
            {ACTION_OPTIONS.map((opt) => {
              const checked = selectedActions.includes(opt.key);
              return (
                <Pressable
                  key={opt.key}
                  disabled={opt.locked}
                  onPress={() => toggleAction(opt.key, opt.locked)}
                  style={[
                    styles.actionChip,
                    {
                      borderColor: checked ? theme.colors.primary : theme.colors.border,
                      backgroundColor: checked
                        ? theme.colors.primarySoft
                        : theme.colors.surface,
                      opacity: opt.locked ? 0.8 : 1,
                    },
                  ]}
                >
                  {checked ? <Check size={13} color={theme.colors.primary} /> : null}
                  <Text
                    style={{
                      color: checked ? theme.colors.primary : theme.colors.textSecondary,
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
        </View>

        {error ? (
          <Text
            style={{
              color: theme.colors.danger,
              fontSize: theme.typography.fontSizes.xs,
              marginTop: 10,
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
    maxHeight: 400,
  },
  fieldGap: {
    marginTop: 12,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
  },
  footerBtn: {
    flex: 1,
  },
});
