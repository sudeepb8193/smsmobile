import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle, Clock, Scissors, Tag } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSSearchInput } from '@/components/forms';
import { SMSBadge, SMSButton, SMSModal } from '@/components/ui';
import { renderCategoryIcon } from '../constants/iconCatalog';
import type { ServiceCategoryRecord } from '../types';

export interface CategoryServicesModalProps {
  visible: boolean;
  onClose: () => void;
  category: ServiceCategoryRecord | null;
  branchName?: string | null;
}

export function CategoryServicesModal({
  visible,
  onClose,
  category,
  branchName,
}: CategoryServicesModalProps) {
  const theme = useSmsTheme();
  const [searchTerm, setSearchTerm] = useState('');

  const services = useMemo(() => category?.services ?? [], [category]);

  const filteredServices = useMemo(() => {
    if (!searchTerm.trim()) return services;
    const term = searchTerm.trim().toLowerCase();
    return services.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        s.slug.toLowerCase().includes(term),
    );
  }, [services, searchTerm]);

  if (!category) return null;

  return (
    <SMSModal
      testID="category-services-modal"
      visible={visible}
      onClose={onClose}
      title={category.name}
      subtitle={`Assigned salon services (${services.length})${branchName ? ` • ${branchName}` : ''}`}
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            testID="category-services-close-btn"
            title="Close"
            variant="ghost"
            onPress={onClose}
          />
        </View>
      }
    >
      <View style={styles.stack}>
        {/* Category Header Summary */}
        <View
          style={[
            styles.contextCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <View
            style={[
              styles.iconTile,
              {
                backgroundColor: theme.colors.primarySoft,
                borderColor: theme.colors.primaryBorder,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            {renderCategoryIcon(category.iconKey, 18, theme.colors.primary)}
          </View>
          <View style={styles.contextInfo}>
            <View style={styles.slugRow}>
              <Tag size={12} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: 11,
                  fontWeight: theme.typography.fontWeights.semibold,
                }}
              >
                {category.slug}
              </Text>
              <SMSBadge
                label={category.status === 'active' ? 'Active' : 'Inactive'}
                variant={category.status === 'active' ? 'success' : 'warning'}
                size="sm"
              />
            </View>
            {category.description ? (
              <Text
                numberOfLines={2}
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  marginTop: 2,
                }}
              >
                {category.description}
              </Text>
            ) : null}
          </View>
        </View>

        {services.length > 3 ? (
          <SMSSearchInput
            testID="category-services-search"
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholder="Filter services by name or slug..."
          />
        ) : null}

        {filteredServices.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Scissors size={26} color={theme.colors.textMuted} />
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              {searchTerm
                ? 'No matching services found'
                : 'No services in this category yet'}
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                textAlign: 'center',
              }}
            >
              {searchTerm
                ? `No services match "${searchTerm}". Try another keyword.`
                : `Services configured under "${category.name}" in Service Management will appear here automatically.`}
            </Text>
          </View>
        ) : (
          <View style={styles.listStack}>
            {filteredServices.map((srv) => (
              <View
                key={srv.id}
                testID={`category-service-row-${srv.id}`}
                style={[
                  styles.serviceRow,
                  {
                    backgroundColor: theme.colors.card,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={styles.serviceLeft}>
                  <View
                    style={[
                      styles.srvIcon,
                      {
                        backgroundColor: theme.colors.primarySoft,
                        borderRadius: theme.radius.sm,
                      },
                    ]}
                  >
                    <Scissors size={14} color={theme.colors.primary} />
                  </View>
                  <View style={styles.serviceMeta}>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {srv.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: 10,
                      }}
                    >
                      {srv.slug}
                    </Text>
                    <View style={styles.durationRow}>
                      <Clock size={11} color={theme.colors.textMuted} />
                      <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                        {srv.baseDurationMinutes} mins
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.serviceRight}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    ₹
                    {Number(srv.basePriceAmount || 0).toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </Text>
                  <SMSBadge
                    label={srv.status === 'active' ? 'Active' : 'Inactive'}
                    variant={srv.status === 'active' ? 'success' : 'neutral'}
                    size="sm"
                  />
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Module 11 relationship notice */}
        <View
          style={[
            styles.noticeBox,
            {
              backgroundColor: theme.colors.primarySoft,
              borderColor: theme.colors.primaryBorder,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <AlertCircle size={16} color={theme.colors.primary} />
          <View style={styles.noticeContent}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Service Catalog Relationship
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 11,
                lineHeight: 16,
              }}
            >
              Services are organized here in Module 10 (Service Category
              Management). Pricing, staff allocations, and consumable formulas are
              configured in Service Management (Module 11).
            </Text>
          </View>
        </View>
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 12,
  },
  contextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    padding: 10,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contextInfo: {
    flex: 1,
  },
  slugRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  emptyBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 6,
  },
  listStack: {
    gap: 8,
  },
  serviceRow: {
    borderWidth: 1,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  serviceLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  srvIcon: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceMeta: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  serviceRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    padding: 10,
  },
  noticeContent: {
    flex: 1,
    gap: 2,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
});
