import { StaffLeaveWorkspaceScreen } from '@/features/staff-leave';

export function StaffLeaveListScreen() {
  return <StaffLeaveWorkspaceScreen />;
}

export function StaffLeaveApplyScreen() {
  return <StaffLeaveWorkspaceScreen initialTab="my-leave" openApplyOnMount />;
}

export { StaffLeaveWorkspaceScreen };
