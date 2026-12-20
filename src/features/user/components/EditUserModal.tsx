import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Mail, Phone, Save } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSButton, SMSInput, SMSModal } from '@/components/ui';
import type { UpdateUserPayload, UserSummary } from '../types';

export interface EditUserModalProps {
  visible: boolean;
  user: UserSummary | null;
  onClose: () => void;
  onSubmit: (userId: string, payload: UpdateUserPayload) => Promise<unknown>;
  loading?: boolean;
}

export function EditUserModal({
  visible,
  user,
  onClose,
  onSubmit,
  loading = false,
}: EditUserModalProps) {
  const theme = useSmsTheme();
  const [draftUserId, setDraftUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneCountryCode, setPhoneCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeId = user?.id ?? null;
  const resolvedName = draftUserId === activeId ? displayName : user?.displayName ?? '';
  const resolvedEmail = draftUserId === activeId ? email : user?.email ?? '';
  const resolvedCode =
    draftUserId === activeId ? phoneCountryCode : user?.phoneCountryCode ?? '+91';
  const resolvedPhone = draftUserId === activeId ? phoneNumber : user?.phoneNumber ?? '';

  const seedDraft = () => {
    if (draftUserId !== activeId && user) {
      setDraftUserId(user.id);
      setDisplayName(user.displayName ?? '');
      setEmail(user.email ?? '');
      setPhoneCountryCode(user.phoneCountryCode ?? '+91');
      setPhoneNumber(user.phoneNumber ?? '');
    }
  };

  const handleClose = () => {
    if (loading) return;
    setDraftUserId(null);
    setErrorMsg(null);
    onClose();
  };

  const handleSave = async () => {
    if (!user) return;
    if (resolvedName.trim().length < 2) {
      setErrorMsg('Display name must be at least 2 characters.');
      return;
    }
    const trimmedEmail = resolvedEmail.trim();
    const trimmedPhone = resolvedPhone.trim();
    if (!trimmedEmail && !trimmedPhone) {
      setErrorMsg('At least one contact method (email or phone number) is required.');
      return;
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    setErrorMsg(null);

    try {
      await onSubmit(user.id, {
        displayName: resolvedName.trim(),
        email: trimmedEmail || undefined,
        phoneCountryCode:
          trimmedEmail && !trimmedPhone ? undefined : resolvedCode.trim() || '+91',
        phoneNumber: trimmedPhone || undefined,
      });
      handleClose();
    } catch (err) {
      const msg = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Failed to update user profile.';
      setErrorMsg(msg);
    }
  };

  return (
    <SMSModal
      testID="edit-user-modal"
      visible={visible && Boolean(user)}
      onClose={handleClose}
      dismissOnBackdropPress={!loading}
      title="Edit User Profile"
      subtitle="Update account display name and contact identifiers"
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
            testID="submit-edit-user-button"
            title="Save Changes"
            variant="primary"
            loading={loading}
            leftIcon={<Save size={15} color={theme.colors.onPrimary} />}
            onPress={handleSave}
            style={styles.footerBtn}
          />
        </View>
      }
    >
      <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll}>
        <View style={styles.formStack}>
          <SMSInput
            testID="edit-user-display-name"
            label="Display Name"
            required
            value={resolvedName}
            onChangeText={(val) => {
              seedDraft();
              setDraftUserId(activeId);
              setDisplayName(val);
            }}
          />

          <SMSInput
            testID="edit-user-email"
            label="Email Address"
            leftIcon={<Mail size={15} color={theme.colors.textMuted} />}
            keyboardType="email-address"
            autoCapitalize="none"
            value={resolvedEmail}
            onChangeText={(val) => {
              seedDraft();
              setDraftUserId(activeId);
              setEmail(val);
            }}
          />

          <View style={styles.phoneRow}>
            <SMSInput
              label="Code"
              value={resolvedCode}
              onChangeText={(val) => {
                seedDraft();
                setDraftUserId(activeId);
                setPhoneCountryCode(val);
              }}
              containerStyle={styles.codeCol}
            />
            <SMSInput
              testID="edit-user-phone"
              label="Phone Number"
              leftIcon={<Phone size={15} color={theme.colors.textMuted} />}
              keyboardType="phone-pad"
              value={resolvedPhone}
              onChangeText={(val) => {
                seedDraft();
                setDraftUserId(activeId);
                setPhoneNumber(val);
              }}
              containerStyle={styles.phoneCol}
            />
          </View>

          {errorMsg ? (
            <Text style={{ color: theme.colors.danger, fontSize: theme.typography.fontSizes.xs }}>
              {errorMsg}
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 360,
  },
  formStack: {
    gap: 12,
  },
  phoneRow: {
    flexDirection: 'row',
    gap: 8,
  },
  codeCol: {
    width: 82,
  },
  phoneCol: {
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  footerBtn: {
    flex: 1,
  },
});
