import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Edit2, Plus, Trash2 } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { SMSDropdown } from '@/components/forms';
import { SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
  SMSInput,
  SMSModal,
  SMSSwitch,
} from '@/components/ui';
import {
  useRequiredProductsQuery,
  useServiceMutations,
} from '../../hooks/useServices';
import type { RequiredProductItem } from '../../types';
import {
  PRODUCT_UNIT_OPTIONS,
  SAMPLE_PRODUCT_OPTIONS,
  sanitizeDecimalInput,
  validateProductQuantity,
} from '../../utils/serviceValidation';

export interface RequiredProductsTabProps {
  serviceId: string;
  organizationId?: string | null;
  canEdit: boolean;
}

export function RequiredProductsTab({
  serviceId,
  organizationId,
  canEdit,
}: RequiredProductsTabProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const { data, isLoading } = useRequiredProductsQuery(
    serviceId,
    organizationId,
  );
  const mutations = useServiceMutations(organizationId);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [productId, setProductId] = useState<string>(
    SAMPLE_PRODUCT_OPTIONS[0].value,
  );
  const [quantityPerService, setQuantityPerService] = useState('30');
  const [unit, setUnit] = useState('ml');
  const [isMandatory, setIsMandatory] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const items = data?.items ?? [];
  const basePrice = data?.basePriceAmount ?? 0;
  const estimatedCost = data?.totalEstimatedProductCost ?? 0;
  const estimatedMargin = data?.estimatedMargin ?? 0;
  const marginPercentage = data?.marginPercentage ?? 0;

  const getProductName = (id: string) => {
    const found = SAMPLE_PRODUCT_OPTIONS.find((p) => p.value === id);
    return found ? found.label : `Product ID: ${id.slice(0, 8)}...`;
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setProductId(SAMPLE_PRODUCT_OPTIONS[0].value);
    setQuantityPerService('30');
    setUnit('ml');
    setIsMandatory(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: RequiredProductItem) => {
    setEditingId(item.id);
    setProductId(item.productId);
    setQuantityPerService(String(item.quantityPerService));
    setUnit(item.unit);
    setIsMandatory(item.isMandatory);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    const err = validateProductQuantity(quantityPerService);
    if (err) {
      showToast({ message: err, variant: 'error' });
      return;
    }

    try {
      const qty = Number(quantityPerService);
      if (editingId) {
        await mutations.updateRequiredProduct.mutateAsync({
          serviceId,
          mappingId: editingId,
          dto: { quantityPerService: qty, unit, isMandatory },
        });
      } else {
        await mutations.addRequiredProduct.mutateAsync({
          serviceId,
          dto: { productId, quantityPerService: qty, unit, isMandatory },
        });
      }
      setIsModalOpen(false);
    } catch {
      // Toast handled in mutation
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      await mutations.deleteRequiredProduct.mutateAsync({
        serviceId,
        mappingId: deletingId,
      });
      setDeletingId(null);
    } catch {
      // Toast handled in mutation
    }
  };

  if (isLoading) {
    return <SMSLoading label="Loading required products (BOM)..." />;
  }

  return (
    <View testID="service-products-tab" style={styles.container}>
      {/* Margin Awareness Tiles */}
      <View style={styles.metricsRow}>
        <SMSCard style={styles.metricCard}>
          <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>
            PRODUCT COST
          </Text>
          <Text
            style={{
              color: theme.colors.danger,
              fontSize: theme.typography.fontSizes.lg,
              fontWeight: theme.typography.fontWeights.bold,
              marginTop: 4,
            }}
          >
            ₹{estimatedCost}
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
            Back-bar consumables
          </Text>
        </SMSCard>

        <SMSCard style={styles.metricCard}>
          <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>
            SERVICE PRICE
          </Text>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.lg,
              fontWeight: theme.typography.fontWeights.bold,
              marginTop: 4,
            }}
          >
            ₹{basePrice}
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
            Charged to client
          </Text>
        </SMSCard>
      </View>

      <SMSCard>
        <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>
          ESTIMATED SERVICE MARGIN
        </Text>
        <Text
          style={{
            color: theme.colors.success,
            fontSize: theme.typography.fontSizes.xl,
            fontWeight: theme.typography.fontWeights.bold,
            marginTop: 4,
          }}
        >
          ₹{estimatedMargin}{' '}
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
            }}
          >
            ({marginPercentage}%)
          </Text>
        </Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
          Labor & overhead gross margin
        </Text>
      </SMSCard>

      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.flex1}>
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
                textTransform: 'uppercase',
              }}
            >
              Bill of Materials (BOM)
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
                marginTop: 2,
              }}
            >
              Service Consumable Requirements
            </Text>
          </View>
          {canEdit ? (
            <SMSButton
              testID="products-add-btn"
              title="Add"
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
              onPress={handleOpenAdd}
            />
          ) : null}
        </View>

        {items.length === 0 ? (
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
              textAlign: 'center',
              paddingVertical: 16,
            }}
          >
            No required products attached to this service yet. Add consumable bleach, developer, or oils to track gross margin.
          </Text>
        ) : (
          <View style={styles.itemsList}>
            {items.map((item) => (
              <View
                key={item.id}
                testID={`product-bom-row-${item.id}`}
                style={[
                  styles.itemCard,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.bold,
                      flex: 1,
                    }}
                  >
                    {getProductName(item.productId)}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.danger,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.bold,
                      fontFamily: 'monospace',
                    }}
                  >
                    ₹{item.estimatedLineCost}
                  </Text>
                </View>

                <View style={styles.rowBetween}>
                  <View style={styles.badgeGroup}>
                    <SMSBadge
                      label={`${item.quantityPerService} ${item.unit}`}
                      variant="neutral"
                      size="sm"
                    />
                    <SMSBadge
                      label={
                        item.isMandatory
                          ? 'Mandatory (Auto-deducted)'
                          : 'Optional'
                      }
                      variant={item.isMandatory ? 'primary' : 'info'}
                      size="sm"
                    />
                  </View>
                  {canEdit ? (
                    <View style={styles.cardActions}>
                      <SMSIconButton
                        testID={`product-edit-${item.id}`}
                        accessibilityLabel="Edit product requirement"
                        variant="outline"
                        onPress={() => handleOpenEdit(item)}
                        icon={<Edit2 size={14} color={theme.colors.primary} />}
                      />
                      <SMSIconButton
                        testID={`product-delete-${item.id}`}
                        accessibilityLabel="Remove product requirement"
                        variant="outline"
                        onPress={() => setDeletingId(item.id)}
                        icon={<Trash2 size={14} color={theme.colors.danger} />}
                      />
                    </View>
                  ) : null}
                </View>

                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: 10,
                    fontFamily: 'monospace',
                  }}
                >
                  Est. Unit Cost: ₹{item.unitCost}/{item.unit}
                </Text>
              </View>
            ))}
          </View>
        )}
      </SMSCard>

      <SMSModal
        testID="product-bom-modal"
        visible={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          editingId
            ? 'Edit Product Requirement'
            : 'Add Required Product to Service'
        }
        footer={
          <View style={styles.actions}>
            <SMSButton
              title="Cancel"
              variant="outline"
              onPress={() => setIsModalOpen(false)}
              style={styles.flex1}
            />
            <SMSButton
              testID="product-bom-save-btn"
              title={editingId ? 'Save Changes' : 'Add Product'}
              variant="primary"
              loading={
                mutations.addRequiredProduct.isPending ||
                mutations.updateRequiredProduct.isPending
              }
              onPress={() => void handleSave()}
              style={styles.flex1}
            />
          </View>
        }
      >
        <View style={styles.modalForm}>
          {!editingId ? (
            <SMSDropdown
              testID="product-bom-select"
              label="Select Product from Catalog"
              required
              searchable
              options={SAMPLE_PRODUCT_OPTIONS}
              value={productId}
              onChange={setProductId}
            />
          ) : null}

          <SMSInput
            testID="product-bom-qty-input"
            label="Quantity Consumed"
            required
            placeholder="0.00"
            keyboardType="decimal-pad"
            maxLength={9}
            value={quantityPerService}
            onChangeText={(val) =>
              setQuantityPerService(sanitizeDecimalInput(val))
            }
            error={
              quantityPerService
                ? validateProductQuantity(quantityPerService) || undefined
                : undefined
            }
          />

          <SMSDropdown
            testID="product-bom-unit-select"
            label="Unit of Measurement"
            required
            options={PRODUCT_UNIT_OPTIONS}
            value={unit}
            onChange={setUnit}
          />

          <View
            style={[
              styles.toggleBox,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <SMSSwitch
              testID="product-bom-mandatory-switch"
              label="Mandatory Consumption"
              description="Mandatory products are automatically deducted upon service checkout"
              value={isMandatory}
              onValueChange={setIsMandatory}
            />
          </View>
        </View>
      </SMSModal>

      <SMSConfirmationDialog
        testID="product-delete-dialog"
        visible={Boolean(deletingId)}
        title="Remove Product Requirement"
        message="Are you sure you want to remove this consumable product requirement from the service?"
        confirmLabel="Remove Product"
        destructive
        loading={mutations.deleteRequiredProduct.isPending}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeletingId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  metricsRow: { flexDirection: 'row', gap: 10 },
  metricCard: { flex: 1 },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  card: { gap: 12 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  flex1: { flex: 1 },
  itemsList: { gap: 10 },
  itemCard: { padding: 12, borderWidth: 1, gap: 8 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgeGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 },
  cardActions: { flexDirection: 'row', gap: 8 },
  modalForm: { gap: 14 },
  toggleBox: { padding: 12, borderWidth: 1 },
  actions: { flexDirection: 'row', gap: 12 },
});
