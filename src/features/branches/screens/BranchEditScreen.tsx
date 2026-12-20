import { useNetworkStatus } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { AppHeader, SMSErrorState, SMSLoading, SMSScreen } from '@/components';
import { BranchForm } from '../components/BranchForm';
import { useBranchEdit } from '../hooks/useBranchManagement';
import type { UpdateBranchPayload } from '../types';

export function BranchEditScreen() {
  const { isOffline } = useNetworkStatus();
  const {
    branch,
    loading,
    isError,
    error,
    isSubmitting,
    serverError,
    refetch,
    handleUpdate,
    handleCancel,
    handleBackToBranches,
  } = useBranchEdit();

  if (loading) {
    return (
      <SMSScreen
        safeTop={false}
        header={<AppHeader title="Edit Branch" onBackPress={handleCancel} />}
      >
        <SMSLoading label="Loading branch details..." fullScreen />
      </SMSScreen>
    );
  }

  if (isError || !branch) {
    const normalized = normalizeApiError(error);
    return (
      <SMSScreen
        safeTop={false}
        header={<AppHeader title="Edit Branch" onBackPress={handleBackToBranches} />}
      >
        <SMSErrorState
          title="Branch Not Found"
          message={normalized.message}
          errorCode={normalized.code}
          retryLabel="Retry"
          onRetry={() => {
            void refetch();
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
        <AppHeader
          title="Edit Branch"
          subtitle={`${branch.name} (${branch.code})`}
          onBackPress={handleCancel}
        />
      }
    >
      <BranchForm
        initialValues={branch}
        isEditMode
        isSubmitting={isSubmitting}
        serverError={serverError}
        onCancel={handleCancel}
        onSubmit={(payload) => {
          void handleUpdate(payload as UpdateBranchPayload);
        }}
      />
    </SMSScreen>
  );
}
