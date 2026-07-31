import { useEffect, useRef } from 'react';
import { useCallStore } from '../store/callStore';
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff, ScreenShare, Sparkles } from 'lucide-react';

export default function VideoCallWidget({ socket }: { socket: any }) {
  const {
    callState,
    callType,
    partnerName,
    partnerId,
    isIncoming,
    localStream,
    remoteStream,
    isMuted,
    isCameraOff,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleCamera,
  } = useCallStore();

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  // Sync streams to video elements
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, callState]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, callState]);

  if (callState === 'idle') return null;

  const handleAccept = () => {
    acceptCall();
    if (socket) {
      socket.emit('call:accept', { callerId: partnerId, callId: 'temp' });
    }
  };

  const handleDecline = () => {
    rejectCall();
    if (socket) {
      socket.emit('call:reject', { callerId: partnerId, callId: 'temp' });
    }
  };

  const handleEnd = () => {
    endCall();
    if (socket) {
      socket.emit('call:end', { targetUserId: partnerId });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
      <div className="glass-panel w-full max-w-lg p-6 rounded-3xl border border-white/10 shadow-2xl flex flex-col items-center space-y-6 relative overflow-hidden bg-zinc-950/80">
        
        {/* Call Info details */}
        <div className="text-center">
          <div className="w-20 h-20 bg-purple-500 rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4 animate-pulse">
            {partnerName.substring(0, 2).toUpperCase()}
          </div>
          <h2 className="text-lg font-bold text-white">{partnerName}</h2>
          <p className="text-xs text-slate-400 capitalize mt-1">
            {callState === 'ringing'
              ? isIncoming
                ? 'Incoming voice call...'
                : 'Ringing partner...'
              : `${callType} call ongoing`}
          </p>
        </div>

        {/* Video feed boxes */}
        {callType === 'video' && callState === 'connected' && (
          <div className="grid grid-cols-2 gap-4 w-full h-48 bg-zinc-900 rounded-2xl overflow-hidden p-2">
            <div className="relative bg-black rounded-xl overflow-hidden flex items-center justify-center">
              {isCameraOff ? (
                <VideoOff size={32} className="text-zinc-700" />
              ) : (
                <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />
              )}
              <span className="absolute bottom-2 left-2 text-[9px] px-1.5 py-0.5 bg-black/50 text-white rounded">You</span>
            </div>
            
            <div className="relative bg-black rounded-xl overflow-hidden flex items-center justify-center">
              {remoteStream ? (
                <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
              ) : (
                <div className="animate-pulse text-zinc-500 text-xs">Waiting for stream...</div>
              )}
              <span className="absolute bottom-2 left-2 text-[9px] px-1.5 py-0.5 bg-black/50 text-white rounded">{partnerName}</span>
            </div>
          </div>
        )}

        {/* Call Buttons panel layout */}
        <div className="flex items-center space-x-4">
          {callState === 'ringing' && isIncoming ? (
            <>
              <button
                onClick={handleAccept}
                className="w-12 h-12 rounded-full bg-emerald-500 hover:bg-emerald-600 flex items-center justify-center text-white transition shadow-lg shadow-emerald-500/20 cursor-pointer"
              >
                <Phone size={20} />
              </button>
              <button
                onClick={handleDecline}
                className="w-12 h-12 rounded-full bg-rose-500 hover:bg-rose-600 flex items-center justify-center text-white transition shadow-lg shadow-rose-500/20 cursor-pointer"
              >
                <PhoneOff size={20} />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={toggleMute}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer ${
                  isMuted ? 'bg-amber-500 text-white animate-pulse' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                {isMuted ? <MicOff size={16} /> : <Mic size={16} />}
              </button>

              {callType === 'video' && (
                <button
                  onClick={toggleCamera}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer ${
                    isCameraOff ? 'bg-amber-500 text-white animate-pulse' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                  }`}
                >
                  {isCameraOff ? <VideoOff size={16} /> : <Video size={16} />}
                </button>
              )}

              <button
                onClick={handleEnd}
                className="w-12 h-12 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center text-white transition shadow-lg shadow-rose-600/35 cursor-pointer"
              >
                <PhoneOff size={20} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
