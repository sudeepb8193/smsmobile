import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle, Check, Copy } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { SelectField, SMSButton, SMSCheckbox, SMSLoading, SMSModal } from '@/components';
import { useCopyBranchSettingsMutation } from '../api/branch.queries';
import type { BranchItem, CopyBranchSettingsPreviewResponse } from '../types';

export interface CopySettingsModalProps {
  visible: boolean;
  targetBranch: BranchItem | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export function CopySettingsModal({
  visible,
  targetBranch,
  onClose,
  onSuccess,
}: CopySettingsModalProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const { branches } = useBranch();

  const [sourceBranchId, setSourceBranchId] = useState('');
  const [copyHours, setCopyHours] = useState(true);
  const [copySettings, setCopySettings] = useState(true);
  const [previewData, setPreviewData] = useState<CopyBranchSettingsPreviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const copyMutation = useCopyBranchSettingsMutation(targetBranch?.id ?? '');

  const handleClose = () => {
    setSourceBranchId('');
    setPreviewData(null);
    setError(null);
    setCopyHours(true);
    setCopySettings(true);
    onClose();
  };

  if (!targetBranch) return null;

  const availableSources = branches.filter((b) => b.id !== targetBranch.id);

  const loadPreview = async (
    nextSourceId: string,
    nextCopyHours: boolean,
    nextCopySettings: boolean,
  ) => {
    setError(null);
    setPreviewData(null);
    if (!nextSourceId) return;
    try {
      const res = await copyMutation.mutateAsync({
        sourceBranchId: nextSourceId,
        previewOnly: true,
        copyHours: nextCopyHours,
        copySettings: nextCopySettings,
      });
      setPreviewData(res);
    } catch (err) {
      setError(normalizeApiError(err).message);
    }
  };

  const handleApply = async () => {
    if (!sourceBranchId) return;
    try {
      setError(null);
      await copyMutation.mutateAsync({
        sourceBranchId,
        previewOnly: false,
        copyHours,
        copySettings,
      });
      showToast({
        variant: 'success',
        title: 'Settings Copied',
        message: `Successfully copied settings to "${targetBranch.name}".`,
      });
      onSuccess?.();
      handleClose();
    } catch (err) {
      setError(normalizeApiError(err).message);
    }
  };

  return (
    <SMSModal
      visible={visible}
      onClose={handleClose}
      title="Copy Branch Settings"
      testID="copy-settings-modal"
    >
      <View style={styles.root}>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13, lineHeight: 19 }}>
          Replicate operating hours and booking rules from an existing salon location into{' '}
          <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
            {targetBranch.name}
          </Text>
          .
        </Text>

        <SelectField
          testID="copy-source-branch-select"
          label="Select Source Branch"
          required
          searchable
          placeholder="Choose a branch to copy from..."
          options={availableSources.map((b) => ({
            label: `${b.name} (${b.code})`,
            value: b.id,
          }))}
          value={sourceBranchId}
          onChange={(val) => {
            setSourceBranchId(val);
            void loadPreview(val, copyHours, copySettings);
          }}
        />

        <View style={styles.optionsRow}>
          <SMSCheckbox
            label="Working Hours"
            checked={copyHours}
            onChange={(checked) => {
              setCopyHours(checked);
              if (sourceBranchId) void loadPreview(sourceBranchId, checked, copySettings);
            }}
          />
          <SMSCheckbox
            label="Booking Rules"
            checked={copySettings}
            onChange={(checked) => {
              setCopySettings(checked);
              if (sourceBranchId) void loadPreview(sourceBranchId, copyHours, checked);
            }}
          />
        </View>

        {copyMutation.isPending && !previewData ? (
          <SMSLoading label="Inspecting source configuration..." size="small" />
        ) : null}

        {error ? (
          <View
            style={[
              styles.errorBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <AlertCircle size={15} color={theme.colors.danger} />
            <Text style={{ flex: 1, color: theme.colors.danger, fontSize: 12 }}>{error}</Text>
          </View>
        ) : null}

        {previewData ? (
          <View
            testID="copy-settings-preview"
            style={[
              styles.previewBox,
              {
                backgroundColor: theme.colors.input,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <View style={styles.previewTitleRow}>
              <Copy size={14} color={theme.colors.primary} />
              <Text style={{ color: theme.colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                {previewData.sourceBranch?.name} → {targetBranch.name}
              </Text>
            </View>
            <View style={styles.previewStatRow}>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Custom Operating Days:
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                {previewData.settingsToCopy?.businessHoursDaysCount ?? 0} days configured
              </Text>
            </View>
            <View style={styles.previewStatRow}>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Online Booking Enabled:
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                {previewData.settingsToCopy?.settingsSummary?.onlineBookingEnabled ? 'Yes' : 'No'}
              </Text>
            </View>
            <View style={styles.previewStatRow}>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Walk-in Queue:
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                {previewData.settingsToCopy?.settingsSummary?.walkinQueueEnabled
                  ? 'Enabled'
                  : 'Disabled'}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.actionsRow}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={handleClose}
            disabled={copyMutation.isPending}
          />
          <SMSButton
            testID="confirm-copy-settings-button"
            title="Confirm & Copy"
            variant="primary"
            disabled={!sourceBranchId || copyMutation.isPending || (!copyHours && !copySettings)}
            loading={copyMutation.isPending}
            leftIcon={<Check size={15} color="#FFFFFF" />}
            onPress={() => {
              void handleApply();
            }}
          />
        </View>
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  root: { gap: 12 },
  optionsRow: { gap: 8 },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderWidth: 1 },
  previewBox: { padding: 12, borderWidth: 1, gap: 6 },
  previewTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  previewStatRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actionsRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
});
