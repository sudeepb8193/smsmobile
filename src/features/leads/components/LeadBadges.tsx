import { StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Globe,
  Info,
  MessageSquare,
  Phone,
  Share2,
  UserPlus,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSAvatar, SMSBadge, type SMSBadgeVariant } from '@/components/ui';
import type { LeadRecord, LeadStaffRef } from '../types';
import { getLeadSourceLabel, getLeadStatusMeta } from '../utils/leadConstants';

export function LeadStatusBadge({ status }: { status?: string | null }) {
  const meta = getLeadStatusMeta(status);
  return (
    <SMSBadge
      label={meta.label}
      variant={meta.variant as SMSBadgeVariant}
      size="sm"
      showDot
    />
  );
}

export function LeadSourceBadge({
  source,
  detail,
}: {
  source?: string | null;
  detail?: string | null;
}) {
  const theme = useSmsTheme();
  const label = getLeadSourceLabel(source);

  const renderIcon = () => {
    const color = theme.colors.textSecondary;
    switch (source) {
      case 'website':
        return <Globe size={11} color={color} />;
      case 'social_media':
        return <Share2 size={11} color={color} />;
      case 'phone':
        return <Phone size={11} color={color} />;
      case 'walk_in':
        return <UserPlus size={11} color={color} />;
      default:
        return <MessageSquare size={11} color={color} />;
    }
  };

  return (
    <View
      style={[
        styles.sourcePill,
        {
          backgroundColor: theme.colors.cardHover,
          borderColor: theme.colors.borderSubtle,
          borderRadius: theme.radius.sm,
        },
      ]}
    >
      {renderIcon()}
      <Text
        numberOfLines={1}
        style={{
          color: theme.colors.textSecondary,
          fontSize: 11,
          fontWeight: '600',
          maxWidth: 160,
        }}
      >
        {label}
        {detail ? ` · ${detail}` : ''}
      </Text>
    </View>
  );
}

export function LeadAttentionBadges({
  lead,
}: {
  lead?: Pick<LeadRecord, 'needsContactInfo' | 'needsReassignment'> | null;
}) {
  if (!lead) return null;

  return (
    <View style={styles.attentionRow}>
      {lead.needsContactInfo ? (
        <View style={styles.inlineIconWrap}>
          <SMSBadge
            label="Missing Contact"
            variant="warning"
            size="sm"
          />
        </View>
      ) : null}
      {lead.needsReassignment ? (
        <View style={styles.inlineIconWrap}>
          <SMSBadge
            label="Needs Reassignment"
            variant="danger"
            size="sm"
          />
        </View>
      ) : null}
    </View>
  );
}

export function LeadAttentionHint({
  type,
  label,
}: {
  type: 'warning' | 'info';
  label: string;
}) {
  const theme = useSmsTheme();
  const color = type === 'warning' ? theme.colors.warning : theme.colors.info;
  return (
    <View style={styles.inlineIconWrap}>
      {type === 'warning' ? (
        <AlertTriangle size={13} color={color} />
      ) : (
        <Info size={13} color={color} />
      )}
      <Text style={{ color, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export function StaffAssigneeAvatar({
  staff,
  isCrossBranch = false,
  size = 'sm',
}: {
  staff?: Pick<LeadStaffRef, 'fullName' | 'profilePhotoUrl'> | null;
  isCrossBranch?: boolean;
  size?: 'xs' | 'sm' | 'md';
}) {
  const theme = useSmsTheme();

  if (!staff) {
    return (
      <Text
        style={{
          color: theme.colors.textMuted,
          fontSize: 12,
          fontStyle: 'italic',
        }}
      >
        Unassigned
      </Text>
    );
  }

  return (
    <View style={styles.staffWrap}>
      <SMSAvatar
        uri={staff.profilePhotoUrl ?? undefined}
        name={staff.fullName}
        size={size === 'xs' ? 'xs' : 'xs'}
      />
      <Text
        numberOfLines={1}
        style={{
          color: theme.colors.textPrimary,
          fontSize: 12,
          fontWeight: '600',
          flexShrink: 1,
        }}
      >
        {staff.fullName}
      </Text>
      {isCrossBranch ? (
        <SMSBadge label="Cross-Branch" variant="gold" size="sm" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  attentionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  inlineIconWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  staffWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
});
