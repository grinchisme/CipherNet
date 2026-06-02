import React from 'react';
import { Chat } from '../../types';
import { UserAvatar } from './UserAvatar';
import { getOtherParticipant, formatTime, getUserById } from '../../data/mock-data';
import { Pin, VolumeX } from 'lucide-react';
import { cn } from '../ui/utils';
import {
  getChatInitials,
  getChatTitle,
  getDirectChatParticipant,
} from '../../lib/chat';

interface ChatListItemProps {
  chat: Chat;
  currentUserId: string;
  isActive?: boolean;
  onClick?: () => void;
}

export function ChatListItem({ chat, currentUserId, isActive, onClick }: ChatListItemProps) {
  const mappedParticipant = getDirectChatParticipant(chat, currentUserId);
  const otherParticipant = mappedParticipant ?? getOtherParticipant(chat, currentUserId);
  const isGroupChat = chat.isGroup;
  const displayName = getChatTitle(chat, currentUserId);
  const lastMessageSender = chat.lastMessage?.sender ?? (chat.lastMessage ? getUserById(chat.lastMessage.senderId) : null);
  const lastMessagePreview = chat.lastMessage?.type === 'voice'
    ? '🎤 Voice message'
    : chat.lastMessage?.content ?? '';
  
  const lastMessageText = chat.lastMessage
    ? `${lastMessageSender?.id === currentUserId ? 'You: ' : ''}${lastMessagePreview}`
    : 'No messages yet';

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full px-4 py-3 flex items-center gap-3',
        'border-b border-[rgba(251,191,36,0.1)]',
        'hover:bg-[rgba(251,191,36,0.05)] transition-colors',
        'group relative',
        isActive && 'bg-[rgba(251,191,36,0.1)]'
      )}
    >
      {/* Avatar */}
      {!isGroupChat && otherParticipant ? (
        <UserAvatar user={otherParticipant} size="md" showStatus />
      ) : (
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] border border-[rgba(251,191,36,0.2)] flex items-center justify-center text-sm font-medium text-[#fbbf24]">
          {getChatInitials(chat, currentUserId)}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 min-w-0 text-left">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <h4 className="font-medium text-[#e5e5e5] truncate">
              {displayName || 'Unknown'}
            </h4>
            {chat.isPinned && <Pin className="w-3 h-3 text-[#fbbf24]" />}
            {chat.isMuted && <VolumeX className="w-3 h-3 text-[#737373]" />}
          </div>
          {chat.lastMessage && (
            <span className="text-xs text-[#737373] flex-shrink-0 ml-2">
              {formatTime(chat.lastMessage.timestamp)}
            </span>
          )}
        </div>
        
        <div className="flex items-center justify-between">
          <p className="text-sm text-[#737373] truncate flex-1">
            {lastMessageText}
          </p>
          {chat.unreadCount > 0 && (
            <div className="flex-shrink-0 ml-2 min-w-[20px] h-5 px-1.5 rounded-full bg-[#fbbf24] flex items-center justify-center">
              <span className="text-xs font-medium text-[#0a0a0a]">
                {chat.unreadCount > 99 ? '99+' : chat.unreadCount}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Hover effect */}
      <div className="absolute inset-0 border-l-2 border-[#fbbf24] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
    </button>
  );
}
