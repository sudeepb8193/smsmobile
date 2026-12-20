import { useMemo } from 'react';
import { SelectField } from '@/components/forms';
import { SUPPORTED_COUNTRIES } from '../utils/constants';

export interface CountrySelectorProps {
  label?: string;
  required?: boolean;
  value: string;
  onChange: (countryName: string) => void;
  error?: string;
  disabled?: boolean;
  testID?: string;
}

export function CountrySelector({
  label = 'Country',
  required = true,
  value,
  onChange,
  error,
  disabled = false,
  testID = 'onboarding-country-select',
}: CountrySelectorProps) {
  const options = useMemo(
    () =>
      SUPPORTED_COUNTRIES.map((country) => ({
        label: country.name,
        value: country.name,
        description: `${country.defaultCurrency} • ${country.postalLabel}`,
      })),
    [],
  );

  return (
    <SelectField
      testID={testID}
      label={label}
      required={required}
      placeholder="Select country"
      options={options}
      value={value || null}
      onChange={onChange}
      error={error}
      disabled={disabled}
      searchable
      searchPlaceholder="Search supported countries..."
    />
  );
}
