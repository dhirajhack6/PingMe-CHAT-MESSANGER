import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { useThemeStore } from '../store/themeStore';
import { Search, Plus, LogOut, Sun, Moon, Sparkles, MessageSquare, Compass, Settings, AlertCircle } from 'lucide-react';
import api from '../services/api';

export default function Sidebar({
  onOpenProfile,
  onOpenCreateChat,
}: {
  onOpenProfile: () => void;
  onOpenCreateChat: () => void;
}) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { chats, fetchChats, selectChat, selectedChatId } = useChatStore();
  const { theme, setTheme } = useThemeStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [userSearchResults, setUserSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  // Handle live query searching
  useEffect(() => {
    if (!searchQuery.trim()) {
      setUserSearchResults([]);
      setSearching(false);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.get(`/users/search?q=${searchQuery}`);
        setUserSearchResults(res.data.users);
      } catch (err) {
        // error searching
      } finally {
        setSearching(false);
      }
    }, 4000); // 4s delay or debounced

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const [startingDM, setStartingDM] = useState(false);

  const handleStartDM = async (recipientId: string) => {
    if (startingDM) return;
    setStartingDM(true);
    try {
      const chat = await useChatStore.getState().createDMChat(recipientId);
      if (chat) {
        selectChat(chat._id);
        setSearchQuery('');
      }
    } finally {
      setStartingDM(false);
    }
  };

  const getChatLabel = (chat: any) => {
    if (chat.type === 'dm') {
      const recipient = chat.participants.find((p: any) => p.user._id !== user?.id);
      return recipient?.user?.displayName || 'Direct Message';
    }
    return chat.name || 'Group Chat';
  };

  const getChatAvatar = (chat: any) => {
    if (chat.type === 'dm') {
      const recipient = chat.participants.find((p: any) => p.user._id !== user?.id);
      return recipient?.user?.avatar || '';
    }
    return chat.avatar || '';
  };

  const getChatPresence = (chat: any) => {
    if (chat.type === 'dm') {
      const recipient = chat.participants.find((p: any) => p.user._id !== user?.id);
      return recipient?.user?.onlineStatus || 'offline';
    }
    return 'offline';
  };

  return (
    <div className="w-80 h-full border-r border-slate-200/50 dark:border-slate-800/50 flex flex-col glass-panel select-none">
      {/* Sidebar Header */}
      <div className="p-4 flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50">
        <div className="flex items-center space-x-3">
          <div
            className="w-10 h-10 rounded-xl bg-purple-500 flex items-center justify-center text-white font-bold cursor-pointer hover:opacity-80 transition relative"
            onClick={onOpenProfile}
          >
            {user?.avatar ? (
              <img src={user.avatar} alt="avatar" className="w-full h-full rounded-xl object-cover" />
            ) : (
              user?.displayName.substring(0, 2).toUpperCase()
            )}
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 border-2 border-white dark:border-slate-900" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-slate-800 dark:text-white truncate w-32">
              {user?.displayName}
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate w-32">
              {user?.customStatus || `@${user?.username}`}
            </p>
          </div>
        </div>

        <button
          onClick={onOpenCreateChat}
          className="w-8 h-8 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center transition cursor-pointer"
        >
          <Plus size={18} />
        </button>
      </div>

      {/* Search Input */}
      <div className="p-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats or find users..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl glass-input focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-800 dark:text-white"
          />
        </div>
      </div>

      {/* Main chat list list */}
      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        {searchQuery ? (
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">
              User Results
            </p>
            {searching ? (
              <p className="text-xs text-slate-500 text-center py-4">Searching users...</p>
            ) : userSearchResults.length > 0 ? (
              userSearchResults.map((u) => (
                <div
                  key={u._id}
                  onClick={() => handleStartDM(u._id)}
                  className="flex items-center space-x-3 p-3 rounded-xl hover:bg-purple-500/10 cursor-pointer transition"
                >
                  <div className="w-9 h-9 rounded-xl bg-purple-200 text-purple-700 flex items-center justify-center font-bold">
                    {u.avatar ? (
                      <img src={u.avatar} alt="avatar" className="w-full h-full rounded-xl object-cover" />
                    ) : (
                      u.displayName.substring(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-800 dark:text-white">
                      {u.displayName}
                    </h4>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      @{u.username}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 text-center py-4">No users found</p>
            )}
          </div>
        ) : chats.length > 0 ? (
          chats.map((chat) => {
            const isSelected = selectedChatId === chat._id;
            const presence = getChatPresence(chat);
            return (
              <div
                key={chat._id}
                onClick={() => selectChat(chat._id)}
                className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition ${
                  isSelected
                    ? 'bg-purple-500/15 text-purple-700 border-l-4 border-purple-500'
                    : 'hover:bg-slate-100/50 dark:hover:bg-slate-800/30'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="relative flex-shrink-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-600 dark:text-slate-300">
                      {getChatAvatar(chat) ? (
                        <img
                          src={getChatAvatar(chat)}
                          alt="avatar"
                          className="w-full h-full rounded-xl object-cover"
                        />
                      ) : (
                        getChatLabel(chat).substring(0, 2).toUpperCase()
                      )}
                    </div>
                    {chat.type === 'dm' && presence === 'online' && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border border-white dark:border-slate-900" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-semibold text-slate-800 dark:text-white truncate">
                      {getChatLabel(chat)}
                    </h4>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {chat.type === 'dm' ? 'Direct Message' : 'Group Chat'}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-16 px-4">
            <MessageSquare size={32} className="text-slate-400 mb-2" />
            <p className="text-xs font-medium text-slate-500">No active chats found.</p>
            <button
              onClick={onOpenCreateChat}
              className="text-[10px] font-semibold text-purple-500 mt-2 hover:underline cursor-pointer"
            >
              Start one now
            </button>
          </div>
        )}
      </div>

      {/* Sidebar Footer */}
      <div className="p-3 border-t border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between">
        <div className="flex space-x-1">
          <button
            onClick={() => setTheme('light')}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer ${
              theme === 'light' ? 'bg-amber-100 text-amber-600' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50'
            }`}
          >
            <Sun size={16} />
          </button>
          <button
            onClick={() => setTheme('dark')}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer ${
              theme === 'dark' ? 'bg-purple-950 text-purple-400' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50'
            }`}
          >
            <Moon size={16} />
          </button>
          <button
            onClick={() => setTheme('amoled')}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer text-xs font-bold ${
              theme === 'amoled' ? 'bg-zinc-900 text-white' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50'
            }`}
          >
            A
          </button>
        </div>

        <button
          onClick={logout}
          className="w-8 h-8 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 flex items-center justify-center transition cursor-pointer"
        >
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
}
