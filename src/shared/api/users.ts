import { apiClient } from './client';

export interface ApiUser {
  id: number;
  username: string;
  display_name: string;
  created_at?: string;
  public_key?: string | null;
}

export async function searchUsers(query: string) {
  const response = await apiClient.get<ApiUser[]>('/users/search', {
    params: { q: query },
  });

  return response.data;
}
