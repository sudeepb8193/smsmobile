import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Palette } from 'lucide-react-native';
import { ACCENT_PALETTES } from '@/theme';
import { useAuth, useBranch, usePermission, useTheme } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SelectField } from '@/components/forms';
import { SMSAvatar, SMSBadge, SMSButton, SMSSwitch } from '@/components/ui';
import { FeaturePlaceholderScreen } from '@/features/auth';

export function StaffSettingsScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { canAccessRoute } = usePermission();
  const canEditOrganizationSetup = canAccessRoute({
    allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER, OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
  });
  const {
    isSuperAdmin,
    organisations,
    selectedOrganization,
    setSelectedOrganization,
    branches,
    selectedBranch,
    setSelectedBranch,
  } = useBranch();
  const {
    theme,
    themeMode,
    accentColor,
    fontFamily,
    borderRadius,
    density,
    toggleThemeMode,
    openThemeModal,
  } = useTheme();

  return (
    <FeaturePlaceholderScreen
      title="Settings & Context"
      subtitle={user?.email ?? 'Workspace Configuration'}
      moduleTag="Module 02 • Branches"
      onBackPress={() => router.back()}
      description="Manage organization/branch headers (x-organization-id, x-branch-id), theme mode, and secure session termination."
    >
      <View style={styles.stack}>
        <SMSAvatar name={user?.displayName ?? 'Staff'} size="lg" goldRing />

        {isSuperAdmin ? (
          <SelectField
            label="Organization (Super Admin)"
            placeholder="Select organization"
            value={selectedOrganization?.id ?? null}
            options={organisations.map((o) => ({ label: o.name, value: o.id, description: o.slug }))}
            onChange={(orgId) => {
              const found = organisations.find((o) => o.id === orgId) ?? null;
              void setSelectedOrganization(found);
            }}
          />
        ) : null}

        <SelectField
          label="Active Branch"
          placeholder="Select branch"
          value={selectedBranch?.id ?? null}
          options={branches.map((b) => ({ label: b.name, value: b.id, description: b.code }))}
          onChange={(branchId) => {
            const found = branches.find((b) => b.id === branchId) ?? null;
            void setSelectedBranch(found);
          }}
        />

        <SMSSwitch
          label="Dark Mode (Obsidian)"
          description="Switch between light salon and obsidian dark theme"
          value={themeMode === 'dark'}
          onValueChange={toggleThemeMode}
        />

        <SMSButton
          testID="settings-customize-theme-btn"
          title={`Customize Theme (${accentColor === 'custom' ? 'Custom' : ACCENT_PALETTES[accentColor]?.name ?? accentColor})`}
          variant="secondary"
          leftIcon={<Palette size={16} color={theme.colors.primary} />}
          onPress={openThemeModal}
          fullWidth
        />

        <View style={styles.badges}>
          <SMSBadge label={`Org: ${selectedOrganization?.name ?? 'Default'}`} variant="primary" size="sm" />
          <SMSBadge label={`Branch: ${selectedBranch?.name ?? 'Unselected'}`} variant="gold" size="sm" />
          <SMSBadge label={`${fontFamily} • ${borderRadius}px • ${density}`} variant="neutral" size="sm" />
        </View>

        <SMSButton
          title="Sign Out"
          variant="danger"
          onPress={() => void logout().then(() => router.replace('/(auth)/login'))}
          fullWidth
        />

        {canEditOrganizationSetup ? (
          <SMSButton
            title="Edit Organization Setup"
            variant="outline"
            onPress={() => router.push('/(onboarding)/business?mode=edit')}
            fullWidth
          />
        ) : null}
      </View>
    </FeaturePlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
