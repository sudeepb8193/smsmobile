import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Package } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { SMSButton } from '@/components/ui';
import { FeaturePlaceholderScreen } from '@/features/auth';

export function CustomerRewardsScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { can } = usePermission();
  const canViewMyPackages = can('service_packages.customer_view');

  return (
    <FeaturePlaceholderScreen
      title="Rewards & Memberships"
      moduleTag="Modules 32–35 • Loyalty"
      description="View your active salon service packages, remaining session balances, and loyalty rewards."
    >
      {canViewMyPackages ? (
        <View style={{ marginTop: 12 }}>
          <SMSButton
            testID="customer-open-packages-button"
            title="My Service Packages"
            variant="primary"
            leftIcon={<Package size={16} color={theme.colors.onPrimary} />}
            onPress={() => router.push('/(customer)/packages' as never)}
            fullWidth
          />
        </View>
      ) : null}
    </FeaturePlaceholderScreen>
  );
}
