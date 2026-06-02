import axios, { type AxiosRequestConfig } from 'axios';
import { apiClient } from './client';

interface PublicKeyResponse {
  public_key?: string | null;
}

async function requestWithFallback<T>(
  configs: AxiosRequestConfig[],
  isUsable?: (data: T) => boolean,
) {
  let lastError: unknown;

  for (const config of configs) {
    try {
      const response = await apiClient.request<T>(config);

      if (isUsable && !isUsable(response.data)) {
        lastError = new Error('The server response did not include a public key.');
        continue;
      }

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && [404, 405].includes(error.response?.status ?? 0)) {
        lastError = error;
        continue;
      }

      throw error;
    }
  }

  throw lastError ?? new Error('No compatible public key endpoint responded.');
}

export async function upsertMyPublicKey(publicKey: string) {
  await requestWithFallback([
    {
      method: 'PUT',
      url: '/users/me/public-key',
      data: { public_key: publicKey },
    },
    {
      method: 'POST',
      url: '/users/me/public-key',
      data: { public_key: publicKey },
    },
    {
      method: 'PATCH',
      url: '/me',
      data: { public_key: publicKey },
    },
    {
      method: 'PUT',
      url: '/me/public-key',
      data: { public_key: publicKey },
    },
  ]);
}

export async function getUserPublicKey(userId: number | string) {
  try {
    const response = await requestWithFallback<PublicKeyResponse>(
      [
        {
          method: 'GET',
          url: `/users/${userId}/public-key`,
        },
        {
          method: 'GET',
          url: `/users/${userId}`,
        },
      ],
      (data) => typeof data === 'object' && data !== null && 'public_key' in data,
    );

    return response.public_key ?? null;
  } catch (error) {
    if (axios.isAxiosError(error) && [404, 405].includes(error.response?.status ?? 0)) {
      return null;
    }

    throw error;
  }
}
