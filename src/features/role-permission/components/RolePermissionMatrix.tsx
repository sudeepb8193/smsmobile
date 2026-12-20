import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Building2,
  Check,
  Edit3,
  RefreshCw,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import { SMSEmptyState } from '@/components/feedback';
import type {
  BranchScope,
  ModulePermissionGroup,
  RoleAssignmentMap,
  RoleBranchOption,
} from '../types';
import { StaffPermissionGroups } from './StaffPermissionGroups';

const BRANCH_SCOPE_OPTIONS: readonly { value: BranchScope; label: string }[] = [
  { value: 'all_branches', label: 'All Branches' },
  { value: 'own_branch', label: 'Own Branch' },
  { value: 'restricted_branches', label: 'Restricted' },
];

export interface RolePermissionMatrixProps {
  modules: ModulePermissionGroup[];
  branches: RoleBranchOption[];
  assignments: RoleAssignmentMap;
  isActionGranted: (permKey: string) => boolean;
  onTogglePermission: (moduleCode: string, permKey: string, permAction: string) => void;
  onSelectAllModule: (moduleCode: string) => void;
  onDeselectAllModule: (moduleCode: string) => void;
  onSetModuleKeysGranted?: (moduleCode: string, keys: readonly string[], granted: boolean) => void;
  onChangeBranchScope: (
    moduleCode: string,
    branchScope: BranchScope,
    branchIds?: string[],
  ) => void;
  onToggleRestrictedBranch: (moduleCode: string, branchId: string) => void;
  onEditModule?: (moduleGroup: ModulePermissionGroup) => void;
  onDeleteModule?: (moduleGroup: ModulePermissionGroup) => void;
  concurrencyError?: string | null;
  onReloadConcurrency?: () => void;
}

