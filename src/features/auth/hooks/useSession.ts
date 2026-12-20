import { useAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store/authStore';

export function useSession() {
  const auth = useAuth();
  const restoreSession = useAuthStore((s) => s.restoreSession);
  const applySession = useAuthStore((s) => s.applySession);

  return {
    ...auth,
    restoreSession,
    applySession,
  };
}
