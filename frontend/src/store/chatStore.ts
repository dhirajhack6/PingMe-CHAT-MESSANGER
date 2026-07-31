import { create } from 'zustand';
import api from '../services/api';

interface Message {
  _id: string;
  chat: string;
  sender: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string;
    verifiedBadge?: boolean;
  };
  content: string;
  type: 'text' | 'image' | 'video' | 'audio' | 'voice' | 'file' | 'poll' | 'location' | 'call';
  attachments?: any[];
  poll?: any;
  location?: any;
  reactions?: any[];
  replyTo?: any;
  forwarded?: boolean;
  edited?: boolean;
  createdAt: string;
  isTemp?: boolean;
}

interface Chat {
  _id: string;
  type: 'dm' | 'group' | 'channel' | 'broadcast' | 'community_channel';
  name?: string;
  avatar?: string;
  description?: string;
  participants: any[];
  inviteCode?: string;
  updatedAt: string;
  slowMode: number;
}

interface ChatState {
  chats: Chat[];
  selectedChatId: string | null;
  messages: Message[];
  loadingChats: boolean;
  loadingMessages: boolean;
  typingUsers: Record<string, string[]>; // chatId -> list of usernames typing
  recordingUsers: Record<string, string[]>; // chatId -> list of usernames recording
  fetchChats: () => Promise<void>;
  selectChat: (chatId: string) => Promise<void>;
  sendMessage: (chatId: string, payload: Partial<Message>) => Promise<void>;
  receiveMessage: (message: Message) => void;
  deleteMessage: (messageId: string, mode: 'everyone' | 'me') => Promise<void>;
  messageDeleted: (messageId: string) => void;
  editMessage: (messageId: string, content: string) => Promise<void>;
  addReaction: (messageId: string, emoji: string) => Promise<void>;
  removeReaction: (messageId: string, emoji: string) => Promise<void>;
  setTyping: (chatId: string, username: string, isTyping: boolean) => void;
  setRecording: (chatId: string, username: string, isRecording: boolean) => void;
  createGroupChat: (name: string, type: string, description?: string) => Promise<Chat | null>;
  createDMChat: (recipientId: string) => Promise<Chat | null>;
  clearChat: (chatId: string) => Promise<boolean>;
  deleteChat: (chatId: string) => Promise<boolean>;
}

