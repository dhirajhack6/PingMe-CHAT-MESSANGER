import { create } from 'zustand';

interface CallState {
  callId: string | null;
  chatId: string | null;
  callState: 'idle' | 'calling' | 'ringing' | 'connected';
  callType: 'voice' | 'video';
  partnerId: string | null;
  partnerName: string;
  partnerAvatar: string;
  isIncoming: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isMuted: boolean;
  isCameraOff: boolean;
  isScreenSharing: boolean;
  
  initiateCall: (chatId: string, partnerId: string, partnerName: string, partnerAvatar: string, type: 'voice' | 'video') => void;
  receiveCall: (payload: { callId: string; chatId: string; callerId: string; callerName: string; callerAvatar: string; callType: 'voice' | 'video' }) => void;
  acceptCall: () => void;
  rejectCall: () => void;
  setConnected: (local: MediaStream, remote: MediaStream | null) => void;
  setRemoteStream: (remote: MediaStream) => void;
  endCall: () => void;
  toggleMute: () => void;
  toggleCamera: () => void;
  toggleScreenShare: () => void;
}

export const useCallStore = create<CallState>((set, get) => ({
  callId: null,
  chatId: null,
  callState: 'idle',
  callType: 'voice',
  partnerId: null,
  partnerName: '',
  partnerAvatar: '',
  isIncoming: false,
  localStream: null,
  remoteStream: null,
  isMuted: false,
  isCameraOff: false,
  isScreenSharing: false,

  initiateCall: (chatId, partnerId, partnerName, partnerAvatar, type) => {
    const callId = 'call-' + Math.random().toString(36).substring(2) + Date.now();
    set({
      callId,
      chatId,
      callState: 'calling',
      callType: type,
      partnerId,
      partnerName,
      partnerAvatar,
      isIncoming: false,
      isMuted: false,
      isCameraOff: false,
      isScreenSharing: false,
      localStream: null,
      remoteStream: null,
    });
  },

  receiveCall: (payload) => {
    set({
      callId: payload.callId,
      chatId: payload.chatId,
      callState: 'ringing',
      callType: payload.callType,
      partnerId: payload.callerId,
      partnerName: payload.callerName,
      partnerAvatar: payload.callerAvatar,
      isIncoming: true,
      isMuted: false,
      isCameraOff: false,
      isScreenSharing: false,
      localStream: null,
      remoteStream: null,
    });
  },

  acceptCall: () => {
    set({ callState: 'connected' });
  },

  rejectCall: () => {
    const { localStream } = get();
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    set({
      callState: 'idle',
      callId: null,
      chatId: null,
      partnerId: null,
      localStream: null,
      remoteStream: null,
    });
  },

  setConnected: (local, remote) => {
    set({
      callState: 'connected',
      localStream: local,
      remoteStream: remote,
    });
  },

  setRemoteStream: (remote) => {
    set({ remoteStream: remote });
  },

  endCall: () => {
    const { localStream, remoteStream } = get();
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    if (remoteStream) {
      remoteStream.getTracks().forEach((track) => track.stop());
    }
    set({
      callState: 'idle',
      callId: null,
      chatId: null,
      partnerId: null,
      localStream: null,
      remoteStream: null,
      isScreenSharing: false,
    });
  },

  toggleMute: () => {
    const { localStream, isMuted } = get();
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = isMuted; // Toggle enabled based on opposite value
      });
    }
    set({ isMuted: !isMuted });
  },

  toggleCamera: () => {
    const { localStream, isCameraOff } = get();
    if (localStream) {
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = isCameraOff;
      });
    }
    set({ isCameraOff: !isCameraOff });
  },

  toggleScreenShare: () => {
    const { isScreenSharing } = get();
    // Handled in WebRTC wrapper to switch track, this updates state
    set({ isScreenSharing: !isScreenSharing });
  },
}));
