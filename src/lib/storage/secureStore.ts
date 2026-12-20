import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '@/config';
import { logger } from '@/lib/logger';

export interface SecureStorageBackend {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

const defaultSecureBackend: SecureStorageBackend = {
  getItemAsync: (key) => SecureStore.getItemAsync(key),
  setItemAsync: (key, value) =>
    SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    }),
  deleteItemAsync: (key) => SecureStore.deleteItemAsync(key),
};

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export class AuthSecureStorage {
  private readonly backend: SecureStorageBackend;

  constructor(backend: SecureStorageBackend = defaultSecureBackend) {
    this.backend = backend;
  }

  private branchStorageKey(orgId?: string | null): string {
    return orgId ? `${STORAGE_KEYS.BRANCH_ID}_${orgId}` : STORAGE_KEYS.BRANCH_ID;
  }

  async getAccessToken(): Promise<string | null> {
    try {
      return await this.backend.getItemAsync(STORAGE_KEYS.ACCESS_TOKEN);
    } catch (err) {
      logger.warn('Failed to read access token from SecureStore', { err });
      return null;
    }
  }

  async setAccessToken(token: string): Promise<void> {
    await this.backend.setItemAsync(STORAGE_KEYS.ACCESS_TOKEN, token);
  }

  async getRefreshToken(): Promise<string | null> {
    try {
      return await this.backend.getItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
    } catch (err) {
      logger.warn('Failed to read refresh token from SecureStore', { err });
      return null;
    }
  }

  async setRefreshToken(token: string): Promise<void> {
    await this.backend.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, token);
  }

  async setTokens(tokens: TokenPair): Promise<void> {
    await Promise.all([
      this.setAccessToken(tokens.accessToken),
      this.setRefreshToken(tokens.refreshToken),
    ]);
  }

  async clearTokens(): Promise<void> {
    await Promise.allSettled([
      this.backend.deleteItemAsync(STORAGE_KEYS.ACCESS_TOKEN),
      this.backend.deleteItemAsync(STORAGE_KEYS.REFRESH_TOKEN),
    ]);
  }

  async getActiveOrganizationId(): Promise<string | null> {
    try {
      return await this.backend.getItemAsync(STORAGE_KEYS.ORGANIZATION_ID);
    } catch {
      return null;
    }
  }

  async setActiveOrganizationId(orgId: string | null): Promise<void> {
    if (!orgId) {
      await this.backend.deleteItemAsync(STORAGE_KEYS.ORGANIZATION_ID);
      return;
    }
    await this.backend.setItemAsync(STORAGE_KEYS.ORGANIZATION_ID, orgId);
  }

  async getActiveBranchId(orgId?: string | null): Promise<string | null> {
    try {
      if (orgId) {
        const scoped = await this.backend.getItemAsync(this.branchStorageKey(orgId));
        if (scoped) return scoped;
      }
      return await this.backend.getItemAsync(STORAGE_KEYS.BRANCH_ID);
    } catch {
      return null;
    }
  }

  async setActiveBranchId(branchId: string | null, orgId?: string | null): Promise<void> {
    if (!branchId) {
      await Promise.allSettled([
        this.backend.deleteItemAsync(STORAGE_KEYS.BRANCH_ID),
        ...(orgId ? [this.backend.deleteItemAsync(this.branchStorageKey(orgId))] : []),
      ]);
      return;
    }
    await Promise.all([
      this.backend.setItemAsync(STORAGE_KEYS.BRANCH_ID, branchId),
      ...(orgId ? [this.backend.setItemAsync(this.branchStorageKey(orgId), branchId)] : []),
    ]);
  }

  async clearSession(orgId?: string | null): Promise<void> {
    await Promise.allSettled([
      this.clearTokens(),
      this.setActiveOrganizationId(null),
      this.setActiveBranchId(null, orgId),
    ]);
  }
}

export const secureStore = new AuthSecureStorage();
