import React from "react";
import { Message as MessageType } from "../../types";
import { getUserById, formatMessageTime } from "../../data/mock-data";
import { Check, CheckCheck } from "lucide-react";
import { cn } from "../ui/utils";
import { VoiceMessage } from "./VoiceMessage";

interface MessageBubbleProps {
  message: MessageType;
  isOwn: boolean;
  showAvatar?: boolean;
  isGrouped?: boolean;
  isAudioActive?: boolean;
  isAudioPlaying?: boolean;
  audioCurrentTime?: number;
  audioDuration?: number;
  playbackRate?: number;
  onVoiceToggle?: (message: MessageType) => void;
  onVoiceSeek?: (time: number) => void;
  onVoiceSpeedToggle?: (messageId: string) => void;
}

export function MessageBubble({
  message,
  isOwn,
  showAvatar = false,
  isGrouped = false,
  isAudioActive = false,
  isAudioPlaying = false,
  audioCurrentTime = 0,
  audioDuration,
  playbackRate = 1,
  onVoiceToggle,
  onVoiceSeek,
  onVoiceSpeedToggle,
}: MessageBubbleProps) {
  const sender = message.sender ?? getUserById(message.senderId);

  const renderStatus = () => {
    if (!isOwn) return null;

    if (message.status === "read") {
      return <CheckCheck className="w-4 h-4 text-[#10b981]" />;
    } else if (message.status === "delivered") {
      return <CheckCheck className="w-4 h-4 text-[#737373]" />;
    } else if (message.status === "sent") {
      return <Check className="w-4 h-4 text-[#737373]" />;
    }
    return <Check className="w-4 h-4 text-[#737373] opacity-50" />;
  };

  return (
    <div
      className={cn(
        "flex gap-3 px-4",
        isOwn ? "justify-end" : "justify-start",
        isGrouped && "mt-1",
      )}
    >
      {!isOwn && showAvatar && (
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] border border-[rgba(251,191,36,0.2)] flex items-center justify-center text-xs font-medium text-[#fbbf24] flex-shrink-0">
          {sender?.displayName
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .slice(0, 2)}
        </div>
      )}
      {!isOwn && !showAvatar && <div className="w-8 flex-shrink-0" />}

      <div className={cn("flex flex-col max-w-[70%]", isOwn && "items-end")}>
        {showAvatar && !isOwn && (
          <div className="text-xs text-[#fbbf24] mb-1 px-1">
            {sender?.displayName}
          </div>
        )}

        {message.type === "voice" && message.audioUrl ? (
          <VoiceMessage
            id={message.id}
            audioUrl={message.audioUrl}
            isOwn={isOwn}
            isActive={isAudioActive}
            isPlaying={isAudioPlaying}
            currentTime={audioCurrentTime}
            duration={audioDuration}
            playbackRate={playbackRate}
            onToggle={() => onVoiceToggle?.(message)}
            onSeek={(time) => onVoiceSeek?.(time)}
            onToggleSpeed={() => onVoiceSpeedToggle?.(message.id)}
          />
        ) : (
          <div
            className={cn(
              "relative px-4 py-2.5 rounded-lg",
              "border backdrop-blur-sm",
              isOwn
                ? "bg-[rgba(251,191,36,0.1)] border-[rgba(251,191,36,0.3)] text-[#e5e5e5]"
                : "bg-[rgba(20,20,20,0.8)] border-[rgba(251,191,36,0.15)] text-[#e5e5e5]",
              "shadow-lg",
            )}
          >
            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
              {message.content}
            </p>
            {message.isEdited && (
              <span className="text-xs text-[#737373] ml-2">(edited)</span>
            )}
          </div>
        )}

        <div
          className={cn(
            "flex items-center gap-1 mt-1 px-1",
            isOwn && "flex-row-reverse",
          )}
        >
          <span className="text-xs text-[#737373]">
            {formatMessageTime(message.timestamp)}
          </span>
          {renderStatus()}
        </div>
      </div>

      {isOwn && <div className="w-8 flex-shrink-0" />}
    </div>
  );
}
