import React, { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate, useParams } from "react-router";
import { SearchBar } from "../components/messaging/SearchBar";
import { ChatListItem } from "../components/messaging/ChatListItem";
import { UserAvatar } from "../components/messaging/UserAvatar";
import { EmptyState } from "../components/messaging/EmptyState";
import {
  MessageSquare,
  Search,
  Settings,
  Menu,
  X,
  Terminal,
  LogOut,
} from "lucide-react";
import { cn } from "../components/ui/utils";
import { useIsMobile } from "../components/ui/use-mobile";
import { BottomNav } from "../components/ui/BottomNav";
import { getChatTitle } from "../lib/chat";
import { upsertMyPublicKey } from "../../shared/api/e2ee";
import { getMe } from "../../shared/api/user";
import {
  getCurrentUser,
  logout,
  setCurrentUser,
  type AuthUser,
} from "../../shared/lib/auth";
import {
  getChats,
  type ApiChat,
  type ApiChatMessage,
  type ApiChatUser,
} from "../../shared/api/chats";
import {
  decryptStoredTextMessage,
  initializeUserE2EE,
} from "../../shared/lib/e2ee";
import type { Chat, Message, User } from "../types";

function mapApiUserToUiUser(user: ApiChatUser | AuthUser): User {
  const userWithPresence = user as ApiChatUser;

  return {
    id: String(user.id),
    username: user.username,
    displayName: user.display_name,
    publicKey: userWithPresence.public_key ?? undefined,
    status: userWithPresence.is_online ? "online" : "offline",
    lastSeen: userWithPresence.last_seen
      ? new Date(userWithPresence.last_seen)
      : undefined,
  };
}

async function mapApiMessageToUiMessage(
  message: ApiChatMessage,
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
    audioUrl: message.audio_url ?? undefined,
    timestamp: new Date(message.created_at),
    status: "delivered",
    sender: message.sender ? mapApiUserToUiUser(message.sender) : undefined,
  };
}

async function mapApiChatToUiChat(
  chat: ApiChat,
  currentUser: AuthUser,
): Promise<Chat> {
  const rawParticipants = chat.participants?.length
    ? chat.participants
    : chat.participant
      ? [chat.participant]
      : [];

  const participantMap = rawParticipants.reduce<Record<string, User>>(
    (accumulator, participant) => {
      const mappedUser = mapApiUserToUiUser(participant);
      accumulator[mappedUser.id] = mappedUser;
      return accumulator;
    },
    {},
  );

  participantMap[String(currentUser.id)] = mapApiUserToUiUser(currentUser);

  const participantIds = Object.keys(participantMap);
  const otherParticipants = participantIds
    .filter((participantId) => participantId !== String(currentUser.id))
    .map((participantId) => participantMap[participantId])
    .filter(Boolean);
  const isGroupChat = participantIds.length > 2;
  const primaryParticipant = otherParticipants[0];
  const participants = participantIds
    .map((participantId) => participantMap[participantId])
    .filter(Boolean);
  const title = isGroupChat
    ? (chat.name ??
      otherParticipants.map((participant) => participant.displayName).join(", "))
    : (primaryParticipant?.displayName ??
      primaryParticipant?.username ??
      "Unknown user");

  return {
    id: String(chat.id),
    type: isGroupChat ? "group" : "direct",
    isGroup: isGroupChat,
    title,
    name: isGroupChat ? title : undefined,
    participantIds,
    participants,
    unreadCount: chat.unread_count ?? 0,
    isPinned: chat.is_pinned ?? false,
    isMuted: chat.is_muted ?? false,
    lastMessage: chat.last_message
      ? await mapApiMessageToUiMessage(chat.last_message, currentUser.id)
      : undefined,
    participant: primaryParticipant,
    participantMap,
  };
}

export interface MainLayoutOutletContext {
  authUser: AuthUser;
  currentUser: User;
  chats: Chat[];
  selectedChat?: Chat;
  isLoadingChats: boolean;
  reloadChats: () => Promise<void>;
}