export const useChatStore = create<ChatState>((set, get) => ({
  chats: [],
  selectedChatId: null,
  messages: [],
  loadingChats: false,
  loadingMessages: false,
  typingUsers: {},
  recordingUsers: {},

  fetchChats: async () => {
    set({ loadingChats: true });
    try {
      const res = await api.get('/chats');
      set({ chats: res.data.chats, loadingChats: false });
    } catch (err) {
      set({ loadingChats: false });
    }
  },

  selectChat: async (chatId) => {
    set({ selectedChatId: chatId, loadingMessages: true, messages: [] });
    try {
      const res = await api.get(`/messages/${chatId}`);
      set({ messages: res.data.messages.reverse(), loadingMessages: false });
    } catch (err) {
      set({ loadingMessages: false });
    }
  },

  sendMessage: async (chatId, payload) => {
    const activeMessages = get().messages;
    const currentUser = useAuthStore.getState().user;

    // Optimistic Update: Create a temporary message layout
    const tempId = 'temp-' + Date.now();
    const tempMessage: Message = {
      _id: tempId,
      chat: chatId,
      sender: {
        _id: currentUser?.id || '',
        username: currentUser?.username || '',
        displayName: currentUser?.displayName || '',
        avatar: currentUser?.avatar || '',
        verifiedBadge: currentUser?.verifiedBadge || false,
      },
      content: payload.content || '',
      type: payload.type || 'text',
      attachments: payload.attachments,
      poll: payload.poll,
      location: payload.location,
      replyTo: payload.replyTo,
      createdAt: new Date().toISOString(),
      isTemp: true,
    };

    set({ messages: [...activeMessages, tempMessage] });

    try {
      const res = await api.post('/messages', {
        chatId,
        ...payload,
      });

      // Replace temp message with server message
      const savedMsg = res.data.message;
      set((state) => ({
        messages: state.messages.map((m) => (m._id === tempId ? savedMsg : m)),
      }));

      // Update chats list timestamp
      set((state) => ({
        chats: state.chats.map((c) =>
          c._id === chatId ? { ...c, updatedAt: savedMsg.createdAt } : c
        ),
      }));

    } catch (err) {
      // Remove optimistic message if call failed
      set((state) => ({
        messages: state.messages.filter((m) => m._id !== tempId),
      }));
    }
  },

  receiveMessage: (message) => {
    const selectedChatId = get().selectedChatId;
    if (message.chat === selectedChatId) {
      // Avoid duplicate messaging
      if (!get().messages.some((m) => m._id === message._id)) {
        set((state) => ({ messages: [...state.messages, message] }));
      }
    }

    // Bump chat updated timestamp in the sidebar
    set((state) => ({
      chats: state.chats.map((c) =>
        c._id === message.chat ? { ...c, updatedAt: message.createdAt } : c
      ),
    }));
  },

  deleteMessage: async (messageId, mode) => {
    try {
      const res = await api.delete(`/messages/${messageId}`, { data: { mode } });
      const updatedMsg = res.data.message;

      if (mode === 'everyone') {
        set((state) => ({
          messages: state.messages.map((m) => (m._id === messageId ? updatedMsg : m)),
        }));
      } else {
        // deleted just for me, remove from view
        set((state) => ({
          messages: state.messages.filter((m) => m._id !== messageId),
        }));
      }
    } catch (err: any) {
      console.error('deleteMessage error details:', err.response?.data || err);
    }
  },

  messageDeleted: (messageId) => {
    set((state) => ({
      messages: state.messages.map((m) =>
        m._id === messageId
          ? {
              ...m,
              content: 'This message was deleted.',
              attachments: [],
              poll: null,
              location: null,
            }
          : m
      ),
    }));
  },

  editMessage: async (messageId, content) => {
    try {
      const res = await api.post(`/messages/${messageId}/react`, { content }); // Or make custom edit route
      // For editing messages, we'll map to standard edits in messages list
      set((state) => ({
        messages: state.messages.map((m) =>
          m._id === messageId ? { ...m, content, edited: true } : m
        ),
      }));
    } catch (err) {
      // Error handling
    }
  },

  addReaction: async (messageId, emoji) => {
    try {
      const res = await api.post(`/messages/${messageId}/react`, { emoji });
      const updated = res.data.message;
      set((state) => ({
        messages: state.messages.map((m) => (m._id === messageId ? updated : m)),
      }));
    } catch (err) {
      // Handle err
    }
  },

  removeReaction: async (messageId, emoji) => {
    try {
      const res = await api.post(`/messages/${messageId}/unreact`, { emoji });
      const updated = res.data.message;
      set((state) => ({
        messages: state.messages.map((m) => (m._id === messageId ? updated : m)),
      }));
    } catch (err) {
      // Handle err
    }
  },

  setTyping: (chatId, username, isTyping) => {
    set((state) => {
      const current = state.typingUsers[chatId] || [];
      const updated = isTyping
        ? [...new Set([...current, username])]
        : current.filter((u) => u !== username);
      return {
        typingUsers: { ...state.typingUsers, [chatId]: updated },
      };
    });
  },

  setRecording: (chatId, username, isRecording) => {
    set((state) => {
      const current = state.recordingUsers[chatId] || [];
      const updated = isRecording
        ? [...new Set([...current, username])]
        : current.filter((u) => u !== username);
      return {
        recordingUsers: { ...state.recordingUsers, [chatId]: updated },
      };
    });
  },

  createGroupChat: async (name, type, description) => {
    try {
      const res = await api.post('/chats', { name, type, description });
      const newChat = res.data.chat;
      set((state) => ({ chats: [newChat, ...state.chats] }));
      return newChat;
    } catch (err) {
      return null;
    }
  },

  createDMChat: async (recipientId) => {
    try {
      const res = await api.post('/chats', { type: 'dm', recipientId });
      const newChat = res.data.chat;
      // If chat already in list, don't duplicate
      if (!get().chats.some((c) => c._id === newChat._id)) {
        set((state) => ({ chats: [newChat, ...state.chats] }));
      }
      return newChat;
    } catch (err) {
      return null;
    }
  },

  clearChat: async (chatId) => {
    try {
      await api.delete(`/chats/${chatId}/clear`);
      set({ messages: [] });
      return true;
    } catch (err: any) {
      console.error('clearChat error details:', err.response?.data || err);
      return false;
    }
  },

  deleteChat: async (chatId) => {
    try {
      await api.delete(`/chats/${chatId}`);
      set((state) => ({
        chats: state.chats.filter((c) => c._id !== chatId),
        selectedChatId: state.selectedChatId === chatId ? null : state.selectedChatId,
        messages: state.selectedChatId === chatId ? [] : state.messages,
      }));
      return true;
    } catch (err: any) {
      console.error('deleteChat error details:', err.response?.data || err);
      return false;
    }
  },
}));

// Circular reference helper for Zustand optimistic states
import { useAuthStore } from './authStore';
