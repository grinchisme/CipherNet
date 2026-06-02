export interface User {
  id: string;
  username: string;
  displayName: string;
  publicKey?: string;
  avatar?: string;
  status: 'online' | 'offline' | 'away';
  lastSeen?: Date;
  bio?: string;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content?: string;
  type: 'text' | 'voice';
  audioUrl?: string;
  audioDuration?: number;
  timestamp: Date;
  status: 'sending' | 'sent' | 'delivered' | 'read';
  isEdited?: boolean;
  sender?: User;
}

export interface Chat {
  id: string;
  type: 'direct' | 'group';
  isGroup: boolean;
  name?: string;
  title?: string;
  participantIds: string[];
  participants?: User[];
  lastMessage?: Message;
  unreadCount: number;
  isPinned: boolean;
  isMuted: boolean;
  avatar?: string;
  participant?: User;
  participantMap?: Record<string, User>;
}

export interface TypingIndicator {
  chatId: string;
  userId: string;
  timestamp: Date;
}
