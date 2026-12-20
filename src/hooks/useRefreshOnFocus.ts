import { useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';

export function useRefreshOnFocus(refetch: () => Promise<unknown> | void): void {
  const firstMountRef = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (firstMountRef.current) {
        firstMountRef.current = false;
        return;
      }
      void refetch();
    }, [refetch]),
  );
}
