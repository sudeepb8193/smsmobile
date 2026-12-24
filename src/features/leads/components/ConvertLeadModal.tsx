import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  UserPlus,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import {
  SMSBadge,
  SMSButton,
  SMSCheckbox,
  SMSModal,
  SMSSwitch,
} from '@/components/ui';
import { SMSLoading } from '@/components/feedback';
import { isSmsApiError, normalizeApiError } from '@/lib/api/errors';
import {
  useLeadConversionPreview,
  useLeadMutations,
} from '../hooks/useLeads';
import type {
  LeadConvertResponse,
  LeadDetailRecord,
  LeadRecord,
} from '../types';

export interface ConvertLeadModalProps {
  visible: boolean;
  onClose: () => void;
  lead?: LeadRecord | LeadDetailRecord | null;
  orgId?: string | null;
  onOpenCustomer?: (customerId: string) => void;
  onSuccess?: (res: LeadConvertResponse) => void;
}

export function ConvertLeadModal({
  visible,
  onClose,
  lead,
  orgId,
  onOpenCustomer,
  onSuccess,
}: ConvertLeadModalProps) {
  if (!visible || !lead) return null;

  return (
    <ConvertLeadModalBody
      key={lead.id}
      visible={visible}
      onClose={onClose}
      lead={lead}
      orgId={orgId}
      onOpenCustomer={onOpenCustomer}
      onSuccess={onSuccess}
    />
  );
}

