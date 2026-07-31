import { useEffect, useRef, useState } from 'react';
import { useChatStore } from '../store/chatStore';
import { useAuthStore } from '../store/authStore';
import { useCallStore } from '../store/callStore';
import { Phone, Video, Trash2, Reply, Smile, CheckCheck, FileText, MapPin, Sparkles, Eraser } from 'lucide-react';
import MessageInput from './MessageInput';

export default function ChatWindow({
  socket,
  onOpenSettings,
  onOpenSummary,
}: {
  socket: any;
  onOpenSettings: () => void;
  onOpenSummary: () => void;
}) {
  const user = useAuthStore((state) => state.user);
  const {
    selectedChatId,
    messages,
    chats,
    typingUsers,
    recordingUsers,
    deleteMessage,
    clearChat,
    addReaction,
    removeReaction,
  } = useChatStore();
  
  const { initiateCall } = useCallStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [reactionMenuMsgId, setReactionMenuMsgId] = useState<string | null>(null);
  const [deleteMenuMsgId, setDeleteMenuMsgId] = useState<string | null>(null);

  // Auto-scroll to bottom on message updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers, recordingUsers]);

  if (!selectedChatId) {
    return (
      <div className="flex-1 h-full flex flex-col items-center justify-center text-slate-400 glass-panel">
        <Sparkles size={48} className="text-purple-500/30 animate-bounce mb-3" />
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          No Active Conversation Selected
        </h3>
        <p className="text-xs text-slate-500 mt-1 max-w-xs text-center">
          Choose a user from the sidebar search or create a new group chat to begin messaging.
        </p>
      </div>
    );
  }

  const activeChat = chats.find((c) => c._id === selectedChatId);

  const getChatName = () => {
    if (!activeChat) return 'Chat';
    if (activeChat.type === 'dm') {
      const recipient = activeChat.participants.find((p: any) => p.user._id !== user?.id);
      return recipient?.user?.displayName || 'Direct Message';
    }
    return activeChat.name || 'Group Chat';
  };

  const getRecipientUser = () => {
    if (!activeChat || activeChat.type !== 'dm') return null;
    const p = activeChat.participants.find((x: any) => x.user._id !== user?.id);
    return p ? p.user : null;
  };

  const handlePhoneCall = () => {
    const recipient = getRecipientUser();
    if (!recipient) return;
    initiateCall(selectedChatId, recipient._id, recipient.displayName, recipient.avatar || '', 'voice');
    if (socket) {
      socket.emit('call:initiate', {
        targetUserId: recipient._id,
        chatId: selectedChatId,
        callId: 'temp',
        callType: 'voice',
      });
    }
  };

  const handleVideoCall = () => {
    const recipient = getRecipientUser();
    if (!recipient) return;
    initiateCall(selectedChatId, recipient._id, recipient.displayName, recipient.avatar || '', 'video');
    if (socket) {
      socket.emit('call:initiate', {
        targetUserId: recipient._id,
        chatId: selectedChatId,
        callId: 'temp',
        callType: 'video',
      });
    }
  };

  const triggerReaction = async (messageId: string, emoji: string) => {
    await addReaction(messageId, emoji);
    setReactionMenuMsgId(null);
  };

  const handleClearChat = async () => {
    if (!selectedChatId) return;
    if (!window.confirm('Are you sure you want to permanently clear all messages in this chat?')) return;
    const success = await clearChat(selectedChatId);
    if (success) {
      if (socket) {
        socket.emit('chat:clear', { chatId: selectedChatId });
      }
    } else {
      alert('Failed to clear chat.');
    }
  };

  const handleDeleteMessage = async (messageId: string, mode: 'everyone' | 'me') => {
    await deleteMessage(messageId, mode);
    if (socket && mode === 'everyone') {
      socket.emit('message:delete', { chatId: selectedChatId, messageId });
    }
    setDeleteMenuMsgId(null);
  };

  const activeTypers = typingUsers[selectedChatId] || [];
  const activeRecorders = recordingUsers[selectedChatId] || [];

  return (
    <div className="flex-1 h-full flex flex-col glass-panel relative min-w-0">
      {/* Chat Window Header */}
      <div className="p-4 border-b border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between z-10">
        <div className="flex items-center space-x-3 cursor-pointer" onClick={onOpenSettings}>
          <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-600">
            {getChatName().substring(0, 2).toUpperCase()}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white">
              {getChatName()}
            </h3>
            <p className="text-[10px] text-green-500 font-medium">
              {activeChat?.type === 'dm' ? 'Online' : `${activeChat?.participants?.length || 0} participants`}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {activeChat?.type === 'dm' && (
            <>
              <button
                onClick={handlePhoneCall}
                className="w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-300 flex items-center justify-center transition cursor-pointer"
              >
                <Phone size={16} />
              </button>
              <button
                onClick={handleVideoCall}
                className="w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-300 flex items-center justify-center transition cursor-pointer"
              >
                <Video size={16} />
              </button>
            </>
          )}
          <button
            onClick={handleClearChat}
            className="w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/50 text-orange-600 dark:text-orange-400 flex items-center justify-center transition cursor-pointer"
            title="Clear Chat History"
          >
            <Eraser size={16} />
          </button>
          <button
            onClick={onOpenSummary}
            className="w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/50 text-purple-600 dark:text-purple-400 flex items-center justify-center transition cursor-pointer text-xs font-semibold"
          >
            AI Summary
          </button>
        </div>
      </div>

      {/* Messages Scroll pane */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isMe = msg.sender._id === user?.id;
          return (
            <div
              key={msg._id}
              className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group relative`}
            >
              {/* Message Hover Actions */}
              {!msg.deletedForEveryone && (
                <div
                  className={`absolute top-0 opacity-0 group-hover:opacity-100 transition duration-150 z-20 flex space-x-1 p-1 bg-white dark:bg-slate-900 rounded-lg shadow-md border dark:border-slate-800 ${
                    isMe ? '-left-20' : '-right-20'
                  }`}
                >
                  <button
                    onClick={() => {
                      setReactionMenuMsgId(reactionMenuMsgId === msg._id ? null : msg._id);
                      setDeleteMenuMsgId(null);
                    }}
                    className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 rounded cursor-pointer"
                  >
                    <Smile size={14} />
                  </button>
                  <button
                    onClick={() => {
                      setDeleteMenuMsgId(deleteMenuMsgId === msg._id ? null : msg._id);
                      setReactionMenuMsgId(null);
                    }}
                    className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-red-500 rounded cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}

              {/* Reaction Menu */}
              {reactionMenuMsgId === msg._id && (
                <div className="absolute top-8 z-30 flex space-x-1 p-1 bg-white dark:bg-slate-900 rounded-lg shadow-lg border">
                  {['👍', '❤️', '😂', '😮', '😢', '🙏'].map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => triggerReaction(msg._id, emoji)}
                      className="hover:scale-125 transition px-1 text-sm cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              {/* Delete Menu */}
              {deleteMenuMsgId === msg._id && (
                <div
                  className={`absolute top-8 z-30 flex flex-col p-1.5 bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-xl shadow-lg w-36 text-[10px] font-semibold text-slate-750 dark:text-slate-200 ${
                    isMe ? 'right-0' : 'left-0'
                  }`}
                >
                  <button
                    onClick={() => handleDeleteMessage(msg._id, 'me')}
                    className="w-full text-left px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded flex items-center space-x-1.5 cursor-pointer text-slate-700 dark:text-slate-300"
                  >
                    Delete for me
                  </button>
                  {isMe && (
                    <button
                      onClick={() => handleDeleteMessage(msg._id, 'everyone')}
                      className="w-full text-left px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded flex items-center space-x-1.5 cursor-pointer text-red-500 hover:text-red-600"
                    >
                      Delete for everyone
                    </button>
                  )}
                  <button
                    onClick={() => setDeleteMenuMsgId(null)}
                    className="w-full text-left px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded flex items-center space-x-1.5 cursor-pointer text-slate-400"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {/* Sender Name if not DM */}
              {!isMe && activeChat?.type !== 'dm' && (
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mb-1 px-1">
                  {msg.sender.displayName}
                </span>
              )}

              {/* Main message bubble */}
              <div
                className={`max-w-[70%] p-3 rounded-2xl text-xs relative ${
                  isMe
                    ? 'bg-purple-600 text-white rounded-tr-none'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none'
                }`}
              >
                {/* Media Attachment */}
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="mb-2 rounded-xl overflow-hidden max-w-full">
                    {msg.attachments.map((file: any, idx: number) => {
                      if (file.mimeType.startsWith('image/')) {
                        return (
                          <img
                            key={idx}
                            src={file.url}
                            alt="Attachment"
                            className="max-h-60 w-auto rounded-xl object-cover cursor-pointer hover:opacity-90 transition"
                          />
                        );
                      }
                      return (
                        <a
                          key={idx}
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center space-x-2 p-2 bg-slate-500/10 dark:bg-slate-500/20 rounded-lg text-slate-600 dark:text-slate-200"
                        >
                          <FileText size={16} />
                          <span className="truncate w-36">{file.name}</span>
                        </a>
                      );
                    })}
                  </div>
                )}

                {/* Location Sharing */}
                {msg.location && msg.location.latitude && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${msg.location.latitude},${msg.location.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center space-x-2 p-2 mb-2 bg-slate-500/10 rounded-xl hover:bg-slate-500/20 text-purple-600 dark:text-purple-400"
                  >
                    <MapPin size={16} />
                    <span>View Shared Location</span>
                  </a>
                )}

                {/* Message text block */}
                <p className="leading-relaxed whitespace-pre-wrap select-text">{msg.content}</p>

                {/* Reactions row */}
                {msg.reactions && msg.reactions.length > 0 && (
                  <div className="absolute -bottom-2.5 right-2 flex space-x-1 bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-full px-1.5 py-0.5 shadow-sm">
                    {msg.reactions.map((r, idx) => (
                      <span key={idx} className="text-[10px] cursor-pointer hover:scale-110">
                        {r.emoji} <span className="text-[8px] text-slate-500">{r.users.length}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Timestamp and Receipt indicators */}
              <div className="flex items-center space-x-1 mt-1 text-[9px] text-slate-500 dark:text-slate-400 px-1">
                <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                {isMe && <CheckCheck size={10} className="text-purple-500" />}
              </div>
            </div>
          );
        })}

        {/* Typer/Recorder status indicators */}
        {activeTypers.length > 0 && (
          <div className="flex items-center space-x-1.5 text-[10px] text-slate-500 dark:text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-ping" />
            <span>Someone is typing...</span>
          </div>
        )}
        {activeRecorders.length > 0 && (
          <div className="flex items-center space-x-1.5 text-[10px] text-slate-500 dark:text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
            <span>Someone is recording voice note...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Message Input Box */}
      <MessageInput socket={socket} chatId={selectedChatId} />
    </div>
  );
}
