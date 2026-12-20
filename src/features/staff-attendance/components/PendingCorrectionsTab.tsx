import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CheckCircle2, ExternalLink } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSSearchInput } from '@/components/forms';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import {
  SMSAvatar,
  SMSBadge,
  SMSButton,
  SMSCard,
} from '@/components/ui';
import type { AttendanceCorrectionRecord } from '../types';
import { formatDisplayDate, formatTimeIso } from '../utils';

export interface PendingCorrectionsTabProps {
  items: AttendanceCorrectionRecord[];
  totalCount?: number;
  isLoading?: boolean;
  isFetchingNextPage?: boolean;
  hasNextPage?: boolean;
  onLoadMore?: () => void;
  searchQuery: string;
  onSearchChange: (nextSearch: string) => void;
  onReviewCorrection: (correction: AttendanceCorrectionRecord) => void;
  canApprove?: boolean;
}

export function PendingCorrectionsTab({
  items,
  totalCount = 0,
  isLoading = false,
  isFetchingNextPage = false,
  hasNextPage = false,
  onLoadMore,
  searchQuery,
  onSearchChange,
  onReviewCorrection,
  canApprove = false,
}: PendingCorrectionsTabProps) {
  const theme = useSmsTheme();

  return (
    <View testID="pending-corrections-tab" style={styles.container}>
      <SMSCard style={styles.headerCard}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: 15,
            fontWeight: '700',
          }}
        >
          Pending Attendance Corrections ({totalCount})
        </Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          Audit-controlled employee requests to fix missing or incorrect punches.
        </Text>
        <SMSSearchInput
          testID="corrections-search-input"
          placeholder="Search employee name or code..."
          value={searchQuery}
          onChangeText={onSearchChange}
        />
      </SMSCard>

      {isLoading && items.length === 0 ? (
        <SMSLoading label="Loading pending corrections..." />
      ) : items.length === 0 ? (
        <SMSEmptyState
          title="No pending correction requests"
          description="All staff attendance correction submissions have been reviewed."
        />
      ) : (
        <View style={styles.list}>
          {items.map((corr) => (
            <SMSCard
              key={corr.id}
              testID={`correction-card-${corr.id}`}
              style={styles.card}
            >
              <View style={styles.topRow}>
                <SMSAvatar
                  name={corr.staff?.fullName ?? 'Staff'}
                  uri={corr.staff?.profilePhotoUrl}
                  size="sm"
                />
                <View style={styles.identity}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 14,
                      fontWeight: '700',
                    }}
                  >
                    {corr.staff?.fullName ?? 'Staff Member'}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {corr.staff?.employeeCode ?? '—'} •{' '}
                    {formatDisplayDate(corr.correctionDate)}
                  </Text>
                </View>
                <SMSBadge label="Pending Sign-Off" variant="warning" size="sm" />
              </View>

              <View
                style={[
                  styles.timesBox,
                  {
                    backgroundColor: theme.colors.cardHover,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={styles.timeCol}>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    Original
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    {formatTimeIso(corr.attendance?.checkInAt, 'None')} —{' '}
                    {formatTimeIso(corr.attendance?.checkOutAt, 'None')}
                  </Text>
                </View>
                <ArrowRight size={14} color={theme.colors.primary} />
                <View style={styles.timeCol}>
                  <Text style={{ color: theme.colors.success, fontSize: 10 }}>
                    Proposed
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.success,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {formatTimeIso(corr.requestedCheckInAt, 'None')} —{' '}
                    {formatTimeIso(corr.requestedCheckOutAt, 'None')}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.reasonBox,
                  {
                    backgroundColor: theme.colors.cardHover,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: 12,
                    fontStyle: 'italic',
                  }}
                >
                  &quot;{corr.reason}&quot;
                </Text>
              </View>

              <View style={styles.bottomRow}>
                {corr.supportingDocumentUrl ? (
                  <Pressable
                    onPress={() => {
                      if (corr.supportingDocumentUrl) {
                        void Linking.openURL(corr.supportingDocumentUrl);
                      }
                    }}
                    style={styles.evidenceLink}
                  >
                    <ExternalLink size={12} color={theme.colors.primary} />
                    <Text
                      style={{
                        color: theme.colors.primary,
                        fontSize: 11,
                        fontWeight: '600',
                        textDecorationLine: 'underline',
                      }}
                    >
                      View Evidence
                    </Text>
                  </Pressable>
                ) : (
                  <View />
                )}

                {canApprove ? (
                  <SMSButton
                    testID={`review-correction-btn-${corr.id}`}
                    title="Review & Decide"
                    variant="primary"
                    size="sm"
                    leftIcon={<CheckCircle2 size={14} color="#FFFFFF" />}
                    onPress={() => onReviewCorrection(corr)}
                  />
                ) : null}
              </View>
            </SMSCard>
          ))}

          {hasNextPage && onLoadMore ? (
            <SMSButton
              testID="corrections-load-more-btn"
              title={
                isFetchingNextPage ? 'Loading more...' : 'Load More Requests'
              }
              variant="outline"
              loading={isFetchingNextPage}
              onPress={onLoadMore}
              fullWidth
            />
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  headerCard: { gap: 8 },
  list: { gap: 10 },
  card: { gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  identity: { flex: 1, gap: 2 },
  timesBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  timeCol: { flex: 1, gap: 2 },
  reasonBox: { borderWidth: 1, padding: 10 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  evidenceLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
