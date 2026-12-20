import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { STORAGE_KEYS } from '@/config';
import { useToast } from '@/hooks';
import { apiClient } from '@/lib/api/client';
import { normalizeApiError } from '@/lib/api/errors';
import { isCustomerUser, isStaffPortalUser } from '@/lib/permissions';
import { kvStorage } from '@/lib/storage/kv';
import { secureStore } from '@/lib/storage/secureStore';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '../api/auth.api';
import { resolveAuthenticatedHomeHref } from '../components/AuthGuard';
import { loginSchema, type LoginFormValues } from '../schemas/login.schema';

export function useLogin() {
  const router = useRouter();
  const { showToast } = useToast();
  const applySession = useAuthStore((s) => s.applySession);
  const storeAuthError = useAuthStore((s) => s.authError);
  const setStoreAuthError = useAuthStore((s) => s.setAuthError);

  const [rememberEmail, setRememberEmail] = useState<boolean>(
    () => kvStorage.getString(STORAGE_KEYS.REMEMBER_EMAIL_ENABLED) === 'true',
  );
  const [localError, setLocalError] = useState<string | null>(null);
  const serverError = localError ?? storeAuthError;

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email:
        kvStorage.getString(STORAGE_KEYS.REMEMBER_EMAIL_ENABLED) === 'true'
          ? kvStorage.getString(STORAGE_KEYS.REMEMBERED_EMAIL) ?? ''
          : '',
      password: '',
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (values: LoginFormValues) => {
      const cleanEmail = values.email.trim();
      const session = await authApi.login({
        email: cleanEmail,
        password: values.password,
      });
      await applySession(session, secureStore, apiClient);
      return { session, cleanEmail };
    },
    onSuccess: ({ session, cleanEmail }) => {
      // Persist only non-sensitive email preference; never persist password in KV or SecureStore.
      if (rememberEmail) {
        kvStorage.setString(STORAGE_KEYS.REMEMBER_EMAIL_ENABLED, 'true');
        kvStorage.setString(STORAGE_KEYS.REMEMBERED_EMAIL, cleanEmail);
      } else {
        kvStorage.remove(STORAGE_KEYS.REMEMBER_EMAIL_ENABLED);
        kvStorage.remove(STORAGE_KEYS.REMEMBERED_EMAIL);
      }

      showToast({
        variant: 'success',
        title: 'Welcome Back',
        message: `Signed in as ${session.user.displayName}`,
      });

      const { requiresOnboarding } = useAuthStore.getState();
      const destination = resolveAuthenticatedHomeHref({
        isStaffUser: isStaffPortalUser(session.user),
        isCustomerUser: isCustomerUser(session.user),
        requiresOnboarding,
      });
      router.replace(destination);
    },
    onError: (err) => {
      const normalized = normalizeApiError(err);
      setLocalError(normalized.message);
    },
  });

  const clearServerError = () => {
    setLocalError(null);
    if (storeAuthError) {
      setStoreAuthError(null);
    }
  };

  const submit = form.handleSubmit((values) => {
    clearServerError();
    loginMutation.mutate(values);
  });

  return {
    control: form.control,
    errors: form.formState.errors,
    rememberEmail,
    setRememberEmail,
    serverError,
    clearServerError,
    isSubmitting: loginMutation.isPending,
    submit,
  };
}
