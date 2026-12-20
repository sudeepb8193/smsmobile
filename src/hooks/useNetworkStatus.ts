import { useEffect, useState } from 'react';
import * as Network from 'expo-network';

export function useNetworkStatus() {
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [isInternetReachable, setIsInternetReachable] = useState<boolean | null>(true);

  useEffect(() => {
    let mounted = true;
    Network.getNetworkStateAsync()
      .then((state) => {
        if (!mounted) return;
        setIsConnected(Boolean(state.isConnected ?? true));
        setIsInternetReachable(state.isInternetReachable ?? true);
      })
      .catch(() => undefined);

    const subscription = Network.addNetworkStateListener((state) => {
      if (!mounted) return;
      setIsConnected(Boolean(state.isConnected ?? true));
      setIsInternetReachable(state.isInternetReachable ?? true);
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const isOffline = !isConnected || isInternetReachable === false;
  return { isConnected, isInternetReachable, isOffline };
}
