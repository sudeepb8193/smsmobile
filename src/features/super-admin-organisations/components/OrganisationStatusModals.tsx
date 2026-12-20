import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, PauseCircle, Power, Trash2 } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSModal } from '@/components/ui';
import type { SuperAdminOrganisationItem } from '../types';

export interface StatusChangeModalProps {
  visible: boolean;
  organisation: SuperAdminOrganisationItem | null;
  targetStatus: 'active' | 'inactive' | 'suspended' | null;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: (status: 'active' | 'inactive' | 'suspended') => void;
}

export function StatusChangeModal({
  visible,
  organisation,
  targetStatus,
  loading = false,
  onCancel,
  onConfirm,
}: StatusChangeModalProps) {
  const theme = useSmsTheme();

  if (!organisation || !targetStatus) return null;

  const meta =
    targetStatus === 'active'
      ? {
          title: 'Activate Organisation?',
          description: `Activating "${organisation.name}" grants salon users access to log in and manage operations.`,
          confirmLabel: 'Activate Now',
          variant: 'primary' as const,
          color: theme.colors.success,
          bg: theme.colors.successSoft,
          Icon: CheckCircle2,
        }
      : targetStatus === 'suspended'
        ? {
            title: 'Suspend Organisation?',
            description: `Suspending "${organisation.name}" freezes tenant operations and blocks login until reactivated.`,
            confirmLabel: 'Suspend',
            variant: 'gold' as const,
            color: theme.colors.warning,
            bg: theme.colors.warningSoft,
            Icon: PauseCircle,
          }
        : {
            title: 'Deactivate Organisation?',
            description: `Deactivating "${organisation.name}" blocks user sign-in while keeping all tenant data intact.`,
            confirmLabel: 'Deactivate',
            variant: 'danger' as const,
            color: theme.colors.danger,
            bg: theme.colors.dangerSoft,
            Icon: Power,
          };

  const IconComp = meta.Icon;

  return (
    <SMSModal
      testID="status-change-modal"
      visible={visible}
      onClose={loading ? () => undefined : onCancel}
      dismissOnBackdropPress={!loading}
      showCloseButton={!loading}
      title={meta.title}
      footer={
        <View style={styles.footerRow}>
          <View style={styles.halfBtn}>
            <SMSButton
              title="Cancel"
              variant="outline"
              disabled={loading}
              onPress={onCancel}
              fullWidth
            />
          </View>
          <View style={styles.halfBtn}>
            <SMSButton
              testID="confirm-status-change-button"
              title={loading ? 'Updating...' : meta.confirmLabel}
              variant={meta.variant}
              loading={loading}
              disabled={loading}
              onPress={() => onConfirm(targetStatus)}
              fullWidth
            />
          </View>
        </View>
      }
    >
      <View style={styles.content}>
        <View
          style={[
            styles.noticeBox,
            { backgroundColor: meta.bg, borderRadius: theme.radius.md },
          ]}
        >
          <IconComp size={18} color={meta.color} />
          <Text
            style={{
              flex: 1,
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.sm,
              lineHeight: 19,
            }}
          >
            {meta.description}
          </Text>
        </View>

        <View
          style={[
            styles.orgMeta,
            {
              backgroundColor: theme.colors.input,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '600' }}>
            SELECTED ORGANISATION
          </Text>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
              marginTop: 2,
            }}
          >
            {organisation.name} ({organisation.code})
          </Text>
        </View>
      </View>
    </SMSModal>
  );
}

export interface DeleteOrganisationModalProps {
  visible: boolean;
  organisation: SuperAdminOrganisationItem | null;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteOrganisationModal({
  visible,
  organisation,
  loading = false,
  onCancel,
  onConfirm,
}: DeleteOrganisationModalProps) {
  const theme = useSmsTheme();

  if (!organisation) return null;

  return (
    <SMSModal
      testID="delete-organisation-modal"
      visible={visible}
      onClose={loading ? () => undefined : onCancel}
      dismissOnBackdropPress={!loading}
      showCloseButton={!loading}
      title="Delete Organisation?"
      footer={
        <View style={styles.footerRow}>
          <View style={styles.halfBtn}>
            <SMSButton
              title="Cancel"
              variant="outline"
              disabled={loading}
              onPress={onCancel}
              fullWidth
            />
          </View>
          <View style={styles.halfBtn}>
            <SMSButton
              testID="confirm-delete-organisation-button"
              title={loading ? 'Deleting...' : 'Delete'}
              variant="danger"
              loading={loading}
              disabled={loading}
              onPress={onConfirm}
              fullWidth
            />
          </View>
        </View>
      }
    >
      <View style={styles.content}>
        <View
          style={[
            styles.noticeBox,
            { backgroundColor: theme.colors.dangerSoft, borderRadius: theme.radius.md },
          ]}
        >
          <Trash2 size={18} color={theme.colors.danger} />
          <Text
            style={{
              flex: 1,
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.sm,
              lineHeight: 19,
            }}
          >
            Soft-deleting &ldquo;{organisation.name}&rdquo; removes tenant access for its users and branches.
          </Text>
        </View>
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    gap: 10,
  },
  orgMeta: {
    borderWidth: 1,
    padding: 12,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  halfBtn: {
    flex: 1,
  },
});
