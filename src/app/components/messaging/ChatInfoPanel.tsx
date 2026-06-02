import React from 'react';
import { Chat } from '../../types';
import { UserAvatar } from './UserAvatar';
import { StatusIndicator } from './StatusIndicator';
import { getOtherParticipant, getUserById, formatTime } from '../../data/mock-data';
import { 
  X, 
  Search, 
  Bell, 
  BellOff, 
  Pin, 
  Archive, 
  Trash2, 
  Volume2, 
  VolumeX,
  Users,
  ChevronRight
} from 'lucide-react';
import { cn } from '../ui/utils';
import {
  getChatInitials,
  getChatParticipantIds,
  getChatParticipants,
  getChatTitle,
  getDirectChatParticipant,
  getParticipantMap,
} from '../../lib/chat';

interface ChatInfoPanelProps {
  chat: Chat;
  currentUserId: string;
  onClose: () => void;
  onDelete: () => void;
  isDeleting?: boolean;
  error?: string;
}

export function ChatInfoPanel({ chat, currentUserId, onClose, onDelete, isDeleting = false, error = '' }: ChatInfoPanelProps) {
  const otherParticipant = getDirectChatParticipant(chat, currentUserId) ?? getOtherParticipant(chat, currentUserId);
  const isGroup = chat.isGroup;
  const chatTitle = getChatTitle(chat, currentUserId);
  const participantIds = getChatParticipantIds(chat);
  const participants = getChatParticipants(chat);
  const participantMap = getParticipantMap(chat);

  const actionButtons = [
    { 
      icon: chat.isMuted ? Bell : BellOff, 
      label: chat.isMuted ? 'Unmute' : 'Mute', 
      variant: 'default' 
    },
    { 
      icon: Pin, 
      label: chat.isPinned ? 'Unpin' : 'Pin', 
      variant: 'default' 
    },
    { 
      icon: Archive, 
      label: 'Archive', 
      variant: 'default' 
    },
    { 
      icon: Trash2, 
      label: 'Delete', 
      variant: 'danger' 
    },
  ];

  return (
    <div className="w-80 border-l border-[rgba(251,191,36,0.1)] bg-[#0f0f0f] flex flex-col h-full">
      {/* Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[rgba(251,191,36,0.1)] flex-shrink-0">
        <h3 className="font-medium text-[#e5e5e5]">Info</h3>
        <button
          onClick={onClose}
          className="p-2 hover:bg-[rgba(251,191,36,0.1)] rounded-lg transition-colors text-[#737373] hover:text-[#fbbf24]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Profile section */}
        <div className="p-6 text-center border-b border-[rgba(251,191,36,0.1)]">
          {isGroup ? (
            <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] border border-[rgba(251,191,36,0.2)] flex items-center justify-center text-2xl font-medium text-[#fbbf24] mb-4">
              {getChatInitials(chat, currentUserId)}
            </div>
          ) : otherParticipant ? (
            <div className="mb-4 inline-block">
              <UserAvatar user={otherParticipant} size="xl" showStatus />
            </div>
          ) : null}
          
          <h3 className="text-xl font-medium text-[#e5e5e5] mb-2">
            {chatTitle}
          </h3>
          
          {isGroup ? (
            <p className="text-sm text-[#737373]">
              {participantIds.length} members
            </p>
          ) : otherParticipant ? (
            <>
              <p className="text-sm text-[#737373] mb-3">@{otherParticipant.username}</p>
              <div className="flex items-center justify-center gap-2 text-sm">
                <StatusIndicator status={otherParticipant.status} size="sm" showPulse={false} />
                <span className="text-[#737373]">
                  {otherParticipant.status === 'online'
                    ? 'Online'
                    : `Last seen ${formatTime(otherParticipant.lastSeen || new Date())}`}
                </span>
              </div>
              {otherParticipant.bio && (
                <p className="text-sm text-[#e5e5e5] mt-4 p-3 bg-[#141414] rounded-lg border border-[rgba(251,191,36,0.1)]">
                  {otherParticipant.bio}
                </p>
              )}
            </>
          ) : null}
        </div>

        {/* Actions */}
        <div className="p-4 space-y-2 border-b border-[rgba(251,191,36,0.1)]">
          <h4 className="text-xs font-medium text-[#737373] uppercase tracking-wider mb-3 px-2">
            Actions
          </h4>
            {actionButtons.map((button) => (
              <button
                key={button.label}
                onClick={button.label === 'Delete' ? onDelete : undefined}
                disabled={button.label === 'Delete' && isDeleting}
                className={cn(
                  'w-full px-4 py-3 flex items-center gap-3 rounded-lg transition-colors',
                  button.label === 'Delete' && isDeleting && 'opacity-60 cursor-not-allowed',
                  button.variant === 'danger'
                    ? 'hover:bg-[rgba(239,68,68,0.1)] text-[#ef4444]'
                    : 'hover:bg-[rgba(251,191,36,0.05)] text-[#e5e5e5]'
                )}
              >
              <button.icon className="w-5 h-5" />
              <span className="text-sm font-medium">
                {button.label === 'Delete' && isDeleting ? 'Deleting...' : button.label}
              </span>
            </button>
          ))}
          {error && (
            <div className="rounded-lg border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-sm text-[#fca5a5]">
              {error}
            </div>
          )}
        </div>

        {/* Group members (if group chat) */}
        {isGroup && (
          <div className="p-4">
            <h4 className="text-xs font-medium text-[#737373] uppercase tracking-wider mb-3 px-2">
              Members ({participantIds.length})
            </h4>
            <div className="space-y-1">
              {participantIds.map((participantId, index) => {
                const participant =
                  participantMap[participantId] ??
                  participants[index] ??
                  getUserById(participantId);
                if (!participant) return null;
                
                return (
                  <button
                    key={participantId}
                    className="w-full px-3 py-2 flex items-center gap-3 rounded-lg hover:bg-[rgba(251,191,36,0.05)] transition-colors"
                  >
                    <UserAvatar user={participant} size="sm" showStatus />
                    <div className="flex-1 text-left">
                      <p className="text-sm font-medium text-[#e5e5e5]">
                        {participant.displayName}
                      </p>
                      <p className="text-xs text-[#737373]">@{participant.username}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Media & Files */}
        <div className="p-4 border-t border-[rgba(251,191,36,0.1)]">
          <button className="w-full px-4 py-3 flex items-center justify-between rounded-lg hover:bg-[rgba(251,191,36,0.05)] transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[rgba(251,191,36,0.1)] border border-[rgba(251,191,36,0.2)] flex items-center justify-center">
                <Search className="w-5 h-5 text-[#fbbf24]" />
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-[#e5e5e5]">Search in chat</p>
                <p className="text-xs text-[#737373]">Find messages</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-[#737373]" />
          </button>
        </div>
      </div>
    </div>
  );
}
