import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { RotateCcw, Save } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSSearchInput } from '@/components/forms';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import { useRolePermissions } from '../hooks/useRolePermission';
import { RolePermissionMatrix } from '../components/RolePermissionMatrix';

export interface RolePermissionsScreenProps {
  roleId: string;
}

export function RolePermissionsScreen({ roleId }: RolePermissionsScreenProps) {
  const router = useRouter();
  const theme = useSmsTheme();

  const {
    role,
    modules,
    branches,
    assignments,
    isLoading,
    error,
    concurrencyError,
    isDirty,
    selectedCount,
    totalAvailableCount,
    isActionGranted,
    togglePermission,
    selectAllInModule,
    deselectAllInModule,
    setModuleKeysGranted,
    setModuleBranchScope,
    toggleModuleRestrictedBranch,
    discardChanges,
    savePermissions,
    isSaving,
    reload,
  } = useRolePermissions(roleId, true);

  const [search, setSearch] = useState('');

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return modules;
    return modules.filter(
      (mod) =>
        mod.moduleLabel.toLowerCase().includes(q) ||
        mod.moduleCode.toLowerCase().includes(q) ||
        mod.permissions.some(
          (p) =>
            p.label.toLowerCase().includes(q) || p.key.toLowerCase().includes(q),
        ),
    );
  }, [modules, search]);

  return (
    <SMSScreen
      scrollable
      keyboardAware
      header={
        <AppHeader
          testID="single-role-matrix-header"
          title={role?.name ?? 'Role Permissions'}
          subtitle="Granular Matrix & Branch Scope"
          onBackPress={() => router.back()}
        />
      }
      footer={
        isDirty ? (
          <View
            style={[
              styles.stickyFooter,
              {
                backgroundColor: theme.colors.card,
                borderTopColor: theme.colors.border,
              },
            ]}
          >
            <View style={styles.footerText}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {selectedCount} / {totalAvailableCount} permissions selected
              </Text>
            </View>
            <View style={styles.footerButtons}>
              <SMSButton
                title="Discard"
                variant="outline"
                size="sm"
                leftIcon={<RotateCcw size={14} color={theme.colors.primary} />}
                disabled={isSaving}
                onPress={discardChanges}
              />
              <SMSButton
                testID="single-role-save-btn"
                title="Save Changes"
                variant="primary"
                size="sm"
                loading={isSaving}
                leftIcon={<Save size={14} color={theme.colors.onPrimary} />}
                onPress={() => {
                  void savePermissions().catch(() => undefined);
                }}
              />
            </View>
          </View>
        ) : undefined
      }
    >
      {isLoading ? (
        <SMSLoading label="Loading role permission matrix..." />
      ) : error ? (
        <SMSErrorState
          title="Unable to Load Permissions"
          message={error}
          onRetry={() => reload()}
        />
      ) : (
        <>
          {role ? (
            <SMSCard style={styles.summaryCard}>
              <View style={styles.badgeRow}>
                <SMSBadge
                  label={
                    role.roleType === 'system' || role.isSystem
                      ? 'System Role'
                      : 'Custom Role'
                  }
                  variant={role.roleType === 'system' || role.isSystem ? 'gold' : 'primary'}
                  size="sm"
                />
                <SMSBadge
                  label={`${selectedCount} / ${totalAvailableCount} granted`}
                  variant="primary"
                  size="sm"
                />
              </View>
              {role.description ? (
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                    marginTop: 6,
                  }}
                >
                  {role.description}
                </Text>
              ) : null}
              <SMSSearchInput
                placeholder="Search modules or permission keys..."
                value={search}
                onChangeText={setSearch}
                containerStyle={styles.searchBox}
              />
            </SMSCard>
          ) : null}

          <RolePermissionMatrix
            modules={filteredModules}
            branches={branches}
            assignments={assignments}
            isActionGranted={isActionGranted}
            onTogglePermission={togglePermission}
            onSelectAllModule={selectAllInModule}
            onDeselectAllModule={deselectAllInModule}
            onSetModuleKeysGranted={setModuleKeysGranted}
            onChangeBranchScope={setModuleBranchScope}
            onToggleRestrictedBranch={toggleModuleRestrictedBranch}
            concurrencyError={concurrencyError}
            onReloadConcurrency={() => reload()}
          />
        </>
      )}
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  searchBox: {
    marginTop: 10,
  },
  stickyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  footerText: {
    flex: 1,
  },
  footerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
});
