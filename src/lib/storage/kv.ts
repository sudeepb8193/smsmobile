import Storage from 'expo-sqlite/kv-store';

/**
 * Non-sensitive key-value store backed by Expo SQLite KV Store (Expo Go + Dev Build + Web safe).
 * Never store access tokens, refresh tokens, passwords, or sensitive PII here — use secureStore.ts instead.
 */
export const kvStorage = {
  getString(key: string): string | null {
    try {
      return Storage.getItemSync(key);
    } catch {
      return null;
    }
  },

  setString(key: string, value: string): void {
    try {
      Storage.setItemSync(key, value);
    } catch {
      // Ignore transient storage errors for non-critical preferences
    }
  },

  remove(key: string): void {
    try {
      Storage.removeItemSync(key);
    } catch {
      // Ignore
    }
  },
};
