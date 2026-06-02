import { User, Message, Chat } from "../types";

// Mock users
export const mockUsers: User[] = [
  {
    id: "user-1",
    username: "agent_nova",
    displayName: "Agent Nova",
    status: "online",
    bio: "CipherNet Field Operative",
  },
  {
    id: "user-2",
    username: "cipher_zero",
    displayName: "Cipher Zero",
    status: "online",
    bio: "Network Security Specialist",
  },
  {
    id: "user-3",
    username: "phoenix_tech",
    displayName: "Phoenix Tech",
    status: "away",
    lastSeen: new Date(Date.now() - 1000 * 60 * 15),
    bio: "Systems Engineer",
  },
  {
    id: "user-4",
    username: "shadow_ops",
    displayName: "Shadow Ops",
    status: "offline",
    lastSeen: new Date(Date.now() - 1000 * 60 * 60 * 2),
    bio: "Tactical Operations",
  },
  {
    id: "user-5",
    username: "vortex_prime",
    displayName: "Vortex Prime",
    status: "online",
    bio: "Data Analyst",
  },
  {
    id: "user-6",
    username: "echo_station",
    displayName: "Echo Station",
    status: "offline",
    lastSeen: new Date(Date.now() - 1000 * 60 * 60 * 24),
    bio: "Communications Hub",
  },
  {
    id: "user-7",
    username: "nexus_one",
    displayName: "Nexus One",
    status: "online",
    bio: "Command Center",
  },
];

// Mock messages
export const mockMessages: Record<string, Message[]> = {
  "chat-1": [
    {
      id: "msg-1",
      chatId: "chat-1",
      senderId: "user-1",
      content: "Mission briefing at 1600 hours. All operatives required.",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
      status: "read",
    },
    {
      id: "msg-2",
      chatId: "chat-1",
      senderId: "current-user",
      content: "Acknowledged. Will be there.",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 1.5),
      status: "read",
    },
    {
      id: "msg-3",
      chatId: "chat-1",
      senderId: "user-1",
      content: "Good. Bring the intel files from the last operation.",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 1),
      status: "read",
    },
    {
      id: "msg-4",
      chatId: "chat-1",
      senderId: "current-user",
      content: "Files are encrypted and ready for transfer.",
      timestamp: new Date(Date.now() - 1000 * 60 * 45),
      status: "read",
    },
    {
      id: "msg-5",
      chatId: "chat-1",
      senderId: "user-1",
      content: "Perfect. See you at the briefing.",
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      status: "delivered",
    },
  ],
  "chat-2": [
    {
      id: "msg-6",
      chatId: "chat-2",
      senderId: "user-2",
      content: "The firewall breach has been contained.",
      timestamp: new Date(Date.now() - 1000 * 60 * 20),
      status: "read",
    },
    {
      id: "msg-7",
      chatId: "chat-2",
      senderId: "current-user",
      content: "How did they get through the perimeter?",
      timestamp: new Date(Date.now() - 1000 * 60 * 15),
      status: "read",
    },
    {
      id: "msg-8",
      chatId: "chat-2",
      senderId: "user-2",
      content: "Zero-day exploit in the legacy system. Patching now.",
      timestamp: new Date(Date.now() - 1000 * 60 * 10),
      status: "read",
    },
    {
      id: "msg-9",
      chatId: "chat-2",
      senderId: "current-user",
      content: "Do we know the origin of the attack?",
      timestamp: new Date(Date.now() - 1000 * 60 * 5),
      status: "delivered",
    },
  ],
  "chat-3": [
    {
      id: "msg-10",
      chatId: "chat-3",
      senderId: "current-user",
      content: "Status update on the server migration?",
      timestamp: new Date(Date.now() - 1000 * 60 * 60),
      status: "read",
    },
    {
      id: "msg-11",
      chatId: "chat-3",
      senderId: "user-3",
      content: "85% complete. Should be done by end of day.",
      timestamp: new Date(Date.now() - 1000 * 60 * 45),
      status: "delivered",
    },
  ],
  "chat-4": [
    {
      id: "msg-12",
      chatId: "chat-4",
      senderId: "user-4",
      content: "Package delivered to checkpoint Alpha.",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3),
      status: "read",
    },
    {
      id: "msg-13",
      chatId: "chat-4",
      senderId: "current-user",
      content: "Confirmed. Proceed to extraction point.",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2.5),
      status: "read",
    },
  ],
  "chat-5": [
    {
      id: "msg-14",
      chatId: "chat-5",
      senderId: "user-5",
      content: "Data analysis complete. Sending report now.",
      timestamp: new Date(Date.now() - 1000 * 60 * 120),
      status: "read",
    },
  ],
};

