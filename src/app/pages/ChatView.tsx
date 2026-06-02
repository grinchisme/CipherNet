import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router";
import { MessageBubble } from "../components/messaging/MessageBubble";
import { MessageInput } from "../components/messaging/MessageInput";
import { EmptyState } from "../components/messaging/EmptyState";
import { UserAvatar } from "../components/messaging/UserAvatar";
import { ChatInfoPanel } from "../components/messaging/ChatInfoPanel";
import { TypingIndicator } from "../components/messaging/TypingIndicator";
import { AudioPlayerBar } from "../components/messaging/AudioPlayerBar";
import { formatTime } from "../data/mock-data";
import { Message, User } from "../types";
import { MoreVertical, Phone, Video, Info, ArrowLeft } from "lucide-react";
import { cn } from "../components/ui/utils";
import { useIsMobile } from "../components/ui/use-mobile";
import {
  getChatInitials,
  getChatParticipantIds,
  getDirectChatParticipant,
  getChatTitle,
} from "../lib/chat";
import { getUserPublicKey } from "../../shared/api/e2ee";
import {
  getMessages,
  sendMessage,
  uploadAudioMessage,
  type ApiMessage,
  type ApiMessageUser,
} from "../../shared/api/messages";
import type { MainLayoutOutletContext } from "./MainLayout";
import { deleteChat } from "../../shared/api/chats";
import { getToken } from "../../shared/lib/token";
import { API_BASE_URL } from "../../shared/api/client";
import {
  decryptStoredTextMessage,
  encryptMessage,
} from "../../shared/lib/e2ee";

interface WebSocketMessageEvent {
  event: string;
  data?: ApiMessage | PresenceEventData;
}

interface PresenceState {
  is_online: boolean;
  last_seen?: string;
}

interface PresenceEventData {
  user_id: number;
  last_seen?: string;
}

function mapApiUserToUiUser(user: ApiMessageUser): User {
  return {
    id: String(user.id),
    username: user.username,
    displayName: user.display_name,
    publicKey: user.public_key ?? undefined,
    status: "online",
  };
}

const API_ORIGIN = new URL(API_BASE_URL).origin;

function resolveAudioUrl(audioUrl?: string | null) {
  if (!audioUrl) {
    return undefined;
  }

  if (
    /^https?:\/\//i.test(audioUrl) ||
    audioUrl.startsWith("blob:") ||
    audioUrl.startsWith("data:")
  ) {
    return audioUrl;
  }

  return `${API_ORIGIN}${audioUrl.startsWith("/") ? audioUrl : `/${audioUrl}`}`;
}

async function mapApiMessageToUiMessage(
  message: ApiMessage,
  viewerUserId: number,
): Promise<Message> {
  const isVoiceMessage =
    message.type === "voice" || Boolean(message.audio_url);

  return {
    id: String(message.id),
    chatId: String(message.chat_id),
    senderId: String(message.sender_id),
    content: isVoiceMessage
      ? undefined
      : await decryptStoredTextMessage(message, viewerUserId),
    type: isVoiceMessage ? "voice" : "text",
    audioUrl: resolveAudioUrl(message.audio_url),
    timestamp: new Date(message.created_at),
    status: "delivered",
    sender: message.sender ? mapApiUserToUiUser(message.sender) : undefined,
  };
}

function setPlaybackRate(audio: HTMLAudioElement, rate: number) {
  if (!audio) return;

  if (audio.readyState >= 1) {
    audio.playbackRate = rate;
  } else {
    audio.onloadedmetadata = () => {
      audio.playbackRate = rate;
    };
  }
}

interface CurrentAudioState {
  id: string;
  url: string;
  title: string;
}

