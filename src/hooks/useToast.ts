import { useUiStore } from '@/store/uiStore';

export function useToast() {
  const currentToast = useUiStore((s) => s.currentToast);
  const showToast = useUiStore((s) => s.showToast);
  const dismissToast = useUiStore((s) => s.dismissToast);
  return { currentToast, showToast, dismissToast };
}
