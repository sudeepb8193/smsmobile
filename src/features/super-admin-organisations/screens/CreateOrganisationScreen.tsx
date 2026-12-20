import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useNetworkStatus, useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSHeader, SMSScreen } from '@/components';
import { useCreateOrganisationMutation } from '../api/superAdminOrganisation.queries';
import { OrganisationForm } from '../components/OrganisationForm';
import type { CreateOrganisationRequestPayload } from '../types';

export function CreateOrganisationScreen() {
  const router = useRouter();
  const { isOffline } = useNetworkStatus();
  const { showToast } = useToast();
  const createMutation = useCreateOrganisationMutation();
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (payload: CreateOrganisationRequestPayload) => {
    setServerError(null);
    try {
      await createMutation.mutateAsync(payload);
      showToast({
        variant: 'success',
        title: 'Organisation Created',
        message: `${payload.name} has been registered.`,
      });
      router.replace('/(staff)/organisations' as never);
    } catch (err) {
      const normalized = normalizeApiError(err);
      setServerError(normalized.message);
      showToast({
        variant: 'error',
        title: 'Creation Failed',
        message: normalized.message,
      });
    }
  };

  return (
    <SMSScreen
      scrollable
      keyboardAware
      safeTop={false}
      isOffline={isOffline}
      header={
        <SMSHeader
          title="Create Organisation"
          subtitle="Register tenant, owner account & subscription"
          onBackPress={() => router.back()}
        />
      }
    >
      <OrganisationForm
        isEditMode={false}
        loading={createMutation.isPending}
        serverError={serverError}
        onSubmit={(payload) => {
          void handleSubmit(payload as CreateOrganisationRequestPayload);
        }}
      />
    </SMSScreen>
  );
}
