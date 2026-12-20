import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useNetworkStatus, useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSErrorState, SMSHeader, SMSLoading, SMSScreen } from '@/components';
import {
  useSuperAdminOrganisationDetailsQuery,
  useUpdateOrganisationMutation,
} from '../api/superAdminOrganisation.queries';
import { OrganisationForm } from '../components/OrganisationForm';
import type { UpdateOrganisationRequestPayload } from '../types';

export function EditOrganisationScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isOffline } = useNetworkStatus();
  const { showToast } = useToast();

  const detailsQuery = useSuperAdminOrganisationDetailsQuery(id, Boolean(id));
  const updateMutation = useUpdateOrganisationMutation(id ?? '');
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (payload: UpdateOrganisationRequestPayload) => {
    if (!id) return;
    setServerError(null);
    try {
      await updateMutation.mutateAsync(payload);
      showToast({
        variant: 'success',
        title: 'Organisation Updated',
        message: 'Changes saved successfully.',
      });
      router.replace(`/(staff)/organisations/${id}` as never);
    } catch (err) {
      const normalized = normalizeApiError(err);
      setServerError(normalized.message);
      showToast({
        variant: 'error',
        title: 'Update Failed',
        message: normalized.message,
      });
    }
  };

  if (detailsQuery.isLoading) {
    return (
      <SMSScreen
        safeTop={false}
        header={<SMSHeader title="Edit Organisation" onBackPress={() => router.back()} />}
      >
        <SMSLoading fullScreen label="Loading organisation details..." />
      </SMSScreen>
    );
  }

  if (detailsQuery.isError || !detailsQuery.data) {
    return (
      <SMSScreen
        safeTop={false}
        header={<SMSHeader title="Edit Organisation" onBackPress={() => router.back()} />}
      >
        <SMSErrorState
          title="Organisation Not Found"
          message={
            detailsQuery.error
              ? normalizeApiError(detailsQuery.error).message
              : 'Could not load organisation.'
          }
          retryLabel="Retry"
          onRetry={() => {
            void detailsQuery.refetch();
          }}
        />
      </SMSScreen>
    );
  }

  return (
    <SMSScreen
      scrollable
      keyboardAware
      safeTop={false}
      isOffline={isOffline}
      header={
        <SMSHeader
          title={`Edit: ${detailsQuery.data.name}`}
          subtitle="Update organisation details & subscription"
          onBackPress={() => router.back()}
        />
      }
    >
      <OrganisationForm
        initialValues={detailsQuery.data}
        isEditMode
        loading={updateMutation.isPending}
        serverError={serverError}
        onSubmit={(payload) => {
          void handleSubmit(payload as UpdateOrganisationRequestPayload);
        }}
      />
    </SMSScreen>
  );
}
