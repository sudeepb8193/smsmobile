import { useSmsTheme } from '@/theme';
import { useNetworkStatus } from '@/hooks';
import { AppHeader, SMSScreen } from '@/components';
import { BranchForm } from '../components/BranchForm';
import { useBranchCreate } from '../hooks/useBranchManagement';
import type { CreateBranchPayload } from '../types';

export function BranchCreateScreen() {
  useSmsTheme();
  const { isOffline } = useNetworkStatus();
  const { isSubmitting, serverError, handleCreate, handleCancel } = useBranchCreate();

  return (
    <SMSScreen
      scrollable
      keyboardAware
      safeTop={false}
      isOffline={isOffline}
      header={
        <AppHeader
          title="Create New Branch"
          subtitle="Module 02 • Salon Locations"
          onBackPress={handleCancel}
        />
      }
    >
      <BranchForm
        isEditMode={false}
        isSubmitting={isSubmitting}
        serverError={serverError}
        onCancel={handleCancel}
        onSubmit={(payload, isDraftExit) => {
          void handleCreate(payload as CreateBranchPayload, isDraftExit);
        }}
      />
    </SMSScreen>
  );
}