export function RolePermissionMatrix({
  modules,
  branches,
  assignments,
  isActionGranted,
  onTogglePermission,
  onSelectAllModule,
  onDeselectAllModule,
  onSetModuleKeysGranted,
  onChangeBranchScope,
  onToggleRestrictedBranch,
  onEditModule,
  onDeleteModule,
  concurrencyError,
  onReloadConcurrency,
}: RolePermissionMatrixProps) {
  const theme = useSmsTheme();

  return (
    <View style={styles.container}>
      {concurrencyError ? (
        <View
          testID="matrix-concurrency-banner"
          style={[
            styles.conflictBanner,
            {
              backgroundColor: theme.colors.dangerSoft,
              borderColor: theme.colors.danger,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <View style={styles.conflictTextRow}>
            <AlertTriangle size={18} color={theme.colors.danger} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.danger,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              {concurrencyError}
            </Text>
          </View>
          {onReloadConcurrency ? (
            <SMSButton
              title="Reload Latest Matrix"
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw size={14} color={theme.colors.primary} />}
              onPress={onReloadConcurrency}
            />
          ) : null}
        </View>
      ) : null}

      {modules.length === 0 ? (
        <SMSEmptyState
          title="No Matching Modules"
          description="Try clearing the module filter or search query."
        />
      ) : (
        modules.map((mod) => {
          const sampleKey = mod.permissions[0]?.key;
          const moduleScope: BranchScope =
            (sampleKey ? assignments[sampleKey]?.branchScope : undefined) ?? 'all_branches';
          const restrictedIds =
            (sampleKey ? assignments[sampleKey]?.branchIds : undefined) ?? [];

          const grantedInMod = mod.permissions.filter((p) => isActionGranted(p.key)).length;
          const hasInvalidRestricted =
            grantedInMod > 0 &&
            moduleScope === 'restricted_branches' &&
            restrictedIds.length === 0;

          return (
            <SMSCard
              key={mod.moduleCode}
              testID={`module-card-${mod.moduleCode}`}
              style={styles.moduleCard}
            >
              <View style={styles.moduleHeader}>
                <View style={styles.moduleTitleBlock}>
                  <View style={styles.moduleTitleRow}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.md,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {mod.moduleLabel}
                    </Text>
                    <SMSBadge
                      label={`${grantedInMod}/${mod.permissions.length}`}
                      variant={grantedInMod > 0 ? 'primary' : 'neutral'}
                      size="sm"
                    />
                  </View>
                  {mod.description ? (
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: theme.typography.fontSizes.xs,
                        marginTop: 2,
                      }}
                    >
                      {mod.description}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.moduleHeaderActions}>
                  {onEditModule ? (
                    <Pressable
                      testID={`edit-module-btn-${mod.moduleCode}`}
                      accessibilityRole="button"
                      accessibilityLabel={`Edit ${mod.moduleLabel}`}
                      onPress={() => onEditModule(mod)}
                      style={[styles.iconPill, { borderColor: theme.colors.border }]}
                    >
                      <Edit3 size={14} color={theme.colors.primary} />
                    </Pressable>
                  ) : null}
                  {onDeleteModule ? (
                    <Pressable
                      testID={`delete-module-btn-${mod.moduleCode}`}
                      accessibilityRole="button"
                      accessibilityLabel={`Delete ${mod.moduleLabel}`}
                      onPress={() => onDeleteModule(mod)}
                      style={[styles.iconPill, { borderColor: theme.colors.dangerSoft }]}
                    >
                      <Trash2 size={14} color={theme.colors.danger} />
                    </Pressable>
                  ) : null}
                </View>
              </View>

              {/* Branch Scope Selector + Per-Module Bulk Controls */}
              <View
                style={[styles.scopeSection, { borderColor: theme.colors.borderSubtle }]}
              >
                <View style={styles.scopeLabelRow}>
                  <Building2 size={13} color={theme.colors.primary} />
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.semibold,
                    }}
                  >
                    Branch Access Scope
                  </Text>
                </View>
                <View style={styles.scopeChips}>
                  {BRANCH_SCOPE_OPTIONS.map((opt) => {
                    const active = moduleScope === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        testID={`scope-${mod.moduleCode}-${opt.value}`}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                        onPress={() => onChangeBranchScope(mod.moduleCode, opt.value)}
                        style={[
                          styles.scopeChip,
                          {
                            borderColor: active ? theme.colors.primary : theme.colors.border,
                            backgroundColor: active
                              ? theme.colors.primarySoft
                              : theme.colors.surface,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: active
                              ? theme.colors.primary
                              : theme.colors.textSecondary,
                            fontSize: theme.typography.fontSizes.xs,
                            fontWeight: active
                              ? theme.typography.fontWeights.bold
                              : theme.typography.fontWeights.medium,
                          }}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {moduleScope === 'restricted_branches' ? (
                  <View style={styles.restrictedWrap}>
                    <Text
                      style={{
                        color: hasInvalidRestricted
                          ? theme.colors.danger
                          : theme.colors.textMuted,
                        fontSize: theme.typography.fontSizes.xs,
                        marginBottom: 6,
                      }}
                    >
                      {hasInvalidRestricted
                        ? 'Select at least 1 branch for restricted access:'
                        : `Allowed Branches (${restrictedIds.length} selected):`}
                    </Text>
                    {branches.length === 0 ? (
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: theme.typography.fontSizes.xs,
                        }}
                      >
                        No branches available for this organization.
                      </Text>
                    ) : (
                      <View style={styles.branchChipWrap}>
                        {branches.map((br) => {
                          const selected = restrictedIds.includes(br.id);
                          return (
                            <Pressable
                              key={br.id}
                              testID={`restricted-branch-${mod.moduleCode}-${br.id}`}
                              onPress={() =>
                                onToggleRestrictedBranch(mod.moduleCode, br.id)
                              }
                              style={[
                                styles.branchChip,
                                {
                                  borderColor: selected
                                    ? theme.colors.primary
                                    : theme.colors.border,
                                  backgroundColor: selected
                                    ? theme.colors.primary
                                    : theme.colors.surface,
                                },
                              ]}
                            >
                              {selected ? (
                                <Check size={12} color={theme.colors.onPrimary} />
                              ) : null}
                              <Text
                                style={{
                                  color: selected
                                    ? theme.colors.onPrimary
                                    : theme.colors.textPrimary,
                                  fontSize: theme.typography.fontSizes.xs,
                                  fontWeight: theme.typography.fontWeights.medium,
                                }}
                              >
                                {br.name}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    )}
                  </View>
                ) : null}

                <View style={styles.bulkBar}>
                  <SMSButton
                    testID={`module-select-all-${mod.moduleCode}`}
                    title="Select All"
                    variant="outline"
                    size="sm"
                    onPress={() => onSelectAllModule(mod.moduleCode)}
                  />
                  <SMSButton
                    testID={`module-clear-${mod.moduleCode}`}
                    title="Clear"
                    variant="ghost"
                    size="sm"
                    onPress={() => onDeselectAllModule(mod.moduleCode)}
                  />
                </View>
              </View>

              {/* Module Permissions: Special 7-Group Accordion for Module 05 (`staff`) */}
              {mod.moduleCode === 'staff' ? (
                <StaffPermissionGroups
                  permissions={mod.permissions}
                  isActionGranted={isActionGranted}
                  onTogglePermission={onTogglePermission}
                  onSetKeysGranted={onSetModuleKeysGranted}
                />
              ) : (
                <View style={styles.permGrid}>
                  {mod.permissions.map((perm) => {
                    const granted = isActionGranted(perm.key);
                    return (
                      <Pressable
                        key={perm.key}
                        testID={`perm-toggle-${perm.key}`}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: granted }}
                        onPress={() =>
                          onTogglePermission(mod.moduleCode, perm.key, perm.action)
                        }
                        style={[
                          styles.permChip,
                          {
                            borderColor: granted
                              ? theme.colors.primary
                              : theme.colors.border,
                            backgroundColor: granted
                              ? theme.colors.primarySoft
                              : theme.colors.surface,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.permCheck,
                            {
                              borderColor: granted
                                ? theme.colors.primary
                                : theme.colors.border,
                              backgroundColor: granted
                                ? theme.colors.primary
                                : theme.colors.input,
                            },
                          ]}
                        >
                          {granted ? (
                            <Check size={11} color={theme.colors.onPrimary} />
                          ) : null}
                        </View>
                        <View style={styles.permText}>
                          <Text
                            numberOfLines={1}
                            style={{
                              color: granted
                                ? theme.colors.primary
                                : theme.colors.textPrimary,
                              fontSize: theme.typography.fontSizes.xs,
                              fontWeight: theme.typography.fontWeights.semibold,
                            }}
                          >
                            {perm.label || perm.action}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </SMSCard>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  conflictBanner: {
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  conflictTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moduleCard: {
    gap: 10,
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  moduleTitleBlock: {
    flex: 1,
  },
  moduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  moduleHeaderActions: {
    flexDirection: 'row',
    gap: 6,
  },
  iconPill: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scopeSection: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: 10,
    gap: 8,
  },
  scopeLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scopeChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  scopeChip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  restrictedWrap: {
    marginTop: 4,
  },
  branchChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  branchChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  bulkBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  permGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  permChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: '47%',
    flexGrow: 1,
  },
  permCheck: {
    width: 17,
    height: 17,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permText: {
    flex: 1,
  },
});