export function MainLayout() {
  const isMobile = useIsMobile();
  const location = useLocation();
  const navigate = useNavigate();
  const { chatId } = useParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authUser, setAuthUserState] = useState<AuthUser | null>(
    getCurrentUser(),
  );
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [chats, setChats] = useState<Chat[]>([]);
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [chatsError, setChatsError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadCurrentUser = async () => {
      try {
        const user = await getMe();
        const secureUser = await initializeUserE2EE(user, upsertMyPublicKey);

        if (!isMounted) {
          return;
        }

        setCurrentUser(secureUser);
        setAuthUserState(secureUser);
        setIsLoadingUser(false);
      } catch {
        if (!isMounted) {
          return;
        }

        logout();
      }
    };

    void loadCurrentUser();

    return () => {
      isMounted = false;
    };
  }, []);

  const loadChats = async (currentUser: AuthUser) => {
    try {
      setChatsError("");
      setIsLoadingChats(true);
      const response = await getChats();
      const mappedChats = await Promise.all(
        response.map((chat) => mapApiChatToUiChat(chat, currentUser)),
      );
      setChats(mappedChats);
    } catch (error) {
      console.error("CipherNet chats load error", error);
      setChatsError("Unable to load chats right now.");
      setChats([]);
    } finally {
      setIsLoadingChats(false);
    }
  };

  useEffect(() => {
    if (!authUser) {
      return;
    }

    void loadChats(authUser);
  }, [authUser]);

  if (isLoadingUser || !authUser) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#0a0a0a]">
        <div className="rounded-2xl border border-[rgba(251,191,36,0.15)] bg-[rgba(20,20,20,0.85)] px-6 py-5 text-center shadow-2xl">
          <p className="text-sm font-medium text-[#fbbf24]">
            Loading CipherNet profile...
          </p>
          <p className="mt-2 text-xs text-[#737373]">
            Verifying your secure session
          </p>
        </div>
      </div>
    );
  }

  const currentUser = mapApiUserToUiUser(authUser);
  const selectedChat = chatId
    ? chats.find((chat) => chat.id === chatId)
    : undefined;

  const filteredChats = chats.filter((chat) => {
    if (!searchQuery) return true;

    const searchLower = searchQuery.toLowerCase();

    if (chat.isGroup) {
      return getChatTitle(chat, currentUser.id).toLowerCase().includes(searchLower);
    }

    const otherParticipant = chat.participant ?? chat.participants?.find(
      (participant) => participant.id !== currentUser.id,
    );
    return Boolean(
      otherParticipant?.displayName.toLowerCase().includes(searchLower) ||
      otherParticipant?.username.toLowerCase().includes(searchLower),
    );
  });

  const pinnedChats = filteredChats.filter((chat) => chat.isPinned);
  const regularChats = filteredChats.filter((chat) => !chat.isPinned);
  const isMobileChatListRoute = isMobile && location.pathname === "/";
  const showBottomNav =
    isMobile &&
    (location.pathname === "/" || location.pathname === "/profile");

  const chatListContent = (
    <div className="flex-1 overflow-y-auto">
      {pinnedChats.length > 0 && (
        <>
          <div className="px-4 py-2 text-xs font-medium text-[#737373] uppercase tracking-wider">
            Pinned
          </div>
          {pinnedChats.map((chat) => (
            <ChatListItem
              key={chat.id}
              chat={chat}
              currentUserId={currentUser.id}
              isActive={chat.id === chatId}
              onClick={() => {
                navigate(`/chat/${chat.id}`);
                setSidebarOpen(false);
              }}
            />
          ))}
        </>
      )}

      {regularChats.length > 0 && (
        <>
          {pinnedChats.length > 0 && (
            <div className="px-4 py-2 text-xs font-medium text-[#737373] uppercase tracking-wider">
              All Chats
            </div>
          )}
          {regularChats.map((chat) => (
            <ChatListItem
              key={chat.id}
              chat={chat}
              currentUserId={currentUser.id}
              isActive={chat.id === chatId}
              onClick={() => {
                navigate(`/chat/${chat.id}`);
                setSidebarOpen(false);
              }}
            />
          ))}
        </>
      )}

      {filteredChats.length === 0 && (
        <div className="p-8">
          <EmptyState
            icon={<MessageSquare className="w-8 h-8 text-[#fbbf24]" />}
            title={isLoadingChats ? "Loading conversations" : "No conversations"}
            description={
              isLoadingChats
                ? "Fetching your CipherNet chats"
                : searchQuery
                  ? "No chats match your search"
                  : chatsError || "Start a new conversation"
            }
          />
        </div>
      )}
    </div>
  );

  if (isMobileChatListRoute) {
    return (
      <div
        className={cn(
          "h-screen box-border flex flex-col bg-[#0a0a0a]",
          showBottomNav && "pb-24",
        )}
      >
        <div className="border-b border-[rgba(251,191,36,0.1)] bg-[#0f0f0f] p-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[rgba(251,191,36,0.1)] border border-[rgba(251,191,36,0.3)] flex items-center justify-center">
              <Terminal className="w-4 h-4 text-[#fbbf24]" />
            </div>
            <h1 className="text-lg font-bold text-[#fbbf24]">CIPHERNET</h1>
          </div>

          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search chats..."
            className="mt-3"
          />
        </div>

        {chatListContent}
        {showBottomNav && <BottomNav />}
      </div>
    );
  }

  if (isMobile) {
    return (
      <div
        className={cn(
          "h-screen box-border flex flex-col bg-[#0a0a0a]",
          showBottomNav && "pb-24",
        )}
      >
        <Outlet
          context={
            {
              authUser,
              currentUser,
              chats,
              selectedChat,
              isLoadingChats,
              reloadChats: () => loadChats(authUser),
            } satisfies MainLayoutOutletContext
          }
        />
        {showBottomNav && <BottomNav />}
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-[#0a0a0a] overflow-hidden">
      {/* Sidebar */}
      <div
        className={cn(
          "flex flex-col bg-[#0f0f0f] border-r border-[rgba(251,191,36,0.1)]",
          "w-full lg:w-80 xl:w-96",
          "absolute lg:relative inset-y-0 left-0 z-50",
          "transform transition-transform duration-300 ease-in-out",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        {/* Sidebar Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[rgba(251,191,36,0.1)] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[rgba(251,191,36,0.1)] border border-[rgba(251,191,36,0.3)] flex items-center justify-center">
              <Terminal className="w-4 h-4 text-[#fbbf24]" />
            </div>
            <h1 className="text-lg font-bold text-[#fbbf24]">CIPHERNET</h1>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 hover:bg-[rgba(251,191,36,0.1)] rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-[#fbbf24]" />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-[rgba(251,191,36,0.1)]">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search conversations..."
          />
        </div>

        {chatListContent}

        {/* User Profile Footer */}
        <div className="border-t border-[rgba(251,191,36,0.1)] p-4 flex items-center gap-3">
          <button
            onClick={() => {
              navigate("/profile");
              setSidebarOpen(false);
            }}
            className="flex items-center gap-3 flex-1 hover:bg-[rgba(251,191,36,0.05)] p-2 rounded-lg transition-colors"
          >
            <UserAvatar user={currentUser} size="md" showStatus />
            <div className="flex-1 text-left">
              <h4 className="font-medium text-[#e5e5e5] text-sm truncate">
                {currentUser.displayName}
              </h4>
              <p className="text-xs text-[#737373] truncate">
                @{currentUser.username}
              </p>
            </div>
          </button>

          <button
            onClick={() => {
              navigate("/search");
              setSidebarOpen(false);
            }}
            className="p-2.5 hover:bg-[rgba(251,191,36,0.1)] rounded-lg transition-colors text-[#737373] hover:text-[#fbbf24]"
            title="Search users"
          >
            <Search className="w-5 h-5" />
          </button>

          <button
            onClick={() => logout()}
            className="p-2.5 hover:bg-[rgba(239,68,68,0.1)] rounded-lg transition-colors text-[#737373] hover:text-[#ef4444]"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>

          <button
            onClick={() => {
              navigate("/profile");
              setSidebarOpen(false);
            }}
            className="p-2.5 hover:bg-[rgba(251,191,36,0.1)] rounded-lg transition-colors text-[#737373] hover:text-[#fbbf24]"
            title="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header with menu button */}
        {!chatId && (
          <div className="lg:hidden h-16 border-b border-[rgba(251,191,36,0.1)] bg-[#0f0f0f] px-4 flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 hover:bg-[rgba(251,191,36,0.1)] rounded-lg transition-colors"
            >
              <Menu className="w-5 h-5 text-[#fbbf24]" />
            </button>
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-[#fbbf24]" />
              <h1 className="text-lg font-bold text-[#fbbf24]">CIPHERNET</h1>
            </div>
          </div>
        )}

        <Outlet
          context={
            {
              authUser,
              currentUser,
              chats,
              selectedChat,
              isLoadingChats,
              reloadChats: () => loadChats(authUser),
            } satisfies MainLayoutOutletContext
          }
        />

        {!chatId && (
          <div className="hidden lg:flex flex-1 items-center justify-center">
            <EmptyState
              icon={<MessageSquare className="w-12 h-12 text-[#fbbf24]" />}
              title="CipherNet Messaging Terminal"
              description="Select a conversation from the sidebar or search for users to start chatting"
            />
          </div>
        )}
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