// Mock chats
export const mockChats: Chat[] = [
  {
    id: "chat-1",
    type: "direct",
    isGroup: false,
    title: "Agent Nova",
    participantIds: ["current-user", "user-1"],
    lastMessage: mockMessages["chat-1"][mockMessages["chat-1"].length - 1],
    unreadCount: 0,
    isPinned: true,
    isMuted: false,
  },
  {
    id: "chat-2",
    type: "direct",
    isGroup: false,
    title: "Cipher Zero",
    participantIds: ["current-user", "user-2"],
    lastMessage: mockMessages["chat-2"][mockMessages["chat-2"].length - 1],
    unreadCount: 1,
    isPinned: false,
    isMuted: false,
  },
  {
    id: "chat-3",
    type: "direct",
    isGroup: false,
    title: "Phoenix Tech",
    participantIds: ["current-user", "user-3"],
    lastMessage: mockMessages["chat-3"][mockMessages["chat-3"].length - 1],
    unreadCount: 0,
    isPinned: false,
    isMuted: false,
  },
  {
    id: "chat-4",
    type: "direct",
    isGroup: false,
    title: "Shadow Ops",
    participantIds: ["current-user", "user-4"],
    lastMessage: mockMessages["chat-4"][mockMessages["chat-4"].length - 1],
    unreadCount: 0,
    isPinned: false,
    isMuted: false,
  },
  {
    id: "chat-5",
    type: "direct",
    isGroup: false,
    title: "Vortex Prime",
    participantIds: ["current-user", "user-5"],
    lastMessage: mockMessages["chat-5"][mockMessages["chat-5"].length - 1],
    unreadCount: 0,
    isPinned: false,
    isMuted: false,
  },
  {
    id: "chat-6",
    type: "group",
    isGroup: true,
    name: "Alpha Team",
    title: "Alpha Team",
    participantIds: ["current-user", "user-1", "user-2", "user-5"],
    unreadCount: 3,
    isPinned: true,
    isMuted: false,
  },
  {
    id: "chat-7",
    type: "group",
    isGroup: true,
    name: "Operations Command",
    title: "Operations Command",
    participantIds: ["current-user", "user-1", "user-4", "user-7"],
    unreadCount: 0,
    isPinned: false,
    isMuted: true,
  },
];

// Current user
export const currentUser: User = {
  id: "current-user",
  username: "terminal_user",
  displayName: "Terminal User",
  status: "online",
  bio: "CipherNet Operator",
};

// Helper function to get user by id
export const getUserById = (id: string): User | undefined => {
  if (id === "current-user") return currentUser;
  return mockUsers.find((user) => user.id === id);
};

// Helper function to get other participant in direct chat
export const getOtherParticipant = (
  chat: Chat,
  currentUserId: string,
): User | undefined => {
  if (chat.isGroup) return undefined;
  const otherUserId = chat.participantIds.find((id) => id !== currentUserId);
  return otherUserId ? getUserById(otherUserId) : undefined;
};

// Helper function to format time
export const formatTime = (date: Date): string => {
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  if (diff < 1000 * 60) {
    return "Just now";
  } else if (diff < 1000 * 60 * 60) {
    const minutes = Math.floor(diff / (1000 * 60));
    return `${minutes}m ago`;
  } else if (diff < 1000 * 60 * 60 * 24) {
    const hours = Math.floor(diff / (1000 * 60 * 60));
    return `${hours}h ago`;
  } else {
    return date.toLocaleDateString();
  }
};

// Helper function to format message time
export const formatMessageTime = (date: Date): string => {
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};
