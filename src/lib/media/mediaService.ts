import { useEffect, useState } from 'react';
import { runtimeConfig } from '@/config';
import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { logger } from '@/lib/logger';
import { secureStore } from '@/lib/storage/secureStore';

export interface UploadedMediaResult {
  key: string;
  url: string;
  fileUrl: string;
  isDevMock?: boolean;
}

export interface LocalMediaFile {
  uri: string;
  name: string;
  type: string;
}

/**
 * Generates a deterministic/random Picsum photo URL matching web `mediaService.js`.
 */
export function getRandomPicsumUrl(
  seed: string | null = null,
  width = 1200,
  height = 800,
): string {
  const actualSeed = seed || `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  return `https://picsum.photos/seed/${actualSeed}/${width}/${height}`;
}

/**
 * Rewrites relative or localhost `/sms/storage/file` URLs to the active runtime API base
 * so images uploaded from web localhost also resolve on physical mobile devices.
 */
export function resolveMediaUri(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (/^https?:\/\/localhost(:\d+)?\/sms\//i.test(trimmed)) {
    const pathAfterPrefix = trimmed.replace(/^https?:\/\/localhost(:\d+)?\/sms/i, '');
    return `${runtimeConfig.apiUrl}${pathAfterPrefix}`;
  }

  if (trimmed.startsWith('/sms/')) {
    return `${runtimeConfig.apiUrl}${trimmed.slice(4)}`;
  }

  if (trimmed.startsWith('/')) {
    return `${runtimeConfig.apiUrl}${trimmed}`;
  }

  return trimmed;
}

/**
 * Builds an `expo-image` / RN `Image` source object, attaching Bearer auth
 * automatically when loading protected `/storage/file` endpoints.
 */
export function resolveImageSource(
  rawUrl?: string | null,
  accessToken?: string | null,
): { uri: string; headers?: Record<string, string> } | undefined {
  const uri = resolveMediaUri(rawUrl);
  if (!uri) return undefined;

  if (uri.includes('/storage/file') && accessToken) {
    return {
      uri,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    };
  }

  return { uri };
}

/**
 * React hook that resolves any media URI (`picsum.photos`, CDN, relative `/sms/storage/file`,
 * or `localhost`) into an `expo-image` / RN `Image` source object, loading the Bearer
 * token asynchronously only when fetching protected `/storage/file` endpoints.
 */
export function useResolvedImageSource(
  rawUrl?: string | null,
): { uri: string; headers?: Record<string, string> } | undefined {
  const resolvedUri = resolveMediaUri(rawUrl);
  const needsAuthHeader = Boolean(resolvedUri && resolvedUri.includes('/storage/file'));
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    if (!needsAuthHeader) return;
    let active = true;
    void secureStore.getAccessToken().then((val) => {
      if (active) setToken(val);
    });
    return () => {
      active = false;
    };
  }, [needsAuthHeader]);

  return resolveImageSource(rawUrl, needsAuthHeader ? token : null);
}

/**
 * Shared media upload matching web `mediaService.js`:
 * - Sends FormData to `POST /storage/upload` with `transformRequest` preserving RN file descriptors.
 * - Preserves `url` / `fileUrl` returned by the backend (Picsum in non-production, real storage URL in production).
 * - In local development (`development`), falls back to a random Picsum URL if upload fails.
 */
export async function uploadMedia(
  file: LocalMediaFile,
  folder = 'general',
): Promise<UploadedMediaResult> {
  const isDev = runtimeConfig.env === 'development';

  const formData = new FormData();
  formData.append('file', {
    uri: file.uri,
    name: file.name,
    type: file.type,
  } as unknown as Blob);
  formData.append('folder', folder);

  try {
    const result = await apiClient.post<{
      key?: string;
      url?: string;
      fileUrl?: string;
    }>(API_ENDPOINTS.STORAGE.UPLOAD, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: (data) => data,
    });

    const backendUrl = result?.url || result?.fileUrl || '';
    const key = result?.key || `upload-${Date.now()}`;

    if (isDev) {
      const picsumUrl =
        backendUrl && backendUrl.includes('picsum.photos')
          ? backendUrl
          : getRandomPicsumUrl(null, 1200, 800);
      return {
        key,
        url: picsumUrl,
        fileUrl: picsumUrl,
      };
    }

    const finalUrl =
      backendUrl ||
      `${runtimeConfig.apiUrl}${API_ENDPOINTS.STORAGE.FILE}?key=${encodeURIComponent(key)}`;

    return {
      key,
      url: finalUrl,
      fileUrl: finalUrl,
    };
  } catch (err) {
    if (isDev) {
      logger.warn('Storage upload failed in dev; using Picsum fallback', { folder });
      const fallbackUrl = getRandomPicsumUrl(null, 1200, 800);
      return {
        key: `local-dev-${Date.now()}`,
        url: fallbackUrl,
        fileUrl: fallbackUrl,
        isDevMock: true,
      };
    }
    throw err;
  }
}
