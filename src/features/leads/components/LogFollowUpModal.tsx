import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import {
  SMSButton,
  SMSModal,
  SMSTextarea,
} from '@/components/ui';
import {
  SMSDatePicker,
  SMSDropdown,
  SMSTimePicker,
  type SMSTimeValue,
} from '@/components/forms';
import { normalizeApiError } from '@/lib/api/errors';
import { useLeadMutations } from '../hooks/useLeads';
import type {
  FollowUpOutcome,
  FollowUpType,
  LeadDetailRecord,
  LeadRecord,
} from '../types';
import {
  FOLLOWUP_OUTCOME_OPTIONS,
  FOLLOWUP_TYPE_OPTIONS,
} from '../utils/leadConstants';

export interface LogFollowUpModalProps {
  visible: boolean;
  onClose: () => void;
  lead?: LeadRecord | LeadDetailRecord | null;
  orgId?: string | null;
  onConversionRequested?: (lead: LeadRecord | LeadDetailRecord) => void;
  onSuccess?: () => void;
}

export function LogFollowUpModal({
  visible,
  onClose,
  lead,
  orgId,
  onConversionRequested,
  onSuccess,
}: LogFollowUpModalProps) {
  if (!visible || !lead) return null;

  return (
    <LogFollowUpModalBody
      key={lead.id}
      visible={visible}
      onClose={onClose}
      lead={lead}
      orgId={orgId}
      onConversionRequested={onConversionRequested}
      onSuccess={onSuccess}
    />
  );
}

function LogFollowUpModalBody({
  visible,
  onClose,
  lead,
  orgId,
  onConversionRequested,
  onSuccess,
}: {
  visible: boolean;
  onClose: () => void;
  lead: LeadRecord | LeadDetailRecord;
  orgId?: string | null;
  onConversionRequested?: (lead: LeadRecord | LeadDetailRecord) => void;
  onSuccess?: () => void;
}) {
  const theme = useSmsTheme();
  const [followUpType, setFollowUpType] = useState<string>('call');
  const [outcome, setOutcome] = useState<string>('interested');
  const [notes, setNotes] = useState('');
  const [nextDate, setNextDate] = useState<Date | null>(null);
  const [nextTime, setNextTime] = useState<SMSTimeValue | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { logFollowUp } = useLeadMutations(orgId);

  const isConvertedOutcome = outcome === 'converted';

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!followUpType) {
      setErrorMsg('Follow-up type is required.');
      return;
    }
    if (!outcome) {
      setErrorMsg('Follow-up outcome is required.');
      return;
    }

    let nextFollowUpAt: string | undefined;
    if (!isConvertedOutcome && nextDate) {
      const combined = new Date(nextDate);
      const hours = nextTime?.hours ?? 10;
      const minutes = nextTime?.minutes ?? 0;
      combined.setHours(hours, minutes, 0, 0);
      nextFollowUpAt = combined.toISOString();
    }

    try {
      const res = await logFollowUp.mutateAsync({
        id: lead.id,
        payload: {
          followUpType: followUpType as FollowUpType,
          outcome: outcome as FollowUpOutcome,
          notes: notes.trim() || undefined,
          nextFollowUpAt,
        },
      });
      onClose();
      onSuccess?.();
      if (res?.promptConversion || isConvertedOutcome) {
        onConversionRequested?.(lead);
      }
    } catch (err) {
      setErrorMsg(normalizeApiError(err).message);
    }
  };

  return (
    <SMSModal
      visible={visible}
      onClose={logFollowUp.isPending ? () => undefined : onClose}
      title="Log Follow-up"
      subtitle={`Lead: ${lead.fullName}`}
      dismissOnBackdropPress={!logFollowUp.isPending}
      showCloseButton={!logFollowUp.isPending}
      testID="lead-log-followup-modal"
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={logFollowUp.isPending}
            onPress={onClose}
            style={{ flex: 1 }}
          />
          <SMSButton
            title={isConvertedOutcome ? 'Log & Convert' : 'Save Follow-up'}
            loading={logFollowUp.isPending}
            onPress={() => void handleSubmit()}
            style={{ flex: 1.4 }}
            testID="lead-log-followup-submit"
          />
        </View>
      }
    >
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

        <SMSDropdown
          label="Follow-up Type"
          required
          options={FOLLOWUP_TYPE_OPTIONS}
          value={followUpType}
          onChange={setFollowUpType}
          testID="lead-followup-type"
        />

        <SMSDropdown
          label="Outcome"
          required
          options={FOLLOWUP_OUTCOME_OPTIONS}
          value={outcome}
          onChange={setOutcome}
          testID="lead-followup-outcome"
        />

        {isConvertedOutcome ? (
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
              <Sparkles size={15} color={theme.colors.success} />
              <Text
                style={{
                  color: theme.colors.success,
                  fontWeight: '700',
                  fontSize: 12,
                }}
              >
                Ready to Convert
              </Text>
            </View>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              Saving with outcome &quot;Converted&quot; will immediately launch the
              customer conversion workflow so you can create or link a customer
              profile.
            </Text>
          </View>
        ) : null}

        <SMSTextarea
          label="Notes (Optional)"
          placeholder="Summary of call, customer questions, preferred date..."
          value={notes}
          onChangeText={(text) => setNotes(text.slice(0, 500))}
          maxLength={500}
          testID="lead-followup-notes"
        />

        {!isConvertedOutcome ? (
          <View style={styles.scheduleSection}>
            <SMSDatePicker
              label="Next Follow-up Date (Optional)"
              placeholder="Pick a follow-up date"
              value={nextDate}
              onChange={(date) => {
                setNextDate(date);
                if (!nextTime) {
                  setNextTime({ hours: 10, minutes: 0 });
                }
              }}
              testID="lead-followup-next-date"
            />
            {nextDate ? (
              <View style={styles.timeClearRow}>
                <View style={{ flex: 1 }}>
                  <SMSTimePicker
                    label="Next Follow-up Time"
                    value={nextTime}
                    onChange={setNextTime}
                    minuteStep={15}
                  />
                </View>
                <SMSButton
                  title="Clear"
                  variant="ghost"
                  size="sm"
                  onPress={() => {
                    setNextDate(null);
                    setNextTime(null);
                  }}
                />
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  alertBox: { borderWidth: 1, padding: 10, gap: 6 },
  inlineHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  scheduleSection: { gap: 10 },
  timeClearRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  footerRow: { flexDirection: 'row', gap: 10 },
});
