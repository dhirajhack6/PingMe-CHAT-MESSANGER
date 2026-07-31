import { useEffect, useRef } from 'react';
import { useCallStore } from '../store/callStore';
import { useAuthStore } from '../store/authStore';
import { Socket } from 'socket.io-client';

const iceServers = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export function useWebRTC(socket: Socket | null) {
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const {
    callId,
    callState,
    callType,
    partnerId,
    localStream,
    setConnected,
    setRemoteStream,
    endCall,
  } = useCallStore();
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (!socket || !user || !callId || !partnerId) return;

    const setupCall = async () => {
      // 1. Get user media stream
      const constraints = {
        audio: true,
        video: callType === 'video',
      };
      
      let local: MediaStream;
      try {
        local = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        console.error('Failed to get media devices:', err);
        return;
      }

      // 2. Initialize RTCPeerConnection
      const pc = new RTCPeerConnection(iceServers);
      pcRef.current = pc;

      // Add local tracks to peer connection
      local.getTracks().forEach((track) => pc.addTrack(track, local));

      // Handle ICE Candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('call:signal', {
            targetUserId: partnerId,
            signal: { candidate: event.candidate },
          });
        }
      };

      // Handle Remote Stream additions
      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          setRemoteStream(event.streams[0]);
        }
      };

      // Handle callers / receivers SDP negotiation
      if (callState === 'calling') {
        // Initiator creates offer
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('call:signal', {
          targetUserId: partnerId,
          signal: { sdp: pc.localDescription },
        });
        setConnected(local, null);
      } else if (callState === 'connected') {
        // Receiver accepted call
        setConnected(local, null);
      }
    };

    if (callState === 'calling' || callState === 'connected') {
      setupCall();
    }

    // ICE / SDP signaling listener
    const signalListener = async (payload: { senderId: string; signal: any }) => {
      if (payload.senderId !== partnerId) return;
      const pc = pcRef.current;
      if (!pc) return;

      const { sdp, candidate } = payload.signal;

      if (sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        if (sdp.type === 'offer') {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('call:signal', {
            targetUserId: partnerId,
            signal: { sdp: pc.localDescription },
          });
        }
      } else if (candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      }
    };

    socket.on(`call:signal:${user.id}`, signalListener);
    socket.on(`call:ended:${user.id}`, () => {
      cleanup();
      endCall();
    });

    return () => {
      socket.off(`call:signal:${user.id}`);
      socket.off(`call:ended:${user.id}`);
    };
  }, [socket, user, callId, callState, callType, partnerId]);

  const cleanup = () => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
  };

  return { cleanup };
}
