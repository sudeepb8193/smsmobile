import { StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import type { ProficiencyLevel } from '../../types';

const PROFICIENCY_CONFIG: Record<
  ProficiencyLevel,
  { count: number; label: string; colorKey: 'info' | 'success' | 'warning' | 'primary' }
> = {
  beginner: { count: 1, label: 'Beginner', colorKey: 'info' },
  intermediate: { count: 2, label: 'Intermediate', colorKey: 'success' },
  expert: { count: 3, label: 'Expert', colorKey: 'warning' },
  master: { count: 4, label: 'Master', colorKey: 'primary' },
};

export interface ProficiencyDotsProps {
  level?: ProficiencyLevel | string | null;
  showLabel?: boolean;
  testID?: string;
}

export function ProficiencyDots({
  level,
  showLabel = true,
  testID,
}: ProficiencyDotsProps) {
  const theme = useSmsTheme();
  const normalized = ((level ?? 'beginner').toLowerCase() as ProficiencyLevel);
  const config = PROFICIENCY_CONFIG[normalized] ?? PROFICIENCY_CONFIG.beginner;
  const activeColor = theme.colors[config.colorKey];

  return (
    <View testID={testID} style={styles.row}>
      <View
        style={styles.dots}
        accessibilityLabel={`${config.label} proficiency (${config.count} of 4)`}
      >
        {[1, 2, 3, 4].map((dot) => (
          <View
            key={dot}
            style={[
              styles.dot,
              {
                backgroundColor:
                  dot <= config.count ? activeColor : theme.colors.border,
                opacity: dot <= config.count ? 1 : 0.45,
              },
            ]}
          />
        ))}
      </View>
      {showLabel ? (
        <Text
          style={{
            color: theme.colors.textSecondary,
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.semibold,
          }}
        >
          {config.label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
