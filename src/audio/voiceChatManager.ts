import { EntityPlayer } from '../types/game';

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

// Proximity voice parameters in world pixels (1 tile = 32px)
const FULL_VOLUME_DIST = 90;
const MAX_HEAR_DIST = 560;

interface RemoteVoicePeer {
  peerId: string;
  pc: RTCPeerConnection;
  sender: RTCRtpSender | null;
  audioEl: HTMLAudioElement | null;
  source: MediaStreamAudioSourceNode | null;
  gainNode: GainNode | null;
  pannerNode: StereoPannerNode | null;
  analyser: AnalyserNode | null;
  remoteStream: MediaStream | null;
  pendingIce: RTCIceCandidateInit[];
  speakingLevel: number;
  lastGain: number;
}

export class VoiceChatManager {
  private localPlayerId: string;
  private sendSignal: (targetId: string, signalType: 'offer' | 'answer' | 'ice', data: unknown) => void;

  private audioCtx: AudioContext | null = null;
  private localStream: MediaStream | null = null;
  private localSource: MediaStreamAudioSourceNode | null = null;
  private localAnalyser: AnalyserNode | null = null;
  private sampleBuf = new Uint8Array(256);

  private peers = new Map<string, RemoteVoicePeer>();
  private posLookup = new Map<string, EntityPlayer>();
  private cachedLevels: Record<string, number> = {};
  private lastSampleAt = 0;
  private micEnabled = false;
  private deafened = false;
  private localSpeakingLevel = 0;

  constructor(
    localPlayerId: string,
    sendSignal: (targetId: string, signalType: 'offer' | 'answer' | 'ice', data: unknown) => void
  ) {
    this.localPlayerId = localPlayerId;
    this.sendSignal = sendSignal;
  }

  public isMicEnabled(): boolean {
    return this.micEnabled;
  }

