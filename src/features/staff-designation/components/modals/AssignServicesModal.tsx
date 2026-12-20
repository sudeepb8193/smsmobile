import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Clock, Sparkles, Tag } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSBadge, SMSButton, SMSCheckbox, SMSInput, SMSModal } from '@/components/ui';
import type {
  AvailableCatalogServiceItem,
  BulkAssignServicesPayload,
} from '../../types';

export interface AssignServicesModalProps {
  visible: boolean;
  onClose: () => void;
  onAssignBulk: (payload: BulkAssignServicesPayload) => Promise<void> | void;
  catalogServices: AvailableCatalogServiceItem[];
  hasMoreCatalog?: boolean;
  isFetchingMoreCatalog?: boolean;
  onLoadMoreCatalog?: () => void;
  loading?: boolean;
}

export function AssignServicesModal(props: AssignServicesModalProps) {
  if (!props.visible) return null;
  return <AssignServicesModalBody {...props} />;
}

function AssignServicesModalBody({
  visible,
  onClose,
  onAssignBulk,
  catalogServices = [],
  hasMoreCatalog = false,
  isFetchingMoreCatalog = false,
  onLoadMoreCatalog,
  loading = false,
}: AssignServicesModalProps) {
  const theme = useSmsTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [defaultDurationOverride, setDefaultDurationOverride] = useState('');
  const [error, setError] = useState('');

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    catalogServices.forEach((s) => {
      if (s.categoryId && s.categoryName) {
        map.set(s.categoryId, s.categoryName);
      }
    });
    return [
      { value: 'ALL', label: 'All Categories' },
      ...Array.from(map.entries()).map(([value, label]) => ({ value, label })),
    ];
  }, [catalogServices]);

  const availableServices = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return catalogServices.filter((s) => {
      if (s.isAssigned && s.isActive) return false;
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.categoryName ?? '').toLowerCase().includes(q);
      const matchCat =
        selectedCategory === 'ALL' || s.categoryId === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [catalogServices, searchTerm, selectedCategory]);

  const toggleSelect = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSelectAllShown = () => {
    const ids = availableServices.map((s) => s.id);
    setSelectedServiceIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const handleClearSelection = () => {
    setSelectedServiceIds([]);
  };

  const handleSubmit = async () => {
    setError('');
    if (selectedServiceIds.length === 0) return;

    const overrideMins =
      defaultDurationOverride.trim() !== ''
        ? parseInt(defaultDurationOverride.trim(), 10)
        : undefined;

    if (
      overrideMins !== undefined &&
      (Number.isNaN(overrideMins) || overrideMins < 1 || overrideMins > 720)
    ) {
      setError('Default duration override must be between 1 and 720 minutes.');
      return;
    }

    await onAssignBulk({
      serviceIds: selectedServiceIds,
      defaultDurationOverrideMinutes: overrideMins,
    });
  };

  return (
    <SMSModal
      testID="assign-services-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title="Assign Services to Employee"
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={loading}
            style={styles.btn}
          />
          <SMSButton
            testID="assign-services-submit-btn"
            title={`Assign ${selectedServiceIds.length} Service(s)`}
            variant="primary"
            disabled={selectedServiceIds.length === 0}
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        {error ? (
          <View
            style={[
              styles.errorBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.danger, fontSize: theme.typography.fontSizes.xs }}>
              {error}
            </Text>
          </View>
        ) : null}

        <SMSSearchInput
          testID="assign-services-search-input"
          placeholder="Search catalog services..."
          value={searchTerm}
          onChangeText={setSearchTerm}
        />

        {categoryOptions.length > 1 ? (
          <SMSDropdown
            testID="assign-services-category-select"
            options={categoryOptions}
            value={selectedCategory}
            onChange={setSelectedCategory}
          />
        ) : null}

        <View style={styles.selectActionsRow}>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.medium,
            }}
          >
            {selectedServiceIds.length} service(s) selected
          </Text>
          <View style={styles.selectLinks}>
            <Pressable testID="assign-services-select-all" onPress={handleSelectAllShown}>
              <Text
                style={{
                  color: theme.colors.primary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Select All Shown
              </Text>
            </Pressable>
            <Text style={{ color: theme.colors.textMuted }}>|</Text>
            <Pressable testID="assign-services-clear" onPress={handleClearSelection}>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                Clear
              </Text>
            </Pressable>
          </View>
        </View>

        <ScrollView
          style={[
            styles.listBox,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
          nestedScrollEnabled
        >
          {availableServices.length > 0 ? (
            <View style={styles.listInner}>
              {availableServices.map((srv) => {
                const isChecked = selectedServiceIds.includes(srv.id);
                return (
                  <Pressable
                    key={srv.id}
                    testID={`catalog-service-item-${srv.id}`}
                    onPress={() => toggleSelect(srv.id)}
                    style={[
                      styles.serviceRow,
                      {
                        backgroundColor: isChecked
                          ? theme.colors.primarySoft
                          : theme.colors.card,
                        borderColor: isChecked
                          ? theme.colors.primary
                          : theme.colors.borderSubtle,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <SMSCheckbox
                      checked={isChecked}
                      onChange={() => toggleSelect(srv.id)}
                    />
                    <View style={styles.serviceMeta}>
                      <View style={styles.serviceTitleRow}>
                        <Text
                          numberOfLines={1}
                          style={{
                            color: theme.colors.textPrimary,
                            fontSize: theme.typography.fontSizes.xs,
                            fontWeight: theme.typography.fontWeights.bold,
                            flexShrink: 1,
                          }}
                        >
                          {srv.name}
                        </Text>
                        {srv.isSuggested ? (
                          <SMSBadge
                            label="Suggested"
                            variant="gold"
                            size="sm"
                          />
                        ) : null}
                      </View>
                      {srv.isSuggested && srv.suggestionReason ? (
                        <View style={styles.reasonRow}>
                          <Sparkles size={10} color={theme.colors.goldText} />
                          <Text
                            numberOfLines={1}
                            style={{
                              color: theme.colors.goldText,
                              fontSize: 10,
                            }}
                          >
                            {srv.suggestionReason}
                          </Text>
                        </View>
                      ) : null}
                      <View style={styles.subRow}>
                        {srv.categoryName ? (
                          <View style={styles.subItem}>
                            <Tag size={11} color={theme.colors.textMuted} />
                            <Text
                              style={{
                                color: theme.colors.textMuted,
                                fontSize: 11,
                              }}
                            >
                              {srv.categoryName}
                            </Text>
                          </View>
                        ) : null}
                        <View style={styles.subItem}>
                          <Clock size={11} color={theme.colors.textMuted} />
                          <Text
                            style={{
                              color: theme.colors.textMuted,
                              fontSize: 11,
                            }}
                          >
                            {srv.baseDurationMinutes} mins
                          </Text>
                        </View>
                      </View>
                    </View>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      ₹{srv.basePriceAmount}
                    </Text>
                  </Pressable>
                );
              })}

              {hasMoreCatalog && onLoadMoreCatalog ? (
                <SMSButton
                  title={isFetchingMoreCatalog ? 'Loading more...' : 'Load More Services'}
                  variant="ghost"
                  size="sm"
                  loading={isFetchingMoreCatalog}
                  onPress={onLoadMoreCatalog}
                />
              ) : null}
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  textAlign: 'center',
                }}
              >
                No unassigned services matching the filter criteria.
              </Text>
            </View>
          )}
        </ScrollView>

        <SMSInput
          testID="assign-services-duration-input"
          label="Optional Default Duration Override (Minutes)"
          keyboardType="number-pad"
          placeholder="Leave blank to use catalog duration"
          value={defaultDurationOverride}
          helperText="If this staff member consistently needs more or less time across these services."
          onChangeText={(txt) => setDefaultDurationOverride(txt.replace(/[^0-9]/g, ''))}
        />
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  errorBox: { padding: 10, borderWidth: 1 },
  selectActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectLinks: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  listBox: { maxHeight: 220, borderWidth: 1, padding: 8 },
  listInner: { gap: 8 },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderWidth: 1,
  },
  serviceMeta: { flex: 1, gap: 2 },
  serviceTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  subItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  emptyBox: { paddingVertical: 24, paddingHorizontal: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
