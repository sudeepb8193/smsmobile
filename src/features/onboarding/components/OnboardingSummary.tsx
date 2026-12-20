import { StyleSheet, Text, View } from 'react-native';
import { Building2, Clock, Globe2, Mail, MapPin, Phone } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge, SMSCard } from '@/components/ui';
import type { OnboardingDraft } from '../types';
import { BUSINESS_TYPE_OPTIONS, getCurrencySymbol } from '../utils/constants';
import { toE164Phone } from '../utils/payloadMapper';

export interface OnboardingSummaryProps {
  draft: OnboardingDraft;
}

export function OnboardingSummary({ draft }: OnboardingSummaryProps) {
  const theme = useSmsTheme();

  const businessLabel =
    BUSINESS_TYPE_OPTIONS.find((b) => b.value === draft.profile.businessType)?.label ??
    draft.profile.businessType;
  const primaryContact =
    draft.contacts.find((c) => c.contactType === 'primary') ?? draft.contacts[0];
  const registeredAddress =
    draft.addresses.find((a) => a.addressType === 'registered') ?? draft.addresses[0];

  const openDaysCount = draft.businessHours.filter((d) => d.isOpen).length;
  const currencySymbol = getCurrencySymbol(draft.settings.currencyCode);
  const formattedPhone = primaryContact
    ? toE164Phone(primaryContact.phoneCountryCode, primaryContact.phoneNumber) || 'Not set'
    : 'Not set';

  return (
    <SMSCard
      variant="accent"
      style={{
        backgroundColor: theme.isDark ? theme.colors.surface : theme.colors.primarySoft,
      }}
    >
      <View style={styles.headerRow}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.md,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          Organization Setup Summary
        </Text>
        <SMSBadge label="Ready to Save" variant="gold" size="sm" showDot />
      </View>

      <View style={styles.rows}>
        <View style={styles.summaryRow}>
          <Building2 size={15} color={theme.colors.primary} />
          <Text style={[styles.rowText, { color: theme.colors.textSecondary }]} numberOfLines={2}>
            <Text style={{ fontWeight: '700', color: theme.colors.textPrimary }}>
              {draft.profile.name || 'Unnamed Salon'}
            </Text>
            {` • ${businessLabel} (/${draft.profile.slug || 'slug'})`}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Phone size={15} color={theme.colors.primary} />
          <Text style={[styles.rowText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {formattedPhone}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Mail size={15} color={theme.colors.primary} />
          <Text style={[styles.rowText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {primaryContact?.email || 'No primary email'}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <MapPin size={15} color={theme.colors.primary} />
          <Text style={[styles.rowText, { color: theme.colors.textSecondary }]} numberOfLines={2}>
            {registeredAddress?.addressLine1
              ? `${registeredAddress.addressLine1}, ${registeredAddress.city}, ${registeredAddress.state} ${registeredAddress.postalCode}, ${registeredAddress.country}`
              : 'Address incomplete'}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Globe2 size={15} color={theme.colors.primary} />
          <Text style={[styles.rowText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {`${draft.settings.currencyCode} (${currencySymbol}) • ${draft.settings.timezone} • ${draft.settings.dateFormat}`}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Clock size={15} color={theme.colors.primary} />
          <Text style={[styles.rowText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {`${openDaysCount} working days configured (${draft.settings.timeFormat === 'h12' ? '12h' : '24h'})`}
          </Text>
        </View>
      </View>
    </SMSCard>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  rows: {
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  rowText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
});
