import type { Chat, User } from '../types';

export function getChatParticipants(chat: Chat) {
  return chat.participants ?? [];
}

export function getChatParticipantIds(chat: Chat) {
  if (chat.participantIds.length > 0) {
    return chat.participantIds;
  }

  return getChatParticipants(chat).map((participant) => participant.id);
}

export function getDirectChatParticipant(chat: Chat, currentUserId: string) {
  if (chat.isGroup) {
    return undefined;
  }

  if (chat.participant && chat.participant.id !== currentUserId) {
    return chat.participant;
  }

  return getChatParticipants(chat).find(
    (participant) => participant.id !== currentUserId,
  );
}

export function getChatTitle(chat: Chat, currentUserId: string) {
  if (chat.isGroup) {
    return chat.title || chat.name || 'Group chat';
  }

  const otherParticipant = getDirectChatParticipant(chat, currentUserId);
  return (
    chat.title ||
    otherParticipant?.displayName ||
    otherParticipant?.username ||
    'Unknown user'
  );
}

export function getChatInitials(chat: Chat, currentUserId: string) {
  const title = getChatTitle(chat, currentUserId);

  return (
    title
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'G'
  );
}

export function getParticipantMap(chat: Chat) {
  return (
    chat.participantMap ??
    getChatParticipants(chat).reduce<Record<string, User>>((accumulator, participant) => {
      accumulator[participant.id] = participant;
      return accumulator;
    }, {})
  );
}