  public isDeafened(): boolean {
    return this.deafened;
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        this.audioCtx = new Ctx();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  public unlockAudio(): void {
    this.ensureAudioContext();
  }

  public async setMicEnabled(enabled: boolean): Promise<{ ok: boolean; error?: string }> {
    this.ensureAudioContext();

    if (!enabled) {
      this.micEnabled = false;
      this.localSpeakingLevel = 0;
      if (this.localStream) {
        for (const track of this.localStream.getAudioTracks()) {
          track.enabled = false;
        }
      }
      await this.updateAllSenders(null);
      return { ok: true };
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return { ok: false, error: 'NO_MEDIA_DEVICES' };
    }

    try {
      if (!this.localStream) {
        this.localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });
        const ctx = this.ensureAudioContext();
        if (ctx) {
          this.localSource = ctx.createMediaStreamSource(this.localStream);
          this.localAnalyser = ctx.createAnalyser();
          this.localAnalyser.fftSize = 256;
          this.localSource.connect(this.localAnalyser);
        }
      }

      const track = this.localStream.getAudioTracks()[0] || null;
      if (track) {
        track.enabled = true;
      }
      this.micEnabled = Boolean(track);
      await this.updateAllSenders(track);
      return { ok: true };
    } catch {
      this.micEnabled = false;
      return { ok: false, error: 'MIC_DENIED' };
    }
  }

  public setDeafened(deafened: boolean): void {
    this.deafened = deafened;
    this.ensureAudioContext();
  }

  private async updateAllSenders(track: MediaStreamTrack | null): Promise<void> {
    for (const peer of this.peers.values()) {
      if (peer.sender) {
        try {
          await peer.sender.replaceTrack(track);
        } catch {
          // ignore if connection closed
        }
      }
    }
  }

  public syncPeers(peerIds: string[]): void {
    const keep = new Set(peerIds.filter((id) => id && id !== this.localPlayerId));

    // Close peers that left the room
    for (const existingId of Array.from(this.peers.keys())) {
      if (!keep.has(existingId)) {
        this.removePeer(existingId);
      }
    }

    for (const id of keep) {
      this.handlePeerJoined(id);
    }
  }

  public handlePeerJoined(peerId: string): void {
    if (!peerId || peerId === this.localPlayerId) return;
    if (this.peers.has(peerId)) return;

    const peer = this.createPeer(peerId);
    // Deterministic initiator prevents WebRTC offer glare
    if (this.localPlayerId < peerId) {
      void this.initiateOffer(peer);
    }
  }

  public handlePeerLeft(peerId: string): void {
    this.removePeer(peerId);
  }

  private createPeer(peerId: string): RemoteVoicePeer {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    const localTrack = this.micEnabled ? this.localStream?.getAudioTracks()[0] || null : null;
    let sender: RTCRtpSender | null = null;

    if (this.localPlayerId < peerId) {
      const transceiver = pc.addTransceiver('audio', { direction: 'sendrecv' });
      sender = transceiver.sender;
      if (localTrack) {
        void sender.replaceTrack(localTrack);
      }
    }

    const peer: RemoteVoicePeer = {
      peerId,
      pc,
      sender,
      audioEl: null,
      source: null,
      gainNode: null,
      pannerNode: null,
      analyser: null,
      remoteStream: null,
      pendingIce: [],
      speakingLevel: 0,
      lastGain: 0,
    };

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.sendSignal(peerId, 'ice', ev.candidate.toJSON());
      }
    };

    pc.ontrack = (ev) => {
      const stream = ev.streams?.[0] || new MediaStream([ev.track]);
      this.attachRemoteAudio(peer, stream);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        if (this.localPlayerId < peerId) {
          void this.initiateOffer(peer, true);
        }
      }
    };

    this.peers.set(peerId, peer);
    return peer;
  }

  private attachRemoteAudio(peer: RemoteVoicePeer, stream: MediaStream): void {
    peer.remoteStream = stream;

    // Keep a muted audio element bound so Chromium pumps the WebRTC jitter buffer reliably
    if (!peer.audioEl && typeof document !== 'undefined') {
      const el = document.createElement('audio');
      el.autoplay = true;
      el.muted = true;
      el.setAttribute('playsinline', 'true');
      el.srcObject = stream;
      el.play().catch(() => {});
      peer.audioEl = el;
    } else if (peer.audioEl) {
      peer.audioEl.srcObject = stream;
      peer.audioEl.play().catch(() => {});
    }

    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    if (!peer.source) {
      try {
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        const gainNode = ctx.createGain();
        gainNode.gain.value = 0;

        let pannerNode: StereoPannerNode | null = null;
        if (typeof ctx.createStereoPanner === 'function') {
          pannerNode = ctx.createStereoPanner();
          source.connect(analyser);
          analyser.connect(gainNode);
          gainNode.connect(pannerNode);
          pannerNode.connect(ctx.destination);
        } else {
          source.connect(analyser);
          analyser.connect(gainNode);
          gainNode.connect(ctx.destination);
        }

        peer.source = source;
        peer.analyser = analyser;
        peer.gainNode = gainNode;
        peer.pannerNode = pannerNode;
      } catch {
        // Fallback if stream cannot bind to AudioContext
        if (peer.audioEl) {
          peer.audioEl.muted = false;
        }
      }
    }
  }

  private async initiateOffer(peer: RemoteVoicePeer, iceRestart = false): Promise<void> {
    try {
      const offer = await peer.pc.createOffer({ iceRestart });
      await peer.pc.setLocalDescription(offer);
      this.sendSignal(peer.peerId, 'offer', peer.pc.localDescription);
    } catch {
      // ignore transient negotiation errors
    }
  }

  public async handleSignal(
    fromId: string,
    signalType: 'offer' | 'answer' | 'ice',
    data: unknown
  ): Promise<void> {
    if (!fromId || fromId === this.localPlayerId) return;

    let peer = this.peers.get(fromId);
    if (!peer) {
      peer = this.createPeer(fromId);
    }

    try {
      if (signalType === 'offer') {
        const desc = data as RTCSessionDescriptionInit;
        await peer.pc.setRemoteDescription(new RTCSessionDescription(desc));
        const audioTransceiver = peer.pc.getTransceivers().find((t) => t.receiver.track?.kind === 'audio');
        if (audioTransceiver) {
          audioTransceiver.direction = 'sendrecv';
          peer.sender = audioTransceiver.sender;
          const localTrack = this.micEnabled ? this.localStream?.getAudioTracks()[0] || null : null;
          if (localTrack) {
            await peer.sender.replaceTrack(localTrack);
          }
        }
        for (const cand of peer.pendingIce.splice(0)) {
          await peer.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
        }
        const answer = await peer.pc.createAnswer();
        await peer.pc.setLocalDescription(answer);
        this.sendSignal(fromId, 'answer', peer.pc.localDescription);
      } else if (signalType === 'answer') {
        const desc = data as RTCSessionDescriptionInit;
        if (peer.pc.signalingState === 'have-local-offer') {
          await peer.pc.setRemoteDescription(new RTCSessionDescription(desc));
          for (const cand of peer.pendingIce.splice(0)) {
            await peer.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
          }
        }
      } else if (signalType === 'ice' && data) {
        const cand = data as RTCIceCandidateInit;
        if (peer.pc.remoteDescription) {
          await peer.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
        } else {
          peer.pendingIce.push(cand);
        }
      }
    } catch {
      // ignore malformed/stale signals
    }
  }

  private removePeer(peerId: string): void {
    const peer = this.peers.get(peerId);
    if (!peer) return;
    try {
      peer.source?.disconnect();
      peer.analyser?.disconnect();
      peer.gainNode?.disconnect();
      peer.pannerNode?.disconnect();
      if (peer.audioEl) {
        peer.audioEl.srcObject = null;
      }
      peer.pc.close();
    } catch {
      // ignore
    }
    this.peers.delete(peerId);
  }

  private sampleLevel(analyser: AnalyserNode | null): number {
    if (!analyser) return 0;
    analyser.getByteTimeDomainData(this.sampleBuf);
    let peak = 0;
    for (let i = 0; i < this.sampleBuf.length; i++) {
      const v = Math.abs(this.sampleBuf[i] - 128) / 128;
      if (v > peak) peak = v;
    }
    return peak > 0.03 ? Math.min(1, peak * 2.2) : 0;
  }

  /**
   * Updates real-life distance attenuation and stereo left/right panning for all peers in the room.
   * Returns a map of playerId -> audible speaking intensity (0..1) for canvas UI rings.
   */
  public updateSpatialPositions(
    listenerX: number,
    listenerY: number,
    players: EntityPlayer[],
    broadcastSpeakerIds?: Set<string>
  ): Record<string, number> {
    if (this.peers.size === 0 && !this.micEnabled) {
      return this.cachedLevels;
    }

    const nowMs = performance.now();
    const shouldSample = nowMs - this.lastSampleAt >= 48;
    if (shouldSample) {
      this.lastSampleAt = nowMs;
      this.cachedLevels = {};
    }

    if (this.micEnabled) {
      if (shouldSample) {
        this.localSpeakingLevel = this.sampleLevel(this.localAnalyser);
      }
      if (shouldSample && this.localSpeakingLevel > 0.05) {
        this.cachedLevels[this.localPlayerId] = this.localSpeakingLevel;
      }
    } else {
      this.localSpeakingLevel = 0;
    }

    if (this.peers.size === 0) {
      return this.cachedLevels;
    }

    this.posLookup.clear();
    for (let i = 0; i < players.length; i++) {
      this.posLookup.set(players[i].id, players[i]);
    }
    const ctx = this.audioCtx;
    const now = ctx ? ctx.currentTime : 0;

    for (const peer of this.peers.values()) {
      const sp = this.posLookup.get(peer.peerId);
      const isBroadcast = Boolean(broadcastSpeakerIds?.has(peer.peerId));
      let targetGain = 0;
      let targetPan = 0;

      if (!this.deafened && sp && (sp.alive || isBroadcast)) {
        if (isBroadcast) {
          targetGain = 1;
          targetPan = 0;
        } else {
          const dx = sp.x - listenerX;
          const dy = sp.y - listenerY;
          const distSq = dx * dx + dy * dy;

          if (distSq <= FULL_VOLUME_DIST * FULL_VOLUME_DIST) {
            targetGain = 1;
          } else if (distSq < MAX_HEAR_DIST * MAX_HEAR_DIST) {
            const dist = Math.sqrt(distSq);
            const norm = (dist - FULL_VOLUME_DIST) / (MAX_HEAR_DIST - FULL_VOLUME_DIST);
            // Natural inverse-like acoustic rolloff: fades smoothly with real distance
            targetGain = Math.max(0, Math.min(1, Math.pow(1 - norm, 1.85)));
          }

          targetPan = Math.max(-0.85, Math.min(0.85, dx / 360));
        }
      }

      if (ctx && peer.gainNode && Math.abs(targetGain - peer.lastGain) > 0.008) {
        peer.lastGain = targetGain;
        peer.gainNode.gain.setTargetAtTime(targetGain, now, 0.045);
      }
      if (ctx && peer.pannerNode && targetGain > 0.01) {
        peer.pannerNode.pan.setTargetAtTime(targetPan, now, 0.045);
      }

      if (shouldSample) {
        const rawSpeak = targetGain > 0.04 ? this.sampleLevel(peer.analyser) : 0;
        peer.speakingLevel = rawSpeak;
        if (rawSpeak > 0.05 && targetGain > 0.04) {
          this.cachedLevels[peer.peerId] = rawSpeak * Math.max(0.25, targetGain);
        }
      }
    }

    return this.cachedLevels;
  }

  public destroy(): void {
    for (const peerId of Array.from(this.peers.keys())) {
      this.removePeer(peerId);
    }
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        track.stop();
      }
      this.localStream = null;
    }
    try {
      this.localSource?.disconnect();
      this.localAnalyser?.disconnect();
      if (this.audioCtx) {
        void this.audioCtx.close();
      }
    } catch {
      // ignore
    }
    this.audioCtx = null;
  }
}
