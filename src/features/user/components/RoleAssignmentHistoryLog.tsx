import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Clock, History, UserCheck } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge, SMSCard } from '@/components/ui';
import { SMSEmptyState } from '@/components/feedback';
import type { UserRoleRef } from '../types';

function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return 'N/A';
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? dateStr : parsed.toLocaleString();
}

export interface RoleAssignmentHistoryLogProps {
  activeRoles: UserRoleRef[];
  historicalRoles: UserRoleRef[];
}

export function RoleAssignmentHistoryLog({
  activeRoles,
  historicalRoles,
}: RoleAssignmentHistoryLogProps) {
  const theme = useSmsTheme();
  const hasEntries = activeRoles.length > 0 || historicalRoles.length > 0;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <History size={16} color={theme.colors.primary} />
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.sm,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          Role Assignment Audit Log
        </Text>
      </View>

      {!hasEntries ? (
        <SMSEmptyState
          title="No Assignment History"
          description="No role assignment history found for this user."
        />
      ) : (
        <View style={styles.stack}>
          {activeRoles.map((r) => (
            <SMSCard
              key={`active-${r.assignmentId || r.roleId || r.id}`}
              style={styles.logCard}
            >
              <View style={styles.topRow}>
                <View style={styles.nameRow}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.sm,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {r.name}
                  </Text>
                  {r.isPrimary ? (
                    <SMSBadge label="Primary" variant="primary" size="sm" />
                  ) : null}
                </View>
                <SMSBadge label="Active" variant="success" size="sm" />
              </View>

              <View style={styles.metaLine}>
                <CheckCircle2 size={12} color={theme.colors.success} />
                <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                  Assigned: {formatDateTime(r.assignedAt)}
                </Text>
              </View>
              <View style={styles.metaLine}>
                <UserCheck size={12} color={theme.colors.textMuted} />
                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  By: {r.assignedBy || 'System'} • Current assignment
                </Text>
              </View>
            </SMSCard>
          ))}

          {historicalRoles.map((r) => (
            <SMSCard
              key={`history-${r.assignmentId || r.roleId || r.id}`}
              style={[styles.logCard, { opacity: 0.8 }]}
            >
              <View style={styles.topRow}>
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.semibold,
                  }}
                >
                  {r.name}
                </Text>
                <SMSBadge label="Removed" variant="neutral" size="sm" />
              </View>

              <View style={styles.metaLine}>
                <Clock size={12} color={theme.colors.textMuted} />
                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  Assigned: {formatDateTime(r.assignedAt)}
                </Text>
              </View>
              <View style={styles.metaLine}>
                <Clock size={12} color={theme.colors.danger} />
                <Text style={{ color: theme.colors.danger, fontSize: 11 }}>
                  Removed: {formatDateTime(r.removedAt)} • By: {r.assignedBy || 'System'}
                </Text>
              </View>
            </SMSCard>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stack: {
    gap: 8,
  },
  logCard: {
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  nameRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
