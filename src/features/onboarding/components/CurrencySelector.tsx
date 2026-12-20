import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SelectField } from '@/components/forms';
import { useSmsTheme } from '@/theme';
import type { CurrencySymbolPositionValue } from '../types';
import { getCurrencySymbol, getSupportedCurrencies } from '../utils/constants';

export interface CurrencySelectorProps {
  value: string;
  symbolPosition: CurrencySymbolPositionValue;
  decimalPlaces: 0 | 2;
  onChange: (currencyCode: string, defaultDecimals: 0 | 2) => void;
  error?: string;
  disabled?: boolean;
  testID?: string;
}

export function CurrencySelector({
  value,
  symbolPosition,
  decimalPlaces,
  onChange,
  error,
  disabled = false,
  testID = 'onboarding-currency-select',
}: CurrencySelectorProps) {
  const theme = useSmsTheme();
  const currencies = useMemo(() => getSupportedCurrencies(), []);

  const options = useMemo(
    () =>
      currencies.map((c) => ({
        label: c.label,
        value: c.code,
        description: `ISO ${c.code} • ${c.defaultDecimals} decimals`,
      })),
    [currencies],
  );

  const symbol = getCurrencySymbol(value || 'INR');
  const formattedNumber = decimalPlaces === 0 ? '1,200' : '1,200.00';
  const samplePrice =
    symbolPosition === 'prefix' ? `${symbol}${formattedNumber}` : `${formattedNumber} ${symbol}`;

  return (
    <View style={styles.wrapper}>
      <SelectField
        testID={testID}
        label="Operating Currency (ISO 4217)"
        required
        placeholder="Select currency"
        options={options}
        value={value || null}
        onChange={(code) => {
          const found = currencies.find((item) => item.code === code);
          onChange(code, found?.defaultDecimals ?? 2);
        }}
        error={error}
        disabled={disabled}
        searchable
        searchPlaceholder="Search currency (INR, USD, EUR)..."
      />

      <View
        style={[
          styles.previewBox,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.borderSubtle,
            borderRadius: theme.radius.md,
          },
        ]}
      >
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
          }}
        >
          Sample invoice & service price format:
        </Text>
        <Text
          style={{
            color: theme.colors.primary,
            fontSize: theme.typography.fontSizes.base,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          {samplePrice}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
});
