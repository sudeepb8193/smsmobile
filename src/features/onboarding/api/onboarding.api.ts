import { runtimeConfig } from '@/config';
import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { SmsApiError } from '@/lib/api/errors';
import type {
  AddressDetailsResult,
  AddressSuggestion,
  OrganisationSetupRecord,
  SaveOrganisationSetupResponse,
  SlugAvailabilityResponse,
  UpdateOrganisationSetupPayload,
} from '../types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function assertValidOrganisationId(organisationId: string): string {
  const clean = organisationId.trim();
  if (!UUID_REGEX.test(clean)) {
    throw new SmsApiError({
      statusCode: 400,
      code: 'INVALID_ORGANISATION_ID',
      message: 'Invalid organization identifier format.',
      isNetworkError: false,
      isTimeoutError: false,
      isAuthError: false,
      isForbidden: false,
      isRateLimited: false,
    });
  }
  return clean;
}

export const onboardingApi = {
  getOwnerSetup(): Promise<OrganisationSetupRecord> {
    return apiClient.get(API_ENDPOINTS.ORGANISATIONS.OWNER_SETUP);
  },

  checkOwnerSlugAvailability(slug: string): Promise<SlugAvailabilityResponse> {
    return apiClient.get(API_ENDPOINTS.ORGANISATIONS.OWNER_SLUG_AVAILABILITY, {
      params: { slug: slug.trim().toLowerCase() },
    });
  },

  updateOwnerSetup(payload: UpdateOrganisationSetupPayload): Promise<SaveOrganisationSetupResponse> {
    return apiClient.put(API_ENDPOINTS.ORGANISATIONS.OWNER_SETUP, payload);
  },

  sendOwnerContactVerification(contactId: string): Promise<{ message: string }> {
    const validId = assertValidOrganisationId(contactId);
    return apiClient.post(API_ENDPOINTS.ORGANISATIONS.OWNER_VERIFY_CONTACT_EMAIL(validId));
  },

  getSuperAdminOrganisation(organisationId: string): Promise<OrganisationSetupRecord> {
    const validId = assertValidOrganisationId(organisationId);
    return apiClient.get(API_ENDPOINTS.ORGANISATIONS.SUPER_ADMIN_BY_ID(validId));
  },

  checkSuperAdminSlugAvailability(
    organisationId: string,
    slug: string,
  ): Promise<SlugAvailabilityResponse> {
    const validId = assertValidOrganisationId(organisationId);
    return apiClient.get(API_ENDPOINTS.ORGANISATIONS.SUPER_ADMIN_SLUG_AVAILABILITY(validId), {
      params: { slug: slug.trim().toLowerCase() },
    });
  },

  updateSuperAdminSetup(
    organisationId: string,
    payload: UpdateOrganisationSetupPayload,
  ): Promise<SaveOrganisationSetupResponse> {
    const validId = assertValidOrganisationId(organisationId);
    return apiClient.put(API_ENDPOINTS.ORGANISATIONS.SUPER_ADMIN_SETUP(validId), payload);
  },

  fetchAddressSuggestions(
    input: string,
    country: string,
    sessionToken: string,
  ): Promise<{ suggestions: AddressSuggestion[] }> {
    return apiClient.get(API_ENDPOINTS.ORGANISATIONS.ADDRESS_SUGGESTIONS, {
      params: { input, country, sessionToken },
    });
  },

  fetchAddressDetails(placeId: string, sessionToken: string): Promise<AddressDetailsResult> {
    return apiClient.get(API_ENDPOINTS.ORGANISATIONS.ADDRESS_DETAILS, {
      params: { placeId, sessionToken },
    });
  },

  async uploadLogoImage(file: { uri: string; name: string; type: string }): Promise<{
    key: string;
    url: string;
  }> {
    const formData = new FormData();
    formData.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as unknown as Blob);
    formData.append('folder', 'organizations');

    const result = await apiClient.post<{ key: string }>(
      API_ENDPOINTS.STORAGE.UPLOAD,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    const url = `${runtimeConfig.apiUrl}${API_ENDPOINTS.STORAGE.FILE}?key=${encodeURIComponent(result.key)}`;
    return { key: result.key, url };
  },
};
