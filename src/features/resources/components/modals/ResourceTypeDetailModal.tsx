import { StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard, SMSModal } from '@/components/ui';
import { useResourceTypeDetailQuery } from '../../hooks/useResources';
import {
  RESOURCE_CATEGORY_LABELS,
  RESOURCE_STATUS_META,
  ResourceIcon,
} from '../../utils/resourceHelpers';

export interface ResourceTypeDetailModalProps {
  visible: boolean;
  onClose: () => void;
  organizationId?: string | null;
  resourceTypeId: string | null;
}

export function ResourceTypeDetailModal({
  visible,
  onClose,
  organizationId,
  resourceTypeId,
}: ResourceTypeDetailModalProps) {
  const theme = useSmsTheme();
  const { data, isLoading, isError, error, refetch } =
    useResourceTypeDetailQuery(organizationId, visible ? resourceTypeId : null);

  if (!visible || !resourceTypeId) return null;

  return (
    <SMSModal
      testID="resource-type-detail-modal"
      visible={visible}
      onClose={onClose}
      title="Resource Type Details"
      footer={
        <SMSButton
          title="Close"
          variant="outline"
          onPress={onClose}
          fullWidth
        />
      }
    >
      {isLoading ? (
        <SMSLoading label="Loading resource type..." />
      ) : isError || !data ? (
        <SMSErrorState
          message={
            normalizeApiError(error).message ||
            'Unable to load resource type details.'
          }
          retryLabel="Retry"
          onRetry={() => void refetch()}
        />
      ) : (
        <View style={styles.stack}>
          <SMSCard variant="outlined" style={styles.heroCard}>
            <View style={styles.heroRow}>
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: theme.colors.primarySoft,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <ResourceIcon
                  iconKey={data.iconKey}
                  category={data.category}
                  size={22}
                  color={theme.colors.primary}
                />
              </View>
              <View style={styles.flex1}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.md,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {data.name}
                </Text>
                <View style={styles.badges}>
                  <SMSBadge
                    label={
                      RESOURCE_CATEGORY_LABELS[data.category] || data.category
                    }
                    variant="neutral"
                    size="sm"
                  />
                  <SMSBadge
                    label={data.status === 'active' ? 'Active' : 'Inactive'}
                    variant={data.status === 'active' ? 'success' : 'danger'}
                    size="sm"
                  />
                </View>
              </View>
              <View style={styles.countCol}>
                <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                  Instances
                </Text>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.lg,
                    fontWeight: theme.typography.fontWeights.bold,
                    fontFamily: 'monospace',
                  }}
                >
                  {data.physicalResourceCount ?? 0}
                </Text>
              </View>
            </View>
          </SMSCard>

          {data.description ? (
            <View
              style={[
                styles.descBox,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.borderSubtle,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  lineHeight: 17,
                }}
              >
                {data.description}
              </Text>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 11,
                fontWeight: '700',
                textTransform: 'uppercase',
              }}
            >
              Physical Instances ({data.physicalResources?.length || 0})
            </Text>
            {data.physicalResources?.length ? (
              data.physicalResources.map((r) => {
                const sm =
                  RESOURCE_STATUS_META[r.status] || RESOURCE_STATUS_META.active;
                return (
                  <View
                    key={r.id}
                    style={[
                      styles.itemRow,
                      {
                        backgroundColor: theme.colors.surface,
                        borderColor: theme.colors.borderSubtle,
                        borderRadius: theme.radius.lg,
                      },
                    ]}
                  >
                    <View style={styles.flex1}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.xs,
                          fontWeight: '700',
                        }}
                      >
                        {r.label}
                      </Text>
                      <Text
                        style={{ color: theme.colors.textMuted, fontSize: 11 }}
                      >
                        {r.branch?.name || 'Branch'} • Cap {r.capacity}
                      </Text>
                    </View>
                    <SMSBadge label={sm.label} variant={sm.variant} size="sm" />
                  </View>
                );
              })
            ) : (
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                No physical resources assigned yet.
              </Text>
            )}
          </View>

          <View style={styles.section}>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 11,
                fontWeight: '700',
                textTransform: 'uppercase',
              }}
            >
              Linked Services ({data.serviceMappings?.length || 0})
            </Text>
            {data.serviceMappings?.length ? (
              data.serviceMappings.map((m) => (
                <View
                  key={m.id}
                  style={[
                    styles.itemRow,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <View style={styles.flex1}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: '700',
                      }}
                    >
                      {m.service?.name || 'Service'}
                    </Text>
                    <Text
                      style={{ color: theme.colors.textMuted, fontSize: 11 }}
                    >
                      Qty required: {m.quantityRequired}
                    </Text>
                  </View>
                  <SMSBadge
                    label={m.requirementLevel}
                    variant={
                      m.requirementLevel === 'required' ? 'primary' : 'neutral'
                    }
                    size="sm"
                  />
                </View>
              ))
            ) : (
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                No service mappings attached.
              </Text>
            )}
          </View>
        </View>
      )}
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  flex1: { flex: 1 },
  heroCard: { padding: 12 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badges: { flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' },
  countCol: { alignItems: 'flex-end' },
  descBox: { padding: 10, borderWidth: 1 },
  section: { gap: 8 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
});
