import { FormField, type FormFieldProps } from '@/components/forms';
import type { FieldValues } from 'react-hook-form';

export function OnboardingFormField<TFieldValues extends FieldValues>(
  props: FormFieldProps<TFieldValues>,
) {
  return <FormField {...props} />;
}
