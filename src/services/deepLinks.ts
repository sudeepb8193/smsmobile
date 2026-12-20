import * as Linking from 'expo-linking';
import { APP_SCHEME } from '@/config';

export function buildDeepLinkUrl(path: string, queryParams?: Record<string, string>): string {
  return Linking.createURL(path, {
    scheme: APP_SCHEME,
    queryParams,
  });
}

export async function getInitialDeepLinkUrl(): Promise<string | null> {
  return Linking.getInitialURL();
}

export function subscribeToDeepLinks(listener: (url: string) => void): () => void {
  const subscription = Linking.addEventListener('url', (event) => {
    listener(event.url);
  });
  return () => subscription.remove();
}
