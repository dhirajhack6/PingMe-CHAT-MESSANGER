import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { Shield, Sparkles, LogOut, Laptop, Monitor, Trash2, Eraser } from 'lucide-react';
import api from '../services/api';

export default function RightSettings({ onClose }: { onClose: () => void }) {
  const { devices, fetchDevices, logoutOthers } = useAuthStore();
  const { selectedChatId, messages, chats, clearChat, deleteChat } = useChatStore();
  const [summary, setSummary] = useState('');
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [activeTab, setActiveTab] = useState<'ai' | 'devices' | 'chat'>('ai');
  const [clearing, setClearing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const activeChat = chats.find(c => c._id === selectedChatId);
  const isGroup = activeChat ? activeChat.type !== 'dm' : false;

  useEffect(() => {
    if (activeTab === 'devices') {
      fetchDevices();
    }
  }, [activeTab, fetchDevices]);

  const handleGenerateSummary = async () => {
    if (messages.length === 0) return;
    setLoadingSummary(true);
    setSummary('');

    try {
      const messageTexts = messages.map(m => `${m.sender.displayName}: ${m.content}`);
      const res = await api.post('/ai/summarize', { messages: messageTexts });
      setSummary(res.data.summary);
    } catch (err) {
      setSummary('Failed to generate summary. Please check your AI API configurations.');
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleClearChat = async () => {
    if (!selectedChatId) return;
    if (!window.confirm('Are you sure you want to permanently delete all messages in this chat?')) return;
    setClearing(true);
    try {
      const success = await clearChat(selectedChatId);
      if (success) {
        alert('Chat history cleared successfully.');
      } else {
        alert('Failed to clear chat history.');
      }
    } finally {
      setClearing(false);
    }
  };

  const handleDeleteChat = async () => {
    if (!selectedChatId) return;
    const confirmMessage = isGroup
      ? 'Are you sure you want to leave this group chat?'
      : 'Are you sure you want to delete this direct message chat history completely?';
    if (!window.confirm(confirmMessage)) return;
    setDeleting(true);
    try {
      const success = await deleteChat(selectedChatId);
      if (success) {
        onClose();
      } else {
        alert('Failed to delete/leave chat.');
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-80 h-full border-l border-slate-200/50 dark:border-slate-800/50 flex flex-col glass-panel z-10 select-none animate-slide-in">
      {/* Settings Header */}
      <div className="p-4 border-b border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between">
        <h3 className="font-semibold text-sm text-slate-800 dark:text-white">Room Settings</h3>
        <button onClick={onClose} className="text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition">
          Close
        </button>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-slate-200/50 dark:border-slate-800/50 text-[10px] uppercase font-bold tracking-wider">
        <button
          onClick={() => setActiveTab('ai')}
          className={`flex-1 py-3 text-center transition ${
            activeTab === 'ai'
              ? 'border-b-2 border-purple-500 text-purple-600 dark:text-purple-400'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          AI
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-3 text-center transition ${
            activeTab === 'chat'
              ? 'border-b-2 border-purple-500 text-purple-600 dark:text-purple-400'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          Options
        </button>
        <button
          onClick={() => setActiveTab('devices')}
          className={`flex-1 py-3 text-center transition ${
            activeTab === 'devices'
              ? 'border-b-2 border-purple-500 text-purple-600 dark:text-purple-400'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          Devices
        </button>
      </div>

      {/* Tab Panels content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'ai' && (
          <div className="space-y-3">
            <div className="flex items-center space-x-1.5 text-purple-600 dark:text-purple-400">
              <Sparkles size={16} />
              <h4 className="text-xs font-semibold">Gemini AI Assistant</h4>
            </div>
            
            <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Instantly summarize the current chat logs. It parses text histories, highlights action items, and gives you a bulleted summary.
            </p>

            <button
              onClick={handleGenerateSummary}
              disabled={loadingSummary || messages.length === 0}
              className="w-full flex justify-center items-center py-2 px-3 rounded-lg text-white font-semibold text-xs bg-purple-600 hover:bg-purple-700 transition disabled:opacity-50 cursor-pointer shadow-md shadow-purple-600/20"
            >
              {loadingSummary ? 'Parsing transcript...' : 'Generate Summary'}
            </button>

            {summary && (
              <div className="mt-3 p-3 rounded-xl bg-purple-500/5 border border-purple-500/10 text-[10px] text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap select-text">
                {summary}
              </div>
            )}
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="space-y-5">
            {/* Clear Chat section */}
            <div className="p-3.5 rounded-xl border border-slate-200/50 dark:border-slate-800 bg-slate-500/5 space-y-2">
              <div className="flex items-center space-x-1.5 text-orange-600 dark:text-orange-400">
                <Eraser size={16} />
                <h4 className="text-xs font-semibold">Clear Message History</h4>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Permanently delete all messages in this room. Other participants will still be able to see the messages if they have not cleared them.
              </p>
              <button
                onClick={handleClearChat}
                disabled={clearing}
                className="w-full py-1.5 px-3 border border-orange-500/30 text-orange-600 dark:text-orange-400 rounded-lg text-xs font-semibold hover:bg-orange-500/10 transition cursor-pointer flex items-center justify-center space-x-1.5"
              >
                <span>{clearing ? 'Clearing...' : 'Clear History'}</span>
              </button>
            </div>

            {/* Delete Chat section */}
            <div className="p-3.5 rounded-xl border border-red-200/50 dark:border-red-900/30 bg-red-500/5 space-y-2">
              <div className="flex items-center space-x-1.5 text-red-600 dark:text-red-400">
                <Trash2 size={16} />
                <h4 className="text-xs font-semibold">{isGroup ? 'Leave Group' : 'Delete DM Chat'}</h4>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {isGroup 
                  ? 'Leave this group chat room. You will no longer receive updates or notifications, and will need to be re-invited to join.' 
                  : 'Permanently delete this direct message chat history and remove it from your chat list.'}
              </p>
              <button
                onClick={handleDeleteChat}
                disabled={deleting}
                className="w-full py-2 px-3 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center shadow-md shadow-red-600/20"
              >
                <span>{deleting ? 'Processing...' : (isGroup ? 'Leave Group' : 'Delete Chat')}</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'devices' && (
          <div className="space-y-4">
            <div className="flex items-center space-x-1.5 text-blue-600 dark:text-blue-400">
              <Shield size={16} />
              <h4 className="text-xs font-semibold">Device Sessions</h4>
            </div>

            <div className="space-y-2">
              {devices.map((device, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-500/5 border dark:border-slate-800 flex items-start space-x-2.5">
                  <div className="text-slate-400 mt-0.5">
                    {device.os.includes('Mac') || device.os.includes('Windows') ? <Monitor size={16} /> : <Laptop size={16} />}
                  </div>
                  <div className="min-w-0">
                    <h5 className="text-[10px] font-semibold text-slate-800 dark:text-slate-100 truncate w-44">{device.deviceName}</h5>
                    <p className="text-[9px] text-slate-500 mt-0.5">IP: {device.ipAddress}</p>
                    <p className="text-[8px] text-slate-400">Last Active: {new Date(device.lastActiveAt).toLocaleString()}</p>
                    {device.isActive && <span className="inline-block mt-1 text-[8px] bg-green-500/10 text-green-500 border border-green-500/20 px-1 rounded">Current Session</span>}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={logoutOthers}
              className="w-full py-2 px-3 border border-red-500/20 text-red-500 rounded-lg text-xs font-semibold hover:bg-red-500/10 transition cursor-pointer flex items-center justify-center space-x-1"
            >
              <LogOut size={12} />
              <span>Log out other devices</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
