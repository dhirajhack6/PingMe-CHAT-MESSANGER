import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { useCallStore } from '../store/callStore';

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const { receiveMessage, setTyping, setRecording, messageDeleted } = useChatStore();
  const { receiveCall, endCall, setRemoteStream } = useCallStore();

  useEffect(() => {
    if (!token || !user) return;

    // Connect to Socket.IO backend
    const socket = io('http://localhost:5000', {
      auth: { token },
      transports: ['websocket'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Socket connected successfully');
    });

    // Message events
    socket.on('message:received', (message) => {
      receiveMessage(message);
    });

    socket.on('message:deleted', (messageId) => {
      messageDeleted(messageId);
    });

    socket.on('chat:cleared', (chatId) => {
      const activeChatId = useChatStore.getState().selectedChatId;
      if (chatId === activeChatId) {
        useChatStore.setState({ messages: [] });
      }
    });

    socket.on('typing:start', ({ chatId, userId }) => {
      // Find user name or display a placeholder
      setTyping(chatId, userId, true);
    });

    socket.on('typing:stop', ({ chatId, userId }) => {
      setTyping(chatId, userId, false);
    });

    socket.on('recording:start', ({ chatId, userId }) => {
      setRecording(chatId, userId, true);
    });

    socket.on('recording:stop', ({ chatId, userId }) => {
      setRecording(chatId, userId, false);
    });

    // Call signaling events
    socket.on(`call:ringing:${user.id}`, (payload) => {
      receiveCall({
        callId: payload.callId,
        chatId: payload.chatId,
        callerId: payload.callerId,
        callerName: 'Incoming Caller', // Will populate in visual layer
        callerAvatar: '',
        callType: payload.callType,
      });
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    return () => {
      socket.disconnect();
    };
  }, [token, user, receiveMessage, setTyping, setRecording, receiveCall]);

  return socketRef.current;
}
