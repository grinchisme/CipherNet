import { apiClient } from './client';

export interface ApiChatUser {
  id: number;
  username: string;
  display_name: string;
  is_online?: boolean;
  last_seen?: string | null;
  public_key?: string | null;
}

export interface ApiChatMessage {
  id: number;
  chat_id: number;
  sender_id: number;
  text: string | null;
  ciphertext?: string | null;
  encrypted_key?: string | null;
  iv?: string | null;
  type?: 'text' | 'voice';
  audio_url?: string | null;
  created_at: string;
  sender?: ApiChatUser | null;
}

export interface ApiChat {
  id: number;
  participant?: ApiChatUser | null;
  participants?: ApiChatUser[] | null;
  last_message?: ApiChatMessage | null;
  unread_count?: number;
  is_pinned?: boolean;
  is_muted?: boolean;
  name?: string | null;
}

export interface CreateGroupChatPayload {
  title: string;
  participant_ids: number[];
}

export async function getChats() {
  const response = await apiClient.get<ApiChat[]>('/chats');

  return response.data;
}

export async function deleteChat(chatId: number) {
  const response = await apiClient.delete<{ status: string }>(`/chats/${chatId}`);

  return response.data;
}

export async function createChat(participant_id: number) {
  const response = await apiClient.post<ApiChat>('/chats', { participant_id });

  return response.data;
}

export async function createGroupChat(payload: CreateGroupChatPayload) {
  const response = await apiClient.post<ApiChat>('/chats/group', payload);

  return response.data;
}
