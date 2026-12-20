import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, Save } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge, SMSButton, SMSInput, SMSModal, SMSTextarea } from '@/components/ui';
import type { ModulePermissionGroup, UpdateModulePayload } from '../types';

type ModuleActionOption = NonNullable<UpdateModulePayload['actions']>[number];

const EDITABLE_ACTIONS: readonly { key: ModuleActionOption; label: string; locked?: boolean }[] = [
  { key: 'view', label: 'View (Required)', locked: true },
  { key: 'create', label: 'Create' },
  { key: 'edit', label: 'Edit' },
  { key: 'delete', label: 'Delete' },
  { key: 'approve', label: 'Approve' },
  { key: 'export', label: 'Export' },
  { key: 'print', label: 'Print' },
];

export interface EditModuleModalProps {
  visible: boolean;
  moduleGroup: ModulePermissionGroup | null;
  onClose: () => void;
  loading?: boolean;
  onSubmit: (moduleCode: string, payload: UpdateModulePayload) => Promise<unknown>;
}

function deriveInitialActions(group: ModulePermissionGroup | null): ModuleActionOption[] {
  if (!group) return ['view'];
  const allowed = new Set<string>(EDITABLE_ACTIONS.map((a) => a.key));
  const found = group.permissions
    .map((p) => (p.action === 'update' ? 'edit' : p.action))
    .filter((a): a is ModuleActionOption => allowed.has(a));
  const set = new Set<ModuleActionOption>(['view', ...found]);
  return Array.from(set);
}

export function EditModuleModal({
  visible,
  moduleGroup,
  onClose,
  loading = false,
  onSubmit,
}: EditModuleModalProps) {
  const theme = useSmsTheme();
  const [draftForCode, setDraftForCode] = useState<string | null>(null);
  const [moduleLabel, setModuleLabel] = useState('');
  const [description, setDescription] = useState('');
  const [selectedActions, setSelectedActions] = useState<ModuleActionOption[]>(['view']);
  const [error, setError] = useState<string | null>(null);

  const activeCode = moduleGroup?.moduleCode ?? null;
  const resolvedLabel =
    draftForCode === activeCode ? moduleLabel : moduleGroup?.moduleLabel ?? '';
  const resolvedDescription =
    draftForCode === activeCode ? description : moduleGroup?.description ?? '';
  const resolvedActions =
    draftForCode === activeCode ? selectedActions : deriveInitialActions(moduleGroup);

  const ensureDraftInit = () => {
    if (draftForCode !== activeCode && moduleGroup) {
      setDraftForCode(moduleGroup.moduleCode);
      setModuleLabel(moduleGroup.moduleLabel || '');
      setDescription(moduleGroup.description || '');
      setSelectedActions(deriveInitialActions(moduleGroup));
    }
  };

  const toggleAction = (action: ModuleActionOption, locked?: boolean) => {
    if (locked || !moduleGroup) return;
    const base = resolvedActions;
    const next = base.includes(action)
      ? base.filter((item) => item !== action)
      : [...base, action];
    setDraftForCode(moduleGroup.moduleCode);
    setModuleLabel(resolvedLabel);
    setDescription(resolvedDescription);
    setSelectedActions(next);
  };

  const handleClose = () => {
    setDraftForCode(null);
    setError(null);
    onClose();
  };

  const handleSave = async () => {
    if (!moduleGroup) return;
    const trimmed = resolvedLabel.trim();
    if (!trimmed) {
      setError('Module display label is required.');
      return;
    }
    setError(null);

    const actions = resolvedActions.includes('view')
      ? resolvedActions
      : (['view', ...resolvedActions] as ModuleActionOption[]);

    try {
      await onSubmit(moduleGroup.moduleCode, {
        moduleLabel: trimmed,
        description: resolvedDescription.trim() || undefined,
        actions,
      });
      handleClose();
    } catch {
      // Handled via mutation toast
    }
  };

  return (
    <SMSModal
      testID="edit-module-modal"
      visible={visible && Boolean(moduleGroup)}
      onClose={loading ? () => undefined : handleClose}
      dismissOnBackdropPress={!loading}
      title="Edit Permission Module"
      subtitle="Update module metadata and supported actions"
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={loading}
            onPress={handleClose}
            style={styles.footerBtn}
          />
          <SMSButton
            testID="submit-edit-module-button"
            title="Save Module"
            variant="primary"
            loading={loading}
            leftIcon={<Save size={16} color={theme.colors.onPrimary} />}
            onPress={handleSave}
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
        {moduleGroup ? (
          <View style={styles.codeRow}>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
              }}
            >
              Module Code (Immutable):
            </Text>
            <SMSBadge label={moduleGroup.moduleCode} variant="neutral" size="sm" />
          </View>
        ) : null}

        <SMSInput
          testID="edit-module-label-input"
          label="Display Label"
          required
          value={resolvedLabel}
          onChangeText={(val) => {
            ensureDraftInit();
            setDraftForCode(activeCode);
            setModuleLabel(val);
            if (error) setError(null);
          }}
        />

        <SMSTextarea
          label="Description"
          placeholder="Optional description..."
          value={resolvedDescription}
          onChangeText={(val) => {
            ensureDraftInit();
            setDraftForCode(activeCode);
            setDescription(val);
          }}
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
            {EDITABLE_ACTIONS.map((opt) => {
              const checked = resolvedActions.includes(opt.key);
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
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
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
