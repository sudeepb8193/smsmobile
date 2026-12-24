import { StyleSheet, View } from 'react-native';
import {
  ArrowRight,
  CalendarPlus,
  ExternalLink,
  Eye,
  RotateCcw,
  Sparkles,
  UserPlus,
  XCircle,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBottomSheet, SMSMenuItem } from '@/components/ui';
import type { LeadPermissions, LeadRecord } from '../types';

export interface LeadActionSheetProps {
  visible: boolean;
  onClose: () => void;
  lead?: LeadRecord | null;
  permissions: LeadPermissions;
  onViewDetails: (lead: LeadRecord) => void;
  onLogFollowUp: (lead: LeadRecord) => void;
  onAssign: (lead: LeadRecord) => void;
  onTransitionStatus: (lead: LeadRecord, toStatus: string) => void;
  onConvert: (lead: LeadRecord) => void;
  onMarkLost: (lead: LeadRecord) => void;
  onReopen: (lead: LeadRecord) => void;
  onOpenCustomer?: (customerId: string) => void;
}

export function LeadActionSheet({
  visible,
  onClose,
  lead,
  permissions,
  onViewDetails,
  onLogFollowUp,
  onAssign,
  onTransitionStatus,
  onConvert,
  onMarkLost,
  onReopen,
  onOpenCustomer,
}: LeadActionSheetProps) {
  const theme = useSmsTheme();

  if (!lead) return null;

  const isTerminal =
    lead.status === 'converted' || lead.status === 'lost';
  const nextStage =
    lead.status === 'new'
      ? 'contacted'
      : lead.status === 'contacted'
        ? 'qualified'
        : null;

  return (
    <SMSBottomSheet
      visible={visible}
      onClose={onClose}
      title={lead.fullName}
      subtitle={
        lead.phoneNumber ||
        lead.email ||
        lead.interestedService?.name ||
        'Lead quick actions'
      }
      testID="lead-action-sheet"
    >
      <View style={styles.list}>
        <SMSMenuItem
          title="View Lead Details"
          subtitle="Full timeline, assignment & conversion details"
          icon={() => <Eye size={18} color={theme.colors.primary} />}
          onPress={() => {
            onClose();
            onViewDetails(lead);
          }}
        />

        {permissions.canFollowUp && !isTerminal ? (
          <SMSMenuItem
            title="Log Follow-up"
            subtitle="Record call, WhatsApp, email, or schedule next follow-up"
            icon={() => <CalendarPlus size={18} color={theme.colors.primary} />}
            onPress={() => {
              onClose();
              onLogFollowUp(lead);
            }}
          />
        ) : null}

        {permissions.canAssign && lead.status !== 'converted' ? (
          <SMSMenuItem
            title={lead.activeAssignment ? 'Reassign Staff' : 'Assign Staff'}
            subtitle={
              lead.activeAssignment?.staff?.fullName
                ? `Current: ${lead.activeAssignment.staff.fullName}`
                : 'Select an owner for this lead'
            }
            icon={() => <UserPlus size={18} color={theme.colors.info} />}
            onPress={() => {
              onClose();
              onAssign(lead);
            }}
          />
        ) : null}

        {permissions.canUpdate && nextStage ? (
          <SMSMenuItem
            title={
              nextStage === 'contacted'
                ? 'Move to Contacted'
                : 'Move to Qualified'
            }
            icon={() => <ArrowRight size={18} color={theme.colors.info} />}
            onPress={() => {
              onClose();
              onTransitionStatus(lead, nextStage);
            }}
          />
        ) : null}

        {permissions.canConvert && !isTerminal ? (
          <SMSMenuItem
            title="Convert to Customer"
            subtitle="Link existing profile or create new customer"
            icon={() => <Sparkles size={18} color={theme.colors.success} />}
            onPress={() => {
              onClose();
              onConvert(lead);
            }}
          />
        ) : null}

        {lead.status === 'converted' &&
        lead.convertedCustomerId &&
        onOpenCustomer ? (
          <SMSMenuItem
            title="Open Customer Profile"
            icon={() => <ExternalLink size={18} color={theme.colors.success} />}
            onPress={() => {
              onClose();
              onOpenCustomer(lead.convertedCustomerId as string);
            }}
          />
        ) : null}

        {permissions.canMarkLost && !isTerminal ? (
          <SMSMenuItem
            title="Mark as Lost"
            icon={() => <XCircle size={18} color={theme.colors.danger} />}
            onPress={() => {
              onClose();
              onMarkLost(lead);
            }}
          />
        ) : null}

        {permissions.canReopen && lead.status === 'lost' ? (
          <SMSMenuItem
            title="Reopen Lead"
            subtitle="Move back to Contacted"
            icon={() => <RotateCcw size={18} color={theme.colors.warning} />}
            onPress={() => {
              onClose();
              onReopen(lead);
            }}
          />
        ) : null}
      </View>
    </SMSBottomSheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8, paddingBottom: 8 },
});
