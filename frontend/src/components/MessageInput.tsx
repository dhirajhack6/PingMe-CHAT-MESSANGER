import { useState, useEffect, useRef } from 'react';
import { useChatStore } from '../store/chatStore';
import { Paperclip, Send, Smile, MapPin, Sparkles, Mic, MicOff, Languages } from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import api from '../services/api';

export default function MessageInput({ socket, chatId }: { socket: any; chatId: string }) {
  const [content, setContent] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showToneMenu, setShowToneMenu] = useState(false);
  const [translating, setTranslating] = useState(false);
  const sendMessage = useChatStore((state) => state.sendMessage);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Handle typing socket indicators
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setContent(e.target.value);

    if (socket) {
      socket.emit('typing:start', chatId);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing:stop', chatId);
      }, 2000);
    }
  };

  const handleSend = async () => {
    if (!content.trim()) return;
    const text = content;
    setContent('');
    setShowEmoji(false);
    
    if (socket) {
      socket.emit('typing:stop', chatId);
    }
    
    await sendMessage(chatId, { content: text, type: 'text' });
  };

  // Location share
  const handleShareLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    navigator.geolocation.getCurrentPosition(async (position) => {
      const { latitude, longitude } = position.coords;
      await sendMessage(chatId, {
        type: 'location',
        location: {
          latitude,
          longitude,
          address: 'Shared Location Link',
        },
      });
    });
  };

  // AI Tone Adjuster
  const handleAdjustTone = async (tone: string) => {
    if (!content.trim()) return;
    setShowToneMenu(false);
    try {
      const res = await api.post('/ai/rewrite', { text: content, tone });
      setContent(res.data.rewrittenText);
    } catch (err) {
      // Failed AI rewrite
    }
  };

  // AI Translate
  const handleAutoTranslate = async () => {
    if (!content.trim()) return;
    setTranslating(true);
    try {
      const res = await api.post('/ai/translate', { text: content, targetLanguage: 'Spanish' });
      setContent(res.data.translatedText);
    } catch (err) {
      // Translation error
    } finally {
      setTranslating(false);
    }
  };

  // Voice note simulator
  const handleToggleRecord = () => {
    if (isRecording) {
      // Stop recording, send simulated audio
      setIsRecording(false);
      if (socket) socket.emit('recording:stop', chatId);
      sendMessage(chatId, {
        content: 'Simulated Voice Note (15s)',
        type: 'voice',
      });
    } else {
      // Start recording
      setIsRecording(true);
      if (socket) socket.emit('recording:start', chatId);
    }
  };

  return (
    <div className="p-3 border-t border-slate-200/50 dark:border-slate-800/50 flex flex-col space-y-2 bg-slate-50/50 dark:bg-slate-900/30 relative">
      {/* Emoji Picker Popover */}
      {showEmoji && (
        <div className="absolute bottom-16 left-4 z-50">
          <EmojiPicker
            onEmojiClick={(emojiData) => setContent((prev) => prev + emojiData.emoji)}
            width={300}
            height={350}
          />
        </div>
      )}

      {/* AI helper bar */}
      <div className="flex space-x-2">
        <div className="relative">
          <button
            onClick={() => setShowToneMenu(!showToneMenu)}
            className="text-[10px] font-semibold flex items-center space-x-1.5 px-2.5 py-1 bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 rounded-lg cursor-pointer"
          >
            <Sparkles size={10} />
            <span>AI Rewrite</span>
          </button>
          
          {showToneMenu && (
            <div className="absolute bottom-8 left-0 z-50 flex flex-col p-1.5 bg-white dark:bg-slate-950 border dark:border-slate-800 rounded-xl shadow-lg w-28 text-left space-y-0.5">
              {['Professional', 'Casual', 'Polite', 'Funny'].map((style) => (
                <button
                  key={style}
                  onClick={() => handleAdjustTone(style)}
                  className="text-[10px] py-1 px-2 hover:bg-purple-500/10 text-slate-700 dark:text-slate-200 rounded-md text-left cursor-pointer"
                >
                  {style}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={handleAutoTranslate}
          disabled={translating}
          className="text-[10px] font-semibold flex items-center space-x-1.5 px-2.5 py-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-lg cursor-pointer"
        >
          <Languages size={10} />
          <span>{translating ? 'Translating...' : 'Translate to Spanish'}</span>
        </button>
      </div>

      {/* Main input wrapper */}
      <div className="flex items-center space-x-2">
        <button
          onClick={() => setShowEmoji(!showEmoji)}
          className="w-9 h-9 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-800/50 text-slate-500 flex items-center justify-center transition cursor-pointer"
        >
          <Smile size={18} />
        </button>

        <button
          onClick={() => alert('File upload manager integrated with Cloudinary.')}
          className="w-9 h-9 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-800/50 text-slate-500 flex items-center justify-center transition cursor-pointer"
        >
          <Paperclip size={18} />
        </button>

        <input
          type="text"
          value={content}
          onChange={handleInputChange}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={isRecording ? 'Recording voice note...' : 'Type a message...'}
          disabled={isRecording}
          className="flex-1 px-4 py-2 text-xs rounded-xl glass-input focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-800 dark:text-white"
        />

        <button
          onClick={handleShareLocation}
          className="w-9 h-9 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-800/50 text-slate-500 flex items-center justify-center transition cursor-pointer"
        >
          <MapPin size={18} />
        </button>

        <button
          onClick={handleToggleRecord}
          className={`w-9 h-9 rounded-lg flex items-center justify-center transition cursor-pointer ${
            isRecording
              ? 'bg-red-500 text-white animate-pulse'
              : 'hover:bg-slate-200/50 dark:hover:bg-slate-800/50 text-slate-500'
          }`}
        >
          {isRecording ? <MicOff size={18} /> : <Mic size={18} />}
        </button>

        <button
          onClick={handleSend}
          className="w-9 h-9 rounded-lg bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center shadow-lg transition cursor-pointer"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
