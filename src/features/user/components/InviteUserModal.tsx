import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Building, Check, Clock, Mail, Phone, Share2, Sparkles, UserPlus } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSButton, SMSInput, SMSModal } from '@/components/ui';
import { buildInviteSetupUrl } from '../hooks/useUser';
import type {
  AvailableRoleOption,
  InviteUserPayload,
  InviteUserResponse,
  UserBranchRef,
} from '../types';

export interface InviteUserModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: InviteUserPayload) => Promise<InviteUserResponse>;
  availableRoles: AvailableRoleOption[];
  availableBranches: UserBranchRef[];
  targetOrganisationName?: string;
  loading?: boolean;
}

export function InviteUserModal({
  visible,
  onClose,
  onSubmit,
  availableRoles,
  availableBranches,
  targetOrganisationName,
  loading = false,
}: InviteUserModalProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneCountryCode, setPhoneCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [roleId, setRoleId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inviteResult, setInviteResult] = useState<InviteUserResponse | null>(null);

  const activeRoles = availableRoles.filter((r) => r.status === 'active');

  const resetForm = () => {
    setDisplayName('');
    setEmail('');
    setPhoneCountryCode('+91');
    setPhoneNumber('');
    setRoleId('');
    setBranchId('');
    setErrorMsg(null);
    setInviteResult(null);
  };

  const handleClose = () => {
    if (loading) return;
    resetForm();
    onClose();
  };

  const handleInvite = async () => {
    if (displayName.trim().length < 2) {
      setErrorMsg('Display name must be at least 2 characters.');
      return;
    }
    const trimmedEmail = email.trim();
    const trimmedPhone = phoneNumber.trim();
    if (!trimmedEmail && !trimmedPhone) {
      setErrorMsg('At least one contact method (email or phone number) is required.');
      return;
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!roleId) {
      setErrorMsg('Please assign a primary role to this user.');
      return;
    }

    setErrorMsg(null);
    try {
      const result = await onSubmit({
        displayName: displayName.trim(),
        email: trimmedEmail || undefined,
        phoneCountryCode: trimmedEmail && !trimmedPhone ? undefined : phoneCountryCode.trim() || '+91',
        phoneNumber: trimmedPhone || undefined,
        roleId,
        branchId: branchId || undefined,
      });
      setInviteResult(result);
      showToast({
        variant: 'success',
        message: `Invitation sent to ${displayName.trim()}!`,
      });
    } catch (err) {
      const msg = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Failed to send invitation.';
      setErrorMsg(msg);
      showToast({ variant: 'error', message: msg });
    }
  };

  const setupUrl = buildInviteSetupUrl(inviteResult?.inviteToken);

  return (
    <SMSModal
      testID="invite-user-modal"
      visible={visible}
      onClose={handleClose}
      dismissOnBackdropPress={!loading}
      title={inviteResult ? 'Invitation Generated' : 'Invite New User'}
      subtitle={
        inviteResult
          ? 'Share single-use onboarding link'
          : 'Create account & dispatch single-use setup invite'
      }
      footer={
        inviteResult ? (
          <View style={styles.footerRow}>
            <SMSButton
              title="Invite Another"
              variant="outline"
              onPress={resetForm}
              style={styles.footerBtn}
            />
            <SMSButton
              testID="invite-done-button"
              title="Done"
              variant="primary"
              onPress={handleClose}
              style={styles.footerBtn}
            />
          </View>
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
              testID="submit-invite-user-button"
              title="Send Invite"
              variant="primary"
              loading={loading}
              leftIcon={<UserPlus size={15} color={theme.colors.onPrimary} />}
              onPress={handleInvite}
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
        {inviteResult ? (
          <View style={styles.successWrap}>
            <View
              testID="invite-generated-banner"
              style={[
                styles.successBanner,
                {
                  backgroundColor: theme.colors.successSoft,
                  borderColor: theme.colors.success,
                },
              ]}
            >
              <View style={styles.rowGap}>
                <Sparkles size={16} color={theme.colors.success} />
                <Text
                  style={{
                    color: theme.colors.success,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  Account Created & Invitation Ready
                </Text>
              </View>
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  marginTop: 4,
                }}
              >
                An account for {inviteResult.displayName} is now pending activation. The link is single-use and valid for 7 days.
              </Text>
            </View>

            {setupUrl ? (
              <View style={styles.linkCardWrap}>
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                    marginBottom: 6,
                  }}
                >
                  Single-Use Setup Link
                </Text>
                <SMSInput value={setupUrl} editable={false} />
                <SMSButton
                  testID="share-invite-link-button"
                  title="Share Invite Link"
                  variant="secondary"
                  leftIcon={<Share2 size={15} color={theme.colors.primary} />}
                  onPress={() =>
                    void Share.share({
                      message: `Join SalonFlow Pro: ${setupUrl}`,
                    })
                  }
                />
              </View>
            ) : null}

            {inviteResult.inviteExpiresAt ? (
              <View style={styles.rowGap}>
                <Clock size={14} color={theme.colors.gold} />
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                  }}
                >
                  Expires {new Date(inviteResult.inviteExpiresAt).toLocaleDateString()}
                </Text>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.formStack}>
            {targetOrganisationName ? (
              <View
                style={[
                  styles.orgBanner,
                  {
                    backgroundColor: theme.colors.primarySoft,
                    borderColor: theme.colors.primaryBorder,
                  },
                ]}
              >
                <Building size={14} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.primary,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  Inviting to: {targetOrganisationName}
                </Text>
              </View>
            ) : null}

            <SMSInput
              testID="invite-display-name-input"
              label="Display Name"
              required
              placeholder="e.g. Rachel Green"
              value={displayName}
              onChangeText={setDisplayName}
            />

            <SMSInput
              testID="invite-email-input"
              label="Email Address"
              helperText="Primary login identifier"
              leftIcon={<Mail size={15} color={theme.colors.textMuted} />}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="rachel@salongroup.com"
              value={email}
              onChangeText={setEmail}
            />

            <View style={styles.phoneRow}>
              <SMSInput
                testID="invite-country-code-input"
                label="Code"
                placeholder="+91"
                value={phoneCountryCode}
                onChangeText={setPhoneCountryCode}
                containerStyle={styles.codeCol}
              />
              <SMSInput
                testID="invite-phone-input"
                label="Phone Number"
                leftIcon={<Phone size={15} color={theme.colors.textMuted} />}
                keyboardType="phone-pad"
                placeholder="9876543210"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                containerStyle={styles.phoneCol}
              />
            </View>

            <View style={styles.pickerSection}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                  marginBottom: 6,
                }}
              >
                Primary Access Role *
              </Text>
              {activeRoles.map((r) => {
                const selected = roleId === r.id;
                return (
                  <Pressable
                    key={r.id}
                    testID={`invite-role-option-${r.id}`}
                    onPress={() => setRoleId(r.id)}
                    style={[
                      styles.selectRow,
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
                        color: selected ? theme.colors.primary : theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.semibold,
                      }}
                    >
                      {r.name}
                    </Text>
                    {selected ? <Check size={14} color={theme.colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.pickerSection}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                  marginBottom: 6,
                }}
              >
                Assigned Home Branch (Optional)
              </Text>
              <Pressable
                onPress={() => setBranchId('')}
                style={[
                  styles.selectRow,
                  {
                    borderColor: branchId === '' ? theme.colors.primary : theme.colors.border,
                    backgroundColor:
                      branchId === '' ? theme.colors.primarySoft : theme.colors.surface,
                  },
                ]}
              >
                <Text
                  style={{
                    color:
                      branchId === '' ? theme.colors.primary : theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.semibold,
                  }}
                >
                  No branch / Global access
                </Text>
                {branchId === '' ? <Check size={14} color={theme.colors.primary} /> : null}
              </Pressable>
              {availableBranches.map((b) => {
                const selected = branchId === b.id;
                return (
                  <Pressable
                    key={b.id}
                    testID={`invite-branch-option-${b.id}`}
                    onPress={() => setBranchId(b.id)}
                    style={[
                      styles.selectRow,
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
                        color: selected ? theme.colors.primary : theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.semibold,
                      }}
                    >
                      {b.name}
                    </Text>
                    {selected ? <Check size={14} color={theme.colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </View>

            {errorMsg ? (
              <Text
                testID="invite-form-error"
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
  formStack: {
    gap: 12,
  },
  orgBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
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
  pickerSection: {
    gap: 6,
  },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  successWrap: {
    gap: 12,
  },
  successBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  rowGap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  linkCardWrap: {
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
