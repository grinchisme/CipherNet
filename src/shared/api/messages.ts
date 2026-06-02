import { API_BASE_URL, apiClient } from './client';
import type { EncryptedMessagePayload } from '../lib/e2ee';

export interface ApiMessageUser {
  id: number;
  username: string;
  display_name: string;
  public_key?: string | null;
}

export interface ApiMessage {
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
  sender?: ApiMessageUser | null;
}

export interface SendTextMessagePayload extends EncryptedMessagePayload {
  type?: 'text';
}

export interface SendVoiceMessagePayload {
  type: 'voice';
  audio_url: string;
  text: null;
}

export type SendMessagePayload = SendTextMessagePayload | SendVoiceMessagePayload;

export interface PaginatedMessagesResponse {
  items: ApiMessage[];
  limit: number;
  offset: number;
}

export async function getMessages(chatId: string | number) {
  const response = await apiClient.get<PaginatedMessagesResponse>(`/chats/${chatId}/messages`);

  return response.data;
}

export async function uploadAudioMessage(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  for (const [key, value] of formData.entries()) {
    console.log(key, value);
  }

  const token =
    localStorage.getItem('access_token') ?? localStorage.getItem('token');

  const response = await fetch(`${API_BASE_URL}/uploads/audio`, {
    method: 'POST',
    body: formData,
    headers: token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : undefined,
  });

  if (!response.ok) {
    throw new Error(`Audio upload failed with status ${response.status}`);
  }

  return response.json() as Promise<{ url: string }>;
}

export async function sendMessage(chatId: string | number, payload: SendMessagePayload) {
  const response = await apiClient.post<ApiMessage>(`/chats/${chatId}/messages`, payload);

  return response.data;
}
