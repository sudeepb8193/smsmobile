import { createContext, useContext } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

export interface CollapsibleHeaderContextValue {
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onContentSizeChange: (width: number, height: number) => void;
  scrollEventThrottle: number;
}

export const CollapsibleHeaderContext =
  createContext<CollapsibleHeaderContextValue | null>(null);

/**
 * Provides scroll and content-size callbacks from the enclosing `SMSScreen`
 * so child scroll containers (`SMSInfiniteList`) animate the shared header.
 */
export function useCollapsibleHeaderScroll(): CollapsibleHeaderContextValue | null {
  return useContext(CollapsibleHeaderContext);
}
