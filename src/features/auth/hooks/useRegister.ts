import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useToast } from '@/hooks';
import { apiClient } from '@/lib/api/client';
import { normalizeApiError } from '@/lib/api/errors';
import { isCustomerUser, isStaffPortalUser } from '@/lib/permissions';
import { secureStore } from '@/lib/storage/secureStore';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '../api/auth.api';
import { usePublicOrganizationsQuery } from '../api/auth.queries';
import { resolveAuthenticatedHomeHref } from '../components/AuthGuard';
import { registerSchema, type RegisterFormValues } from '../schemas/register.schema';

export function useRegister() {
  const router = useRouter();
  const { showToast } = useToast();
  const applySession = useAuthStore((s) => s.applySession);

  const [serverError, setServerError] = useState<string | null>(null);
  const orgsQuery = usePublicOrganizationsQuery(true);
  const organizations = useMemo(
    () => orgsQuery.data?.organizations ?? [],
    [orgsQuery.data?.organizations],
  );

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      organizationId: '',
      fullName: '',
      email: '',
      phoneCountryCode: '+1',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
      agreeToTerms: false,
      marketingOptIn: false,
    },
  });

  // Auto-select organization when exactly one active salon organization exists.
  useEffect(() => {
    if (organizations.length === 1 && organizations[0] && !form.getValues('organizationId')) {
      form.setValue('organizationId', organizations[0].id, { shouldValidate: true });
    }
  }, [organizations, form]);

  const registerMutation = useMutation({
    mutationFn: async (values: RegisterFormValues) => {
      if (organizations.length > 1 && !values.organizationId) {
        form.setError('organizationId', {
          type: 'manual',
          message: 'Please select your salon organization',
        });
        throw new Error('Please select your salon organization');
      }

      // Strictly strip client-only fields (confirmPassword, agreeToTerms) because backend ValidationPipe forbids extra fields.
      // Never send a role field; backend strictly assigns CUSTOMER on the server.
      const session = await authApi.register({
        organizationId: values.organizationId || undefined,
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phoneCountryCode: values.phoneCountryCode?.trim() || '+1',
        phoneNumber: values.phoneNumber?.trim() || undefined,
        password: values.password,
        marketingOptIn: Boolean(values.marketingOptIn),
      });

      await applySession(session, secureStore, apiClient);
      return session;
    },
    onSuccess: (session) => {
      showToast({
        variant: 'success',
        title: 'Account Created',
        message: session.requiresProfileLinkVerification
          ? 'Welcome! A profile link verification prompt is available in your account.'
          : 'Welcome to SalonFlow Pro!',
      });

      const destination = resolveAuthenticatedHomeHref({
        isStaffUser: isStaffPortalUser(session.user),
        isCustomerUser: isCustomerUser(session.user),
        requiresOnboarding: false,
      });
      router.replace(destination);
    },
    onError: (err) => {
      const normalized = normalizeApiError(err);
      setServerError(normalized.message);
    },
  });

  const submit = form.handleSubmit((values) => {
    setServerError(null);
    registerMutation.mutate(values);
  });

  return {
    control: form.control,
    watch: form.watch,
    setValue: form.setValue,
    errors: form.formState.errors,
    organizations,
    organizationsLoading: orgsQuery.isLoading,
    organizationsError: orgsQuery.isError ? normalizeApiError(orgsQuery.error).message : null,
    refetchOrganizations: orgsQuery.refetch,
    serverError,
    clearServerError: () => setServerError(null),
    isSubmitting: registerMutation.isPending,
    submit,
  };
}
