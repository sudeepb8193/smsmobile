import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import { RecordEmploymentChangeModal } from '../modals/RecordEmploymentChangeModal';
import type {
  CreateEmploymentChangePayload,
  StaffEmploymentHistoryRecord,
  StaffRecord,
} from '../../types';

export interface StaffEmploymentTabProps {
  staff: StaffRecord;
  history?: StaffEmploymentHistoryRecord[];
  onRecordChange: (payload: CreateEmploymentChangePayload) => Promise<void>;
  loading?: boolean;
}

export function StaffEmploymentTab({
  staff,
  history = [],
  onRecordChange,
  loading = false,
}: StaffEmploymentTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(staff.homeBranchId);
  const [modalOpen, setModalOpen] = useState(false);

  const current = staff.currentEmployment ?? history[0] ?? {};
  const canCreate = can('staff_employment.create') || can('staff_employment.manage');
  const now = new Date();

  return (
    <View style={styles.container}>
      <SMSCard style={styles.card}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Current Employment Status
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Active title and operational position within the salon hierarchy.
            </Text>
          </View>
          {canCreate ? (
            <SMSButton
              testID="record-employment-change-btn"
              title="Record Change"
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
              onPress={() => setModalOpen(true)}
            />
          ) : null}
        </View>

        <View style={styles.tilesGrid}>
          <View
            style={[
              styles.tile,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Designation
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 13,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {current.designation || 'Staff Member'}
            </Text>
            <SMSBadge label="Current Title" variant="primary" size="sm" />
          </View>

          <View
            style={[
              styles.tile,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Department
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 13,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {current.department || 'Operations'}
            </Text>
          </View>

          <View
            style={[
              styles.tile,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Employment Type
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 13,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {String(current.employmentType || 'full_time').replace('_', ' ')}
            </Text>
          </View>

          <View
            style={[
              styles.tile,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Joining Date
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 13,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {current.joiningDate
                ? new Date(current.joiningDate).toLocaleDateString()
                : new Date(staff.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
      </SMSCard>

      <SMSCard style={styles.card}>
        <View style={styles.headerText}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            Employment History & Promotion Timeline
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Immutable audit record of role changes, promotions, and department transfers.
          </Text>
        </View>

        {history.length === 0 ? (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            No historical records available.
          </Text>
        ) : (
          <View style={styles.timelineList}>
            {history.map((item, idx) => {
              const eff = new Date(item.effectiveFrom);
              const isFuture = eff > now;
              const isCurrent = idx === 0 && !isFuture;

              return (
                <View
                  key={item.id}
                  style={[
                    styles.timelineItem,
                    {
                      borderColor: theme.colors.borderSubtle,
                      backgroundColor: theme.colors.cardHover,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <View style={styles.timelineTop}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 13,
                        fontWeight: theme.typography.fontWeights.bold,
                        flex: 1,
                      }}
                    >
                      {item.designation} • {item.department}
                    </Text>
                    {isCurrent ? (
                      <SMSBadge label="Active" variant="primary" size="sm" />
                    ) : isFuture ? (
                      <SMSBadge label="Future Effective" variant="warning" size="sm" />
                    ) : null}
                  </View>

                  <View style={styles.timelineMeta}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      Effective: {new Date(item.effectiveFrom).toLocaleDateString()}
                    </Text>
                    <SMSBadge
                      label={String(item.changeReason || 'promotion').replace('_', ' ')}
                      variant="neutral"
                      size="sm"
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </SMSCard>

      <RecordEmploymentChangeModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        staff={staff}
        loading={loading}
        onRecord={async (payload) => {
          await onRecordChange(payload);
          setModalOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  card: { gap: 12 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerText: { flex: 1, gap: 2 },
  tilesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '48%', borderWidth: 1, padding: 10, gap: 4 },
  timelineList: { gap: 8 },
  timelineItem: { borderWidth: 1, padding: 10, gap: 6 },
  timelineTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timelineMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
