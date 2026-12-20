import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from 'react-hook-form';
import { SMSInput, type SMSInputProps } from '@/components/ui/SMSInput';

export interface FormFieldProps<TFieldValues extends FieldValues>
  extends Omit<SMSInputProps, 'value' | 'onChangeText' | 'onBlur' | 'error'> {
  control: Control<TFieldValues>;
  name: Path<TFieldValues>;
}

export function FormField<TFieldValues extends FieldValues>({
  control,
  name,
  ...inputProps
}: FormFieldProps<TFieldValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <SMSInput
          {...inputProps}
          value={typeof value === 'string' ? value : value !== undefined && value !== null ? String(value) : ''}
          onChangeText={onChange}
          onBlur={onBlur}
          error={error?.message}
        />
      )}
    />
  );
}
