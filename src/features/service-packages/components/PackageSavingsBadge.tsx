import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Sparkles } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import type { PackageMetrics } from '../types';
import { formatCurrency } from '../utils/packageValidation';

export interface PackageSavingsBadgeProps {
  metrics?: PackageMetrics | null;
  testID?: string;
}

export function PackageSavingsBadge({
  metrics,
  testID,
}: PackageSavingsBadgeProps) {
  const theme = useSmsTheme();
  if (!metrics) return null;

  const {
    savingsAmount = 0,
    savingsPercentage = 0,
    isCatalogLowerThanPackagePrice = false,
  } = metrics;

  if (isCatalogLowerThanPackagePrice) {
    return (
      <View
        testID={testID}
        style={[
          styles.pill,
          {
            backgroundColor: theme.colors.warningSoft,
            borderColor: theme.colors.warning,
          },
        ]}
      >
        <AlertTriangle size={12} color={theme.colors.warning} />
        <Text
          style={{
            color: theme.colors.warning,
            fontSize: 11,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          Above Catalog ({formatCurrency(Math.abs(savingsAmount))} premium)
        </Text>
      </View>
    );
  }

  if (savingsAmount <= 0) {
    return null;
  }

  return (
    <View
      testID={testID}
      style={[
        styles.pill,
        {
          backgroundColor: theme.colors.successSoft,
          borderColor: theme.colors.success,
        },
      ]}
    >
      <Sparkles size={12} color={theme.colors.success} />
      <Text
        style={{
          color: theme.colors.success,
          fontSize: 11,
          fontWeight: theme.typography.fontWeights.bold,
        }}
      >
        Save {formatCurrency(savingsAmount)} ({savingsPercentage}%)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
});
