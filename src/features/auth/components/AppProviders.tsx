import { useCallback, useEffect, type ReactNode } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { queryClient } from '@/lib/query/queryClient';
import { secureStore } from '@/lib/storage/secureStore';
import { SmsThemeProvider, useSmsTheme } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';
import { useUiStore } from '@/store/uiStore';
import { SMSToast } from '@/components/feedback';
import { ThemeSettingsModal } from '@/features/theme-customizer';
import { useTheme, useToast } from '@/hooks';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

// Bind apiClient tenant headers and auth failure callbacks once at module load.
apiClient.updateTenantContext({
  getOrganizationId: () =>
    useBranchStore.getState().selectedOrganization?.id ??
    useAuthStore.getState().user?.organizationId ??
    null,
  getBranchId: () => useBranchStore.getState().selectedBranch?.id ?? null,
});

apiClient.updateCallbacks({
  onTokensRefreshed: (session) => {
    useAuthStore.getState().setUser(session.user);
  },
  onAuthFailure: (error) => {
    void useAuthStore.getState().markSessionExpired(error.message, secureStore);
    useUiStore.getState().showToast({
      variant: 'error',
      title: 'Session Expired',
      message: error.message,
    });
  },
});

function ThemeStatusAndToastHost({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const { currentToast, dismissToast } = useToast();

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      {children}
      <ThemeSettingsModal />
      <SMSToast
        visible={Boolean(currentToast)}
        message={currentToast?.message ?? ''}
        title={currentToast?.title}
        variant={currentToast?.variant}
        durationMs={currentToast?.durationMs}
        onDismiss={dismissToast}
      />
    </>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  const themeMode = useUiStore((s) => s.themeMode);
  const accentColor = useUiStore((s) => s.accentColor);
  const customColor = useUiStore((s) => s.customColor);
  const fontFamily = useUiStore((s) => s.fontFamily);
  const borderRadius = useUiStore((s) => s.borderRadius);
  const density = useUiStore((s) => s.density);
  const smoothAnimations = useUiStore((s) => s.smoothAnimations);
  const boldFocusRings = useUiStore((s) => s.boldFocusRings);
  const restoreSession = useAuthStore((s) => s.restoreSession);

  useEffect(() => {
    void restoreSession(apiClient, secureStore);
  }, [restoreSession]);

  const handleRootLayout = useCallback(() => {
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void SplashScreen.hideAsync().catch(() => undefined);
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }} onLayout={handleRootLayout}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <SmsThemeProvider
            mode={themeMode}
            accent={accentColor}
            customColor={customColor}
            fontFamily={fontFamily}
            borderRadius={borderRadius}
            density={density}
            smoothAnimations={smoothAnimations}
            boldFocusRings={boldFocusRings}
          >
            <ThemeStatusAndToastHost>{children}</ThemeStatusAndToastHost>
          </SmsThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export function useSmsActiveTheme() {
  return useSmsTheme();
}