function ConvertLeadModalBody({
  visible,
  onClose,
  lead,
  orgId,
  onOpenCustomer,
  onSuccess,
}: {
  visible: boolean;
  onClose: () => void;
  lead: LeadRecord | LeadDetailRecord;
  orgId?: string | null;
  onOpenCustomer?: (customerId: string) => void;
  onSuccess?: (res: LeadConvertResponse) => void;
}) {
  const theme = useSmsTheme();
  const [selectedExistingId, setSelectedExistingId] = useState<string | null>(
    null,
  );
  const [confirmFuzzyDuplicate, setConfirmFuzzyDuplicate] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [conversionResult, setConversionResult] =
    useState<LeadConvertResponse | null>(null);

  const { data: preview, isLoading } = useLeadConversionPreview(
    lead.id,
    visible && !conversionResult,
    orgId,
  );
  const { convertLead } = useLeadMutations(orgId);

  const exactMatches = preview?.customerMatches?.exactMatches ?? [];
  const fuzzyWarnings = preview?.customerMatches?.fuzzyPhoneWarnings ?? [];

  const effectiveSelectedId =
    selectedExistingId ?? exactMatches[0]?.id ?? null;

  const handleConvert = async () => {
    setErrorMsg(null);
    const isCreateNew = !effectiveSelectedId || effectiveSelectedId === '__new__';

    if (isCreateNew && fuzzyWarnings.length > 0 && !confirmFuzzyDuplicate) {
      setErrorMsg(
        'Please confirm creating a new customer despite similar phone matches.',
      );
      return;
    }

    try {
      const res = await convertLead.mutateAsync({
        id: lead.id,
        payload:
          effectiveSelectedId && effectiveSelectedId !== '__new__'
            ? {
                linkExistingCustomerId: effectiveSelectedId,
                marketingOptIn,
              }
            : {
                marketingOptIn,
                confirmFuzzyDuplicate:
                  fuzzyWarnings.length > 0 ? confirmFuzzyDuplicate : undefined,
              },
      });
      setConversionResult(res);
      onSuccess?.(res);
    } catch (err) {
      if (isSmsApiError(err) && err.code === 'EXISTING_CUSTOMER_MATCH') {
        setErrorMsg(
          err.message ||
            'An exact matching customer profile already exists. Select it below to link.',
        );
        return;
      }
      if (
        isSmsApiError(err) &&
        err.code === 'FUZZY_DUPLICATE_CONFIRMATION_REQUIRED'
      ) {
        setErrorMsg(
          err.message ||
            'Similar phone numbers detected. Confirm to create a separate customer profile.',
        );
        return;
      }
      setErrorMsg(normalizeApiError(err).message);
    }
  };

  if (conversionResult) {
    const customerId = conversionResult.customer?.id;
    return (
      <SMSModal
        visible={visible}
        onClose={onClose}
        title="Lead Converted!"
        testID="lead-convert-success-modal"
        footer={
          <View style={styles.footerRow}>
            <SMSButton
              title="Done"
              variant="outline"
              onPress={onClose}
              style={{ flex: 1 }}
            />
            {customerId && onOpenCustomer ? (
              <SMSButton
                title="Open Customer Profile"
                onPress={() => {
                  onClose();
                  onOpenCustomer(customerId);
                }}
                rightIcon={<ExternalLink size={15} color="#FFFFFF" />}
                style={{ flex: 1.5 }}
                testID="lead-convert-open-customer"
              />
            ) : null}
          </View>
        }
      >
        <View style={styles.body}>
          <View
            style={[
              styles.alertBox,
              {
                backgroundColor: theme.colors.successSoft,
                borderColor: theme.colors.success,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <View style={styles.inlineHead}>
              <CheckCircle2 size={18} color={theme.colors.success} />
              <Text
                style={{
                  color: theme.colors.success,
                  fontWeight: '700',
                  fontSize: 14,
                }}
              >
                {conversionResult.customer?.fullName} (
                {conversionResult.customer?.customerCode})
              </Text>
            </View>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
              {conversionResult.linkedExisting
                ? 'Lead linked to existing customer profile.'
                : 'New customer profile created cleanly.'}{' '}
              {typeof conversionResult.ingestedFollowUpsCount === 'number'
                ? `${conversionResult.ingestedFollowUpsCount} follow-up note(s) carried over.`
                : ''}
            </Text>
          </View>
        </View>
      </SMSModal>
    );
  }

  return (
    <SMSModal
      visible={visible}
      onClose={convertLead.isPending ? () => undefined : onClose}
      title="Convert Lead to Customer"
      subtitle={`Lead: ${lead.fullName}`}
      dismissOnBackdropPress={!convertLead.isPending}
      showCloseButton={!convertLead.isPending}
      testID="lead-convert-modal"
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={convertLead.isPending}
            onPress={onClose}
            style={{ flex: 1 }}
          />
          <SMSButton
            title={
              effectiveSelectedId
                ? 'Link & Convert'
                : 'Create Customer & Convert'
            }
            loading={convertLead.isPending}
            disabled={isLoading}
            onPress={() => void handleConvert()}
            style={{ flex: 1.5 }}
            testID="lead-convert-submit"
          />
        </View>
      }
    >
      {isLoading ? (
        <SMSLoading label="Checking duplicate customer profiles..." />
      ) : (
        <View style={styles.body}>
          {errorMsg ? (
            <View
              style={[
                styles.alertBox,
                {
                  backgroundColor: theme.colors.dangerSoft,
                  borderColor: theme.colors.danger,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.danger, fontSize: 13 }}>
                {errorMsg}
              </Text>
            </View>
          ) : null}

          {exactMatches.length > 0 ? (
            <View style={{ gap: 8 }}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                Exact Customer Matches Found ({exactMatches.length})
              </Text>
              {exactMatches.map((m) => {
                const selected = effectiveSelectedId === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => setSelectedExistingId(m.id)}
                    style={[
                      styles.radioCard,
                      {
                        backgroundColor: selected
                          ? theme.colors.primarySoft
                          : theme.colors.card,
                        borderColor: selected
                          ? theme.colors.primary
                          : theme.colors.border,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.inlineHead}>
                        <Text
                          style={{
                            color: theme.colors.textPrimary,
                            fontWeight: '700',
                            fontSize: 13,
                          }}
                        >
                          {m.fullName}
                        </Text>
                        <SMSBadge
                          label={m.customerCode}
                          variant="neutral"
                          size="sm"
                        />
                      </View>
                      <Text
                        style={{ color: theme.colors.textMuted, fontSize: 11 }}
                      >
                        {m.phoneNumber || m.email || 'Existing customer'}
                      </Text>
                    </View>
                    <SMSBadge
                      label={selected ? 'Selected' : 'Link'}
                      variant={selected ? 'primary' : 'neutral'}
                      size="sm"
                    />
                  </Pressable>
                );
              })}

              <Pressable
                onPress={() => setSelectedExistingId('__new__')}
                style={[
                  styles.radioCard,
                  {
                    backgroundColor:
                      selectedExistingId === '__new__'
                        ? theme.colors.primarySoft
                        : theme.colors.card,
                    borderColor:
                      selectedExistingId === '__new__'
                        ? theme.colors.primary
                        : theme.colors.border,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <UserPlus size={16} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontWeight: '600',
                    fontSize: 13,
                    flex: 1,
                  }}
                >
                  Create a brand-new customer profile instead
                </Text>
              </Pressable>
            </View>
          ) : (
            <View
              style={[
                styles.alertBox,
                {
                  backgroundColor: theme.colors.primarySoft,
                  borderColor: theme.colors.primaryBorder,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text
                style={{
                  color: theme.colors.primary,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                Ready to create a new customer profile for {lead.fullName}
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Contact info, lead source attribution, interested service, and
                follow-up notes will carry over automatically.
              </Text>
            </View>
          )}

          {fuzzyWarnings.length > 0 &&
          (!effectiveSelectedId || effectiveSelectedId === '__new__') ? (
            <View
              style={[
                styles.alertBox,
                {
                  backgroundColor: theme.colors.warningSoft,
                  borderColor: theme.colors.warning,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <View style={styles.inlineHead}>
                <AlertTriangle size={15} color={theme.colors.warning} />
                <Text
                  style={{
                    color: theme.colors.warning,
                    fontWeight: '700',
                    fontSize: 12,
                  }}
                >
                  Possible Phone Duplicate(s)
                </Text>
              </View>
              {fuzzyWarnings.map((fw) => (
                <Pressable
                  key={fw.id}
                  onPress={() => setSelectedExistingId(fw.id)}
                  style={styles.fuzzyRow}
                >
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 12,
                      flex: 1,
                    }}
                  >
                    {fw.fullName} ({fw.customerCode}) ·{' '}
                    {fw.phoneNumber || fw.phoneNormalized}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.primary,
                      fontSize: 11,
                      fontWeight: '700',
                    }}
                  >
                    Link instead
                  </Text>
                </Pressable>
              ))}
              <SMSCheckbox
                label="I confirm this is a distinct person — create new customer"
                checked={confirmFuzzyDuplicate}
                onChange={setConfirmFuzzyDuplicate}
              />
            </View>
          ) : null}

          <SMSSwitch
            label="Marketing Opt-in"
            description="Allow promotional WhatsApp, SMS, or email campaigns for this customer."
            value={marketingOptIn}
            onValueChange={setMarketingOptIn}
          />
        </View>
      )}
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  alertBox: { borderWidth: 1, padding: 10, gap: 6 },
  inlineHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  radioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  fuzzyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  footerRow: { flexDirection: 'row', gap: 10 },
});
