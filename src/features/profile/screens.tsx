import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Palette } from 'lucide-react-native';
import { useAuth, useTheme } from '@/hooks';
import { SMSAvatar, SMSButton, SMSSwitch } from '@/components/ui';
import { FeaturePlaceholderScreen } from '@/features/auth';

export function CustomerProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, themeMode, toggleThemeMode, openThemeModal } = useTheme();

  return (
    <FeaturePlaceholderScreen
      title="My Profile"
      subtitle={user?.email ?? 'Customer Account'}
      moduleTag="Customer Profile"
      description="Customer profile settings, theme preference, and secure token eviction."
    >
      <View style={styles.section}>
        <SMSAvatar name={user?.displayName ?? 'Customer'} size="lg" goldRing />
        <SMSSwitch
          label="Dark Mode (Obsidian)"
          description="Switch between light salon and obsidian dark themes"
          value={themeMode === 'dark'}
          onValueChange={toggleThemeMode}
        />
        <SMSButton
          testID="customer-customize-theme-btn"
          title="Customize App Theme"
          variant="secondary"
          leftIcon={<Palette size={16} color={theme.colors.primary} />}
          onPress={openThemeModal}
          fullWidth
        />
        <SMSButton
          title="Sign Out"
          variant="danger"
          onPress={() => void logout().then(() => router.replace('/(auth)/login'))}
          fullWidth
        />
      </View>
    </FeaturePlaceholderScreen>
  );
}

const styles = StyleSheet.create({ section: { gap: 14 } });
