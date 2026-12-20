import { useMemo } from 'react';
import { SelectField } from '@/components/forms';
import { getSupportedTimezones } from '../utils/constants';

export interface TimezoneSelectorProps {
  value: string;
  onChange: (timezone: string) => void;
  error?: string;
  disabled?: boolean;
  testID?: string;
}

export function TimezoneSelector({
  value,
  onChange,
  error,
  disabled = false,
  testID = 'onboarding-timezone-select',
}: TimezoneSelectorProps) {
  const options = useMemo(
    () =>
      getSupportedTimezones().map((tz) => ({
        label: tz.value,
        value: tz.value,
        description: tz.currentTime ? `Local time: ${tz.currentTime}` : undefined,
      })),
    [],
  );

  return (
    <SelectField
      testID={testID}
      label="Salon Timezone (IANA)"
      required
      placeholder="Select timezone"
      options={options}
      value={value || null}
      onChange={onChange}
      error={error}
      disabled={disabled}
      searchable
      searchPlaceholder="Search timezone (Asia/Kolkata, New_York)..."
    />
  );
}
