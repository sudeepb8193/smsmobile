import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronDown, ChevronRight, KeyRound } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDropdown, SMSSearchInput, type SMSDropdownOption } from '@/components/forms';
import { SMSBadge, SMSButton, SMSCard, SMSSwitch } from '@/components/ui';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import { usePermissionCatalog } from '../hooks/useRolePermission';
import { RolePermissionNavTabs } from '../components/RolePermissionNavTabs';

const ACTION_FILTER_OPTIONS: readonly SMSDropdownOption<string>[] = [
  { label: 'All Actions', value: 'all' },
  { label: 'View', value: 'view' },
  { label: 'Create', value: 'create' },
  { label: 'Edit / Update', value: 'edit' },
  { label: 'Delete', value: 'delete' },
  { label: 'Approve', value: 'approve' },
  { label: 'Export', value: 'export' },
  { label: 'Print', value: 'print' },
];

export function PermissionCatalogScreen() {
  const router = useRouter();
  const theme = useSmsTheme();

  const {
    totalCount,
    filteredCount,
    groupedModules,
    availableModules,
    search,
    setSearch,
    moduleFilter,
    setModuleFilter,
    actionFilter,
    setActionFilter,
    includeLegacy,
    setIncludeLegacy,
    expandedModules,
    toggleModule,
    expandAll,
    collapseAll,
    isLoading,
    error,
    refetch,
  } = usePermissionCatalog();

  const moduleOptions: SMSDropdownOption<string>[] = useMemo(() => {
    const base: SMSDropdownOption<string>[] = [{ label: 'All Modules', value: 'all' }];
    for (const mod of availableModules) {
      base.push({ label: mod.label, value: mod.code });
    }
    return base;
  }, [availableModules]);

  return (
    <SMSScreen
      scrollable
      keyboardAware
      header={
        <AppHeader
          testID="permission-catalog-header"
          title="Permission Catalog"
          subtitle="Platform Registry & Action Keys"
          onBackPress={() => router.back()}
        />
      }
    >
      <RolePermissionNavTabs activeTab="permissions" />

      <SMSCard style={styles.filterCard}>
        <View style={styles.statsRow}>
          <SMSBadge label={`Total: ${totalCount}`} variant="neutral" size="sm" />
          <SMSBadge label={`Shown: ${filteredCount}`} variant="primary" size="sm" />
          <SMSBadge
            label={`Modules: ${groupedModules.length}`}
            variant="gold"
            size="sm"
          />
        </View>

        <SMSSearchInput
          testID="catalog-search-input"
          placeholder="Search permission key, label, or module..."
          value={search}
          onChangeText={setSearch}
        />

        <View style={styles.dropdownGrid}>
          <SMSDropdown
            testID="catalog-module-filter"
            label="Module"
            options={moduleOptions}
            value={moduleFilter}
            onChange={setModuleFilter}
            searchable
            containerStyle={styles.dropdownCol}
          />
          <SMSDropdown
            testID="catalog-action-filter"
            label="Action"
            options={ACTION_FILTER_OPTIONS}
            value={actionFilter}
            onChange={setActionFilter}
            containerStyle={styles.dropdownCol}
          />
        </View>

        <View style={styles.toolbarRow}>
          <SMSSwitch
            testID="catalog-include-legacy-switch"
            label="Include legacy keys"
            value={includeLegacy}
            onValueChange={setIncludeLegacy}
            style={styles.legacySwitch}
          />
          <View style={styles.expandActions}>
            <SMSButton title="Expand All" variant="ghost" size="sm" onPress={expandAll} />
            <SMSButton
              title="Collapse All"
              variant="ghost"
              size="sm"
              onPress={collapseAll}
            />
          </View>
        </View>
      </SMSCard>

      {isLoading ? (
        <SMSLoading label="Loading permission registry..." />
      ) : error ? (
        <SMSErrorState
          title="Unable to Load Catalog"
          message={error}
          onRetry={() => refetch()}
        />
      ) : groupedModules.length === 0 ? (
        <SMSEmptyState
          title="No Permissions Found"
          description="Try broadening your search or clearing module/action filters."
        />
      ) : (
        <View style={styles.accordionList}>
          {groupedModules.map((group) => {
            const expanded = expandedModules[group.moduleCode] ?? true;
            return (
              <SMSCard
                key={group.moduleCode}
                testID={`catalog-module-${group.moduleCode}`}
                style={styles.groupCard}
              >
                <Pressable
                  accessibilityRole="button"
                  onPress={() => toggleModule(group.moduleCode)}
                  style={styles.groupHeader}
                >
                  <View style={styles.groupLeft}>
                    {expanded ? (
                      <ChevronDown size={18} color={theme.colors.primary} />
                    ) : (
                      <ChevronRight size={18} color={theme.colors.textMuted} />
                    )}
                    <View style={styles.groupTitles}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.md,
                          fontWeight: theme.typography.fontWeights.bold,
                        }}
                      >
                        {group.moduleLabel}
                      </Text>
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: theme.typography.fontSizes.xs,
                          fontFamily: 'monospace',
                        }}
                      >
                        {group.moduleCode}
                      </Text>
                    </View>
                  </View>
                  <SMSBadge
                    label={`${group.permissions.length} keys`}
                    variant="primary"
                    size="sm"
                  />
                </Pressable>

                {expanded ? (
                  <View style={[styles.groupItems, { borderTopColor: theme.colors.borderSubtle }]}>
                    {group.permissions.map((perm) => (
                      <View
                        key={perm.permissionKey}
                        style={[
                          styles.permItem,
                          {
                            backgroundColor: theme.colors.surface,
                            borderColor: theme.colors.borderSubtle,
                          },
                        ]}
                      >
                        <View style={styles.permTop}>
                          <View style={styles.permTitleRow}>
                            <KeyRound size={13} color={theme.colors.primary} />
                            <Text
                              style={{
                                color: theme.colors.textPrimary,
                                fontSize: theme.typography.fontSizes.sm,
                                fontWeight: theme.typography.fontWeights.semibold,
                                flex: 1,
                              }}
                            >
                              {perm.label}
                            </Text>
                          </View>
                          <View style={styles.permBadges}>
                            {perm.isLegacy ? (
                              <SMSBadge label="Legacy" variant="gold" size="sm" />
                            ) : null}
                            <SMSBadge
                              label={String(perm.action).toUpperCase()}
                              variant="neutral"
                              size="sm"
                            />
                          </View>
                        </View>

                        <Text
                          style={{
                            color: theme.colors.primary,
                            fontSize: theme.typography.fontSizes.xs,
                            fontFamily: 'monospace',
                            marginTop: 4,
                          }}
                        >
                          {perm.permissionKey}
                        </Text>

                        {perm.description ? (
                          <Text
                            style={{
                              color: theme.colors.textMuted,
                              fontSize: theme.typography.fontSizes.xs,
                              marginTop: 4,
                            }}
                          >
                            {perm.description}
                          </Text>
                        ) : null}
                      </View>
                    ))}
                  </View>
                ) : null}
              </SMSCard>
            );
          })}
        </View>
      )}
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  filterCard: {
    marginBottom: 12,
    gap: 10,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dropdownGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  dropdownCol: {
    flex: 1,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  legacySwitch: {
    flexShrink: 1,
  },
  expandActions: {
    flexDirection: 'row',
    gap: 4,
  },
  accordionList: {
    gap: 10,
  },
  groupCard: {
    gap: 8,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  groupLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupTitles: {
    flex: 1,
  },
  groupItems: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 8,
  },
  permItem: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  permTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  permTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  permBadges: {
    flexDirection: 'row',
    gap: 4,
  },
});
