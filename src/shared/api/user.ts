import { apiClient } from './client';

export interface CurrentUserResponse {
  id: number;
  username: string;
  display_name: string;
  created_at: string;
  public_key?: string | null;
}

export async function getMe() {
  const response = await apiClient.get<CurrentUserResponse>('/me');

  return response.data;
}
