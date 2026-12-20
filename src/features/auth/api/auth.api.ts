import type {
  AuthenticatedUser,
  AuthSessionPayload,
  LoginRequest,
  PublicOrganizationOption,
  RegisterRequest,
} from '@/types';
import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';

export const authApi = {
  listPublicOrganizations(): Promise<{ organizations: PublicOrganizationOption[] }> {
    return apiClient.get(API_ENDPOINTS.AUTH.ORGANIZATIONS);
  },

  login(payload: LoginRequest): Promise<AuthSessionPayload> {
    return apiClient.post(API_ENDPOINTS.AUTH.LOGIN, payload);
  },

  register(payload: RegisterRequest): Promise<AuthSessionPayload> {
    return apiClient.post(API_ENDPOINTS.AUTH.REGISTER, payload);
  },

  refresh(refreshToken: string): Promise<AuthSessionPayload> {
    return apiClient.post(API_ENDPOINTS.AUTH.REFRESH, { refreshToken });
  },

  getMe(): Promise<AuthenticatedUser> {
    return apiClient.get(API_ENDPOINTS.AUTH.ME);
  },
};
