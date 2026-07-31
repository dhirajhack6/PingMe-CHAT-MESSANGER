import { useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useWebRTC } from '../hooks/useWebRTC';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import RightSettings from '../components/RightSettings';
import VideoCallWidget from '../components/VideoCallWidget';
import { Sparkles, Edit2, Compass, AlertCircle } from 'lucide-react';

export default function Dashboard() {
  const socket = useSocket();
  useWebRTC(socket);

  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const createGroupChat = useChatStore((state) => state.createGroupChat);

  // Layout UI states
  const [showRightSettings, setShowRightSettings] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showCreateChatModal, setShowCreateChatModal] = useState(false);

  // Profile Edit fields
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [themeColor, setThemeColor] = useState(user?.themeColor || '#8b5cf6');

  // Group creation fields
  const [chatName, setChatName] = useState('');
  const [chatDescription, setChatDescription] = useState('');
  const [chatType, setChatType] = useState('group'); // group or channel
  const [creatingGroup, setCreatingGroup] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({ displayName, bio, avatar, themeColor });
    setShowProfileModal(false);
  };

  const handleCreateChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatName || creatingGroup) return;
    setCreatingGroup(true);
    try {
      await createGroupChat(chatName, chatType, chatDescription);
      setChatName('');
      setChatDescription('');
      setShowCreateChatModal(false);
    } finally {
      setCreatingGroup(false);
    }
  };

  return (
    <div className="h-full w-full flex items-center justify-center p-4 select-none relative z-10">
      {/* Dynamic blurred overlay graphics */}
      <div className="absolute top-10 left-10 w-80 h-80 bg-purple-500/10 rounded-full filter blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-blue-500/10 rounded-full filter blur-3xl pointer-events-none" />

      {/* Main glass workspace panels container */}
      <div className="w-full h-full max-w-7xl rounded-3xl overflow-hidden flex shadow-2xl border border-slate-200/20 glass-card">
        
        {/* Left column sidebar */}
        <Sidebar
          onOpenProfile={() => setShowProfileModal(true)}
          onOpenCreateChat={() => setShowCreateChatModal(true)}
        />

        {/* Messaging Chat feed pane */}
        <ChatWindow
          socket={socket}
          onOpenSettings={() => setShowRightSettings(!showRightSettings)}
          onOpenSummary={() => setShowRightSettings(true)}
        />

        {/* Collapsible right options sidebar */}
        {showRightSettings && (
          <RightSettings onClose={() => setShowRightSettings(false)} />
        )}
      </div>

      {/* WebRTC audio/video call widgets overlays */}
      <VideoCallWidget socket={socket} />

      {/* Profile settings modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-md p-6 rounded-3xl border shadow-xl bg-white dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4">Edit Profile</h3>
            <form onSubmit={handleUpdateProfile} className="space-y-3">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl glass-input focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Bio Description</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl glass-input focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Avatar Image URL</label>
                <input
                  type="text"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  className="w-full px-3 py-2 text-xs rounded-xl glass-input focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-800 dark:text-white"
                />
              </div>
              <div className="flex space-x-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 transition cursor-pointer"
                >
                  Save Profile
                </button>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="flex-1 py-2 border border-slate-300 dark:border-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-500/10 text-slate-600 dark:text-slate-300 transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create chat modal */}
      {showCreateChatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-md p-6 rounded-3xl border shadow-xl bg-white dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4">Create New Group/Channel</h3>
            <form onSubmit={handleCreateChat} className="space-y-3">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Type</label>
                <select
                  value={chatType}
                  onChange={(e) => setChatType(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl glass-input focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-800 dark:text-white"
                >
                  <option value="group">Group Chat</option>
                  <option value="channel">Broadcast Channel</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={chatName}
                  onChange={(e) => setChatName(e.target.value)}
                  placeholder="e.g. Design Team"
                  className="w-full px-3 py-2 text-xs rounded-xl glass-input focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Description</label>
                <textarea
                  value={chatDescription}
                  onChange={(e) => setChatDescription(e.target.value)}
                  placeholder="Explain group purpose..."
                  className="w-full px-3 py-2 text-xs rounded-xl glass-input focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-800 dark:text-white"
                />
              </div>
              <div className="flex space-x-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 transition cursor-pointer"
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateChatModal(false)}
                  className="flex-1 py-2 border border-slate-300 dark:border-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-500/10 text-slate-600 dark:text-slate-300 transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
