import { isCustomerUser, isStaffPortalUser } from '@/lib/permissions';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';

export function useAuth() {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const authError = useAuthStore((s) => s.authError);
  const requiresOnboarding = useAuthStore((s) => s.requiresOnboarding);
  const requiresProfileLinkVerification = useAuthStore((s) => s.requiresProfileLinkVerification);
  const logout = useAuthStore((s) => s.logout);
  const setAuthError = useAuthStore((s) => s.setAuthError);

  const availableOrganizations = useBranchStore((s) => s.availableOrganizations);
  const activeOrganization = useBranchStore((s) => s.selectedOrganization);
  const availableBranches = useBranchStore((s) => s.availableBranches);
  const activeBranch = useBranchStore((s) => s.selectedBranch);

  return {
    status,
    user,
    role: user?.role ?? null,
    roleSlug: user?.roleSlug ?? null,
    roles: user?.roles ?? [],
    permissions: user?.permissions ?? [],
    availableOrganizations,
    activeOrganization,
    availableBranches,
    activeBranch,
    authError,
    requiresOnboarding,
    requiresProfileLinkVerification,
    isLoading: status === 'INITIALIZING',
    isSessionExpired: status === 'SESSION_EXPIRED',
    isAuthenticated: status === 'AUTHENTICATED' && user !== null,
    isStaffUser: isStaffPortalUser(user),
    isCustomerUser: isCustomerUser(user),
    logout,
    clearAuthError: () => setAuthError(null),
  };
}