export function ChatView() {
  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { currentUser, chats, selectedChat, isLoadingChats, reloadChats } =
    useOutletContext<MainLayoutOutletContext>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [showInfo, setShowInfo] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(true);
  const [messagesError, setMessagesError] = useState("");
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [isDeletingChat, setIsDeletingChat] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [typingUser, setTypingUser] = useState<number | null>(null);
  const [presence, setPresence] = useState<Record<number, PresenceState>>({});
  const [currentAudio, setCurrentAudio] = useState<CurrentAudioState | null>(
    null,
  );
  const [messageSpeeds, setMessageSpeeds] = useState<Record<string, number>>(
    {},
  );
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const websocketRef = useRef<WebSocket | null>(null);
  const sendTypingTimeoutRef = useRef<number | null>(null);
  const receiveTypingTimeoutRef = useRef<number | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const recipientPublicKeyRef = useRef<string | null>(null);

  const chat = selectedChat ?? chats.find((item) => item.id === chatId);
  const otherParticipant = chat
    ? getDirectChatParticipant(chat, currentUser.id)
    : undefined;
  const isGroupChat = chat?.isGroup ?? false;
  const chatTitle = chat ? getChatTitle(chat, currentUser.id) : "Unknown user";
  const otherParticipantId = otherParticipant
    ? Number(otherParticipant.id)
    : null;
  const participantPresence = otherParticipantId
    ? presence[otherParticipantId]
    : undefined;
  const typingLabel =
    otherParticipant?.displayName || otherParticipant?.username || "User";
  const currentUserId = Number(currentUser.id);

  const formatLastSeen = (date: string) => {
    const parsedDate = new Date(date);

    return `last seen at ${parsedDate.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  };

  const isOtherParticipantTyping =
    otherParticipantId !== null && typingUser === otherParticipantId;
  const currentPlaybackRate = currentAudio
    ? (messageSpeeds[currentAudio.id] ?? 1)
    : 1;
  const presenceLabel = isOtherParticipantTyping
    ? "typing..."
    : participantPresence?.is_online
      ? "online"
      : participantPresence?.last_seen
        ? formatLastSeen(participantPresence.last_seen)
        : "offline";

  useEffect(() => {
    recipientPublicKeyRef.current = otherParticipant?.publicKey ?? null;
  }, [otherParticipant?.publicKey, chatId]);

  useEffect(() => {
    setPresence((prev) => {
      const nextPresence = { ...prev };

        chats.forEach((currentChat) => {
          getChatParticipantIds(currentChat).forEach((participantId) => {
            if (participantId === currentUser.id) {
              return;
            }

          const participant = currentChat.participantMap?.[participantId];

          if (!participant) {
            return;
          }

          if (nextPresence[Number(participantId)]) {
            return;
          }

          nextPresence[Number(participantId)] = {
            is_online: participant.status === "online",
            last_seen: participant.lastSeen?.toISOString(),
          };
        });
      });

      return nextPresence;
    });
  }, [chats, currentUser.id]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audioElementRef.current = audio;

    const handleTimeUpdate = () => {
      setAudioCurrentTime(audio.currentTime);
    };

    const handleLoadedMetadata = () => {
      setAudioDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };

    const handlePlay = () => {
      setIsAudioPlaying(true);
    };

    const handlePause = () => {
      setIsAudioPlaying(false);
    };

    const handleEnded = () => {
      setIsAudioPlaying(false);
      setAudioCurrentTime(0);
      audio.currentTime = 0;
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audioElementRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioElementRef.current;

    if (!audio) {
      return;
    }

    const rate = currentAudio ? (messageSpeeds[currentAudio.id] ?? 1) : 1;
    setPlaybackRate(audio, rate);
  }, [currentAudio?.id, messageSpeeds]);

  useEffect(() => {
    const audio = audioElementRef.current;

    if (!audio) {
      return;
    }

    if (!currentAudio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      setAudioCurrentTime(0);
      setAudioDuration(0);
      setIsAudioPlaying(false);
      return;
    }

    const shouldAutoplay = currentAudio.id !== audio.dataset.messageId;
    audio.dataset.messageId = currentAudio.id;

    if (audio.src !== currentAudio.url) {
      audio.src = currentAudio.url;
      audio.currentTime = 0;
      audio.load();
      setAudioCurrentTime(0);
    }

    const rate = messageSpeeds[currentAudio.id] ?? 1;
    setPlaybackRate(audio, rate);

    if (shouldAutoplay && audio.paused) {
      void audio.play().catch((error) => {
        console.error("CipherNet audio play error", error);
      });
    }
  }, [currentAudio, messageSpeeds]);

  useEffect(() => {
    if (!chatId) {
      setMessages([]);
      setIsLoadingMessages(false);
      return;
    }

    let isCancelled = false;

    const loadMessages = async () => {
      try {
        setIsLoadingMessages(true);
        setMessagesError("");
        const response = await getMessages(chatId);

        if (isCancelled) {
          return;
        }

        if (!response.items || !Array.isArray(response.items)) {
          setMessages(() => []);
          setMessagesError("Unable to load messages right now.");
          return;
        }

        const parsedMessages = await Promise.all(
          response.items.map((message) =>
            mapApiMessageToUiMessage(message, currentUserId),
          ),
        );
        setMessages(() => parsedMessages);
      } catch (error) {
        if (isCancelled) {
          return;
        }

        console.error("CipherNet messages load error", error);
        setMessagesError("Unable to load messages right now.");
        setMessages(() => []);
      } finally {
        if (!isCancelled) {
          setIsLoadingMessages(false);
        }
      }
    };

    void loadMessages();

    return () => {
      isCancelled = true;
    };
  }, [chatId, currentUserId]);

  useEffect(() => {
    if (!chatId) {
      return;
    }

    const accessToken = getToken();

    if (!accessToken) {
      return;
    }

    let websocket: WebSocket | null = null;
    let reconnectTimeout: number | null = null;
    let isActive = true;

    const connect = () => {
      if (!isActive) {
        return;
      }

      websocket = new WebSocket(
        `ws://localhost:8000/api/v1/ws/chat/${chatId}?token=${accessToken}`,
      );
      websocketRef.current = websocket;

      websocket.onopen = () => {
        console.log("WS connected");
      };

      websocket.onmessage = (event) => {
        void (async () => {
          try {
            console.log("WS raw event:", event.data);

            const raw = JSON.parse(event.data) as WebSocketMessageEvent;
            if (raw.event === "typing") {
              const typingData = raw.data as PresenceEventData | undefined;

              if (
                !typingData?.user_id ||
                typingData.user_id === Number(currentUser.id)
              ) {
                return;
              }

              setTypingUser(typingData.user_id);

              if (receiveTypingTimeoutRef.current) {
                window.clearTimeout(receiveTypingTimeoutRef.current);
              }

              receiveTypingTimeoutRef.current = window.setTimeout(() => {
                setTypingUser(null);
              }, 2000);

              return;
            }

            if (raw.event === "user.online") {
              const presenceData = raw.data as PresenceEventData | undefined;

              if (!presenceData?.user_id) {
                return;
              }

              setPresence((prev) => ({
                ...prev,
                [presenceData.user_id]: {
                  ...prev[presenceData.user_id],
                  is_online: true,
                  last_seen: prev[presenceData.user_id]?.last_seen,
                },
              }));
              return;
            }

            if (raw.event === "user.offline") {
              const presenceData = raw.data as PresenceEventData | undefined;

              if (!presenceData?.user_id) {
                return;
              }

              setPresence((prev) => ({
                ...prev,
                [presenceData.user_id]: {
                  ...prev[presenceData.user_id],
                  is_online: false,
                  last_seen: presenceData.last_seen,
                },
              }));
              return;
            }

            if (raw.event !== "message.created") {
              return;
            }

            const data = raw.data as ApiMessage | undefined;

            if (!data) {
              console.error("CipherNet WS payload missing data", raw);
              return;
            }

            const message = await mapApiMessageToUiMessage(data, currentUserId);

            setMessages((prev) => {
              const exists = prev.find(
                (currentMessage) => currentMessage.id === message.id,
              );

              if (exists) {
                return prev;
              }

              return [...prev, message];
            });
          } catch (error) {
            console.error("CipherNet WS message parse error", error);
          }
        })();
      };

      websocket.onerror = (error) => {
        console.error("CipherNet WS error", error);
      };

      websocket.onclose = () => {
        if (!isActive) {
          return;
        }

        reconnectTimeout = window.setTimeout(() => {
          connect();
        }, 2000);
      };
    };

    connect();

    return () => {
      isActive = false;

      if (reconnectTimeout) {
        window.clearTimeout(reconnectTimeout);
      }

      if (receiveTypingTimeoutRef.current) {
        window.clearTimeout(receiveTypingTimeoutRef.current);
      }

      if (sendTypingTimeoutRef.current) {
        window.clearTimeout(sendTypingTimeoutRef.current);
      }

      websocketRef.current = null;
      websocket?.close();
    };
  }, [chatId, currentUser.id, currentUserId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleTyping = () => {
    const websocket = websocketRef.current;

    if (!websocket || websocket.readyState !== WebSocket.OPEN) {
      return;
    }

    if (sendTypingTimeoutRef.current) {
      return;
    }

    websocket.send(JSON.stringify({ event: "typing" }));

    sendTypingTimeoutRef.current = window.setTimeout(() => {
      sendTypingTimeoutRef.current = null;
    }, 2000);
  };

  const handleRecordVoiceMessage = async (
    audioBlob: Blob,
    duration: number,
  ) => {
    if (!chatId) {
      return;
    }

    const optimisticId = `temp-voice-${Date.now()}`;
    const optimisticAudioUrl = URL.createObjectURL(audioBlob);
    const voiceMessage: Message = {
      id: optimisticId,
      chatId,
      senderId: currentUser.id,
      type: "voice",
      audioUrl: optimisticAudioUrl,
      audioDuration: duration,
      timestamp: new Date(),
      status: "sending",
      sender: currentUser,
    };

    try {
      setIsSendingMessage(true);
      setMessagesError("");
      setMessages((prev) => [...prev, voiceMessage]);

      const mimeType = audioBlob.type || "audio/webm";
      const extension = mimeType.includes("webm") ? "webm" : "dat";
      const file = new File([audioBlob], `voice-${Date.now()}.${extension}`, {
        type: mimeType,
      });
      console.log(file.type, file.size);
      const uploadedAudio = await uploadAudioMessage(file);
      const savedMessage = await sendMessage(chatId, {
        type: "voice",
        audio_url: uploadedAudio.url,
        text: null,
      });
      const confirmedMessage = await mapApiMessageToUiMessage(
        savedMessage,
        currentUserId,
      );

      setMessages((prev) => {
        const withoutOptimistic = prev.filter(
          (message) => message.id !== optimisticId,
        );

        if (
          withoutOptimistic.some(
            (message) => message.id === confirmedMessage.id,
          )
        ) {
          return withoutOptimistic;
        }

        return [...withoutOptimistic, confirmedMessage];
      });

      if (currentAudio?.id === optimisticId) {
        setCurrentAudio({
          id: confirmedMessage.id,
          url:
            confirmedMessage.audioUrl ??
            resolveAudioUrl(uploadedAudio.url) ??
            uploadedAudio.url,
          title: confirmedMessage.sender?.displayName ?? chatTitle,
        });
      }
    } catch (error) {
      console.error("CipherNet voice message error", error);
      setMessagesError("Unable to send voice message right now.");
      setMessages((prev) =>
        prev.filter((message) => message.id !== optimisticId),
      );

      if (currentAudio?.id === optimisticId) {
        setCurrentAudio(null);
      }
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleVoicePlaybackToggle = (message: Message) => {
    if (!message.audioUrl) {
      return;
    }

    const audio = audioElementRef.current;

    if (!audio) {
      return;
    }

    if (currentAudio?.id === message.id) {
      if (audio.paused) {
        void audio.play().catch((error) => {
          console.error("CipherNet audio resume error", error);
        });
      } else {
        audio.pause();
      }

      return;
    }

    setCurrentAudio({
      id: message.id,
      url: message.audioUrl,
      title: message.sender?.displayName ?? chatTitle,
    });
  };

  const handleAudioSeek = (nextTime: number) => {
    const audio = audioElementRef.current;

    if (!audio) {
      return;
    }

    audio.currentTime = nextTime;
    setAudioCurrentTime(nextTime);
  };

  const handleAudioPlayerToggle = () => {
    const audio = audioElementRef.current;

    if (!audio || !currentAudio) {
      return;
    }

    if (audio.paused) {
      void audio.play().catch((error) => {
        console.error("CipherNet audio resume error", error);
      });
    } else {
      audio.pause();
    }
  };

  const handlePlaybackRateToggle = () => {
    const speeds = [0.5, 1, 1.5, 2];
    if (!currentAudio) {
      return;
    }

    setMessageSpeeds((prev) => {
      const current = prev[currentAudio.id] ?? 1;
      const next = speeds[(speeds.indexOf(current) + 1) % speeds.length];

      return {
        ...prev,
        [currentAudio.id]: next,
      };
    });
  };

  const handleMessageSpeedToggle = (messageId: string) => {
    const speeds = [0.5, 1, 1.5, 2];

    setMessageSpeeds((prev) => {
      const current = prev[messageId] ?? 1;
      const next = speeds[(speeds.indexOf(current) + 1) % speeds.length];

      return {
        ...prev,
        [messageId]: next,
      };
    });
  };

  const handleSendMessage = async (content: string) => {
    if (!chatId) return;

    const optimisticId = `temp-${Date.now()}`;
    const optimisticMessage: Message = {
      id: optimisticId,
      chatId,
      senderId: currentUser.id,
      content,
      type: "text",
      timestamp: new Date(),
      status: "sending",
      sender: currentUser,
    };

    try {
      setIsSendingMessage(true);
      setMessagesError("");
      setMessages((prev) => [...prev, optimisticMessage]);

      if (isGroupChat) {
        throw new Error(
          "End-to-end encrypted text messages are currently supported only in direct chats.",
        );
      }

      if (!otherParticipantId) {
        throw new Error("Unable to resolve the recipient for this chat.");
      }

      const recipientPublicKey =
        recipientPublicKeyRef.current ??
        otherParticipant?.publicKey ??
        (await getUserPublicKey(otherParticipantId));

      if (!recipientPublicKey) {
        throw new Error("Recipient public key is unavailable.");
      }

      recipientPublicKeyRef.current = recipientPublicKey;

      const encryptedPayload = await encryptMessage(content, recipientPublicKey, {
        senderUserId: currentUserId,
      });
      const savedMessage = await sendMessage(chatId, {
        type: "text",
        ...encryptedPayload,
      });
      const confirmedMessage = await mapApiMessageToUiMessage(
        savedMessage,
        currentUserId,
      );

      setMessages((prev) => {
        const withoutOptimistic = prev.filter(
          (message) => message.id !== optimisticId,
        );

        if (
          withoutOptimistic.some(
            (message) => message.id === confirmedMessage.id,
          )
        ) {
          return withoutOptimistic;
        }

        return [...withoutOptimistic, confirmedMessage];
      });
    } catch (error) {
      console.error("CipherNet send message error", error);
      setMessagesError(
        error instanceof Error
          ? error.message
          : "Unable to send message right now.",
      );
      setMessages((prev) =>
        prev.filter((message) => message.id !== optimisticId),
      );
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleDeleteChat = async () => {
    if (!chatId) {
      return;
    }

    const isConfirmed = window.confirm(
      "Are you sure you want to delete this chat?",
    );

    if (!isConfirmed) {
      return;
    }

    try {
      setDeleteError("");
      setIsDeletingChat(true);
      console.log("CipherNet deleting chatId:", chatId);
      await deleteChat(Number(chatId));
      await reloadChats();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("CipherNet delete chat error", error);
      setDeleteError("Unable to delete this chat right now.");
    } finally {
      setIsDeletingChat(false);
    }
  };

  if (isLoadingChats) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <EmptyState
          title="Loading chat"
          description="Fetching conversation details"
        />
      </div>
    );
  }

  if (!chat) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <EmptyState
          title="No chat selected"
          description="Select a conversation from the sidebar to start messaging"
        />
      </div>
    );
  }

  return (
    <div className="flex-1 flex h-full">
      <div className="flex-1 flex flex-col h-full">
        {/* Header */}
        <div className="h-16 border-b border-[rgba(251,191,36,0.1)] bg-[#0f0f0f] px-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            {/* Back button for mobile */}
            {isMobile && (
              <button
                onClick={() => navigate("/")}
                className="p-2 hover:bg-[rgba(251,191,36,0.1)] rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-[#fbbf24]" />
              </button>
            )}

            {!isGroupChat && otherParticipant ? (
              <>
                <UserAvatar user={otherParticipant} size="md" />
                <div>
                  <h3 className="font-medium text-[#e5e5e5]">{chatTitle}</h3>
                  <div>
                    <span
                      className={cn(
                        "text-xs transition-colors",
                        isOtherParticipantTyping
                          ? "text-[#fbbf24]"
                          : "text-[#737373]",
                      )}
                    >
                      {presenceLabel}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] border border-[rgba(251,191,36,0.2)] flex items-center justify-center text-sm font-medium text-[#fbbf24]">
                  {chat ? getChatInitials(chat, currentUser.id) : "G"}
                </div>
                <div>
                  <h3 className="font-medium text-[#e5e5e5]">{chatTitle}</h3>
                  {isGroupChat && (
                    <span className="text-xs text-[#737373]">
                      {chat ? getChatParticipantIds(chat).length : 0} members
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button className="p-2 hover:bg-[rgba(251,191,36,0.1)] rounded-lg transition-colors text-[#737373] hover:text-[#fbbf24]">
              <Phone className="w-5 h-5" />
            </button>
            <button className="p-2 hover:bg-[rgba(251,191,36,0.1)] rounded-lg transition-colors text-[#737373] hover:text-[#fbbf24]">
              <Video className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowInfo(!showInfo)}
              className={cn(
                "p-2 hover:bg-[rgba(251,191,36,0.1)] rounded-lg transition-colors",
                showInfo
                  ? "text-[#fbbf24]"
                  : "text-[#737373] hover:text-[#fbbf24]",
              )}
            >
              <Info className="w-5 h-5" />
            </button>
            <button className="p-2 hover:bg-[rgba(251,191,36,0.1)] rounded-lg transition-colors text-[#737373] hover:text-[#fbbf24]">
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>

        {currentAudio && (
          <AudioPlayerBar
            title={currentAudio.title}
            isPlaying={isAudioPlaying}
            playbackRate={currentPlaybackRate}
            onTogglePlay={handleAudioPlayerToggle}
            onToggleSpeed={handlePlaybackRateToggle}
          />
        )}

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto bg-[#0a0a0a] p-4 pb-32 md:pb-4 space-y-4">
          {messagesError ? (
            <EmptyState
              title="Messages unavailable"
              description={messagesError}
            />
          ) : isLoadingMessages ? (
            <EmptyState
              title="Loading messages"
              description="Fetching secure conversation history"
            />
          ) : messages.length === 0 ? (
            <EmptyState
              title="No messages yet"
              description="Start the conversation by sending a message"
            />
          ) : (
            <>
              {messages.map((message, index) => {
                const prevMessage = index > 0 ? messages[index - 1] : null;
                const isOwn = message.senderId === currentUser.id;
                const showAvatar =
                  !prevMessage ||
                  prevMessage.senderId !== message.senderId ||
                  message.timestamp.getTime() -
                    prevMessage.timestamp.getTime() >
                    60000;

                return (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    isOwn={isOwn}
                    showAvatar={showAvatar}
                    isGrouped={!showAvatar}
                    isAudioActive={currentAudio?.id === message.id}
                    isAudioPlaying={
                      currentAudio?.id === message.id && isAudioPlaying
                    }
                    audioCurrentTime={
                      currentAudio?.id === message.id ? audioCurrentTime : 0
                    }
                    audioDuration={
                      currentAudio?.id === message.id
                        ? audioDuration
                        : message.audioDuration
                    }
                    playbackRate={messageSpeeds[message.id] ?? 1}
                    onVoiceToggle={handleVoicePlaybackToggle}
                    onVoiceSeek={handleAudioSeek}
                    onVoiceSpeedToggle={handleMessageSpeedToggle}
                  />
                );
              })}
              <div ref={bottomRef} />
            </>
          )}
        </div>

        {typingUser && (
          <div className="border-t border-[rgba(251,191,36,0.08)] bg-[#0f0f0f] px-4 py-2">
            <TypingIndicator label={`${typingLabel} is typing...`} />
          </div>
        )}

        {/* Input area */}
        <MessageInput
          onSend={handleSendMessage}
          onTyping={handleTyping}
          onRecordVoice={handleRecordVoiceMessage}
          disabled={isSendingMessage}
        />
      </div>

      {/* Info Panel */}
      {showInfo && (
        <div className="hidden xl:block">
          <ChatInfoPanel
            chat={chat}
            currentUserId={currentUser.id}
            onClose={() => setShowInfo(false)}
            onDelete={handleDeleteChat}
            isDeleting={isDeletingChat}
            error={deleteError}
          />
        </div>
      )}
    </div>
  );
}
