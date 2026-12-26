import { soundEngine } from '../audio/soundEngine';
import { GameSimulation } from '../engine/gameSimulation';
import { RankDefinition } from '../engine/ranks';
import { auth } from '../firebase';
import type {
  ChatMessage,
  CheerFlagId,
  EmoteId,
  GameModeId,
  InputState,
  LobbyNpc,
  LogoVoteRating,
  PlayerProfile,
  PyArenaControlAction,
  PyRefKitColorId,
  ServerSnapshotPayload,
  SoundEventKind,
} from '../types/game';

export interface NetworkCallbacks {
  onOpenNpc?: (npc: LobbyNpc) => void;
  onOpenShop?: () => void;
  onOpenControlRoom?: () => void;
  onOpenRefRack?: () => void;
  onToggleBoothMic?: () => void;
  onOpenBoothNotebook?: () => void;
  onOpenBoothScreen?: () => void;
  onOpenFanStore?: () => void;
  onOpenRestaurant?: () => void;
  onOpenPyScreen?: (screen: 'corner' | 'exterior') => void;
  onControlDenied?: (message: string) => void;
  onMatchRewards?: (rewards: { coins: number; win: boolean; goals: number; kills: number }) => void;
  onQueueStatus?: (info: { mode: GameModeId; inQueue: number; needed: number } | null) => void;
  onConnectionChange?: (connected: boolean) => void;
  onChatHistory?: (messages: ChatMessage[]) => void;
  onChatMessage?: (message: ChatMessage) => void;
  onAccountSync?: (sync: {
    rank: string;
    rankLabel: string;
    rankColors: string[];
    isOp: boolean;
    coins?: number;
  }) => void;
  onRanksCatalog?: (ranks: RankDefinition[]) => void;
  onKicked?: (reason: string) => void;
  onVoicePeers?: (peers: string[]) => void;
  onVoicePeerJoined?: (peerId: string) => void;
  onVoicePeerLeft?: (peerId: string) => void;
  onVoiceSignal?: (fromId: string, signalType: 'offer' | 'answer' | 'ice', data: unknown) => void;
}

export interface NetworkAdapter {
  readonly simulation: GameSimulation;
  sendInput(input: InputState, dt: number): void;
  sendChat(text: string): void;
  sendEmote(emoteId: EmoteId, flagId?: CheerFlagId): void;
  stopEmote(): void;
  sendVoiceSignal(targetId: string, signalType: 'offer' | 'answer' | 'ice', data: unknown): void;
  sendPyArenaControl(action: PyArenaControlAction): void;
  joinMode(mode: GameModeId, stadiumIndex?: number): void;
  cancelQueue(): void;
  leaveToLobby(): void;
  playAgain(): void;
  buyShopItem(itemId: string): void;
  selectNextKeeper(playerId: string): void;
  warpToStadium(index: number): void;
  warpPyArenaZone(
    zone:
      | 'gate'
      | 'pitch'
      | 'ultras'
      | 'vip'
      | 'control'
      | 'reserve'
      | 'futsal'
      | 'basketball'
      | 'tennis'
      | 'fanzone'
      | 'restaurant'
      | 'store'
      | 'parking'
      | 'tunnel'
  ): void;
  equipPyArenaKit(side: 'A' | 'B'): void;
  equipPyArenaStoreItem(kind: 'kit' | 'scarf' | 'hat' | 'clear_all', side: 'A' | 'B' | null): void;
  orderPyArenaFood(itemId: string): void;
  equipPyArenaRefKit(colorId: PyRefKitColorId | null): void;
  triggerRefAction(action: 'yellow' | 'red' | 'whistle'): void;
  togglePyArenaCommentary(): void;
  stopPyArenaCommentary(): void;
  submitQuizAnswer(choiceIndex: number): void;
  submitLogoDrawing(grid: string, ready?: boolean): void;
  submitLogoVote(targetId: string, rating: LogoVoteRating): void;
  updateProfile(profile: PlayerProfile): void;
  destroy(): void;
}

export class WebSocketNetworkAdapter implements NetworkAdapter {
  public readonly simulation: GameSimulation;
  private profile: PlayerProfile;
  private callbacks: NetworkCallbacks;
  private ws: WebSocket | null = null;
  private closed = false;
  private reconnectTimer: number | null = null;
  private inputSeq = 0;
  private sendAcc = 0;
  private pendingInputs: { seq: number; input: InputState; dt: number }[] = [];
  private queueRequested = false;
  private lastQueueStatusKey = '';
  private lastResyncAt = 0;
  private currentRoomId = 'lobby';
  private expectedMode: GameModeId | null = null;
  private modeSwitchAt = 0;
  private wasIdle = false;
  private cachedPyExtImg: { rev: number; dataUrl: string } | null = null;

  constructor(profile: PlayerProfile, callbacks: NetworkCallbacks) {
    this.profile = profile;
    this.callbacks = callbacks;
    this.simulation = new GameSimulation('LOBBY', profile.id);
    this.simulation.addPlayer(profile);
    this.connect();
  }

  private connect(): void {
    if (this.closed) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.callbacks.onConnectionChange?.(true);
      const sendHello = (idToken?: string) => {
        if (this.closed || this.ws !== ws || ws.readyState !== WebSocket.OPEN) return;
        this.sendJson({
          type: 'hello',
          playerId: this.profile.id,
          username: this.profile.username,
          isGuest: this.profile.isGuest,
          displayName: this.profile.displayName,
          color: this.profile.color,
          kit: this.profile.kit || 'solid',
          hat: this.profile.hat || 'none',
          skinColor: this.profile.skinColor || '#dfb48c',
          hairStyle: this.profile.hairStyle || 'short',
          hairColor: this.profile.hairColor || '#141418',
          number: this.profile.number,
          coins: this.profile.coins,
          ...(idToken ? { idToken } : {}),
          reconnectRoomId:
            this.currentRoomId && this.currentRoomId !== 'lobby' ? this.currentRoomId : undefined,
        });
      };

      if (!this.profile.isGuest && auth.currentUser) {
        void auth.currentUser
          .getIdToken()
          .then((token) => sendHello(token))
          .catch(() => sendHello(undefined));
      } else {
        sendHello(undefined);
      }
    };

    ws.onmessage = (ev) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      if (msg.type === 'welcome' && typeof msg.roomId === 'string') {
        this.currentRoomId = msg.roomId;
        return;
      }

      if (msg.type === 'snapshot' && msg.snapshot) {
        const snap = msg.snapshot as ServerSnapshotPayload;
        if (this.expectedMode) {
          if (snap.mode === this.expectedMode) {
            this.expectedMode = null;
          } else if (Date.now() - this.modeSwitchAt < 350) {
            return;
          } else {
            this.expectedMode = null;
          }
        }

        if (snap.roomId) {
          this.currentRoomId = snap.roomId;
        }
        const hasSelf = snap.players.some((p) => p.id === this.profile.id);
        if (!hasSelf) {
          const now = Date.now();
          if (now - this.lastResyncAt > 1200) {
            this.lastResyncAt = now;
            this.sendJson({ type: 'resync' });
          }
          return;
        }
        if (
          snap.pyArena?.exteriorScreen?.imageDataUrl === '__KEEP__' &&
          this.cachedPyExtImg &&
          this.cachedPyExtImg.rev === snap.pyArena.exteriorScreen.imageRev
        ) {
          snap.pyArena.exteriorScreen.imageDataUrl = this.cachedPyExtImg.dataUrl;
        }
        const ackSeq = snap.ackSeq ?? snap.ackSeqByPlayer?.[this.profile.id] ?? 0;
        if (ackSeq > 0) {
          this.pendingInputs = this.pendingInputs.filter((pi) => pi.seq > ackSeq);
        }
        this.simulation.applyServerSnapshot(snap, this.profile.id, this.pendingInputs);
        this.playSoundEvents(snap.soundEvents);

        for (const rw of snap.rewards) {
          if (rw.playerId === this.profile.id) {
            this.callbacks.onMatchRewards?.({
              coins: rw.coins,
              win: rw.win,
              goals: rw.goals,
              kills: rw.kills,
            });
          }
        }
        return;
      }

      if (msg.type === 'queue_status') {
        if (!this.queueRequested) return;
        const mode = msg.mode as GameModeId;
        const inQueue = Number(msg.inQueue) || 1;
        const needed = Number(msg.needed) || 2;
        const key = `${mode}:${inQueue}:${needed}`;
        if (key !== this.lastQueueStatusKey) {
          this.lastQueueStatusKey = key;
          this.callbacks.onQueueStatus?.({ mode, inQueue, needed });
        }
        return;
      }

      if (msg.type === 'queue_matched') {
        this.queueRequested = false;
        this.lastQueueStatusKey = '';
        soundEngine.pickup();
        this.callbacks.onQueueStatus?.(null);
        return;
      }

      if (msg.type === 'chat_history' && Array.isArray(msg.messages)) {
        this.callbacks.onChatHistory?.(msg.messages as ChatMessage[]);
        return;
      }

      if (msg.type === 'chat_message' && msg.message) {
        this.callbacks.onChatMessage?.(msg.message as ChatMessage);
        return;
      }

      if (msg.type === 'account_sync') {
        const sync = {
          rank: typeof msg.rank === 'string' ? msg.rank : 'player',
          rankLabel: typeof msg.rankLabel === 'string' ? msg.rankLabel : '',
          rankColors: Array.isArray(msg.rankColors)
            ? (msg.rankColors.filter((c) => typeof c === 'string') as string[])
            : [],
          isOp: Boolean(msg.isOp),
          coins: typeof msg.coins === 'number' ? msg.coins : undefined,
        };
        this.profile = {
          ...this.profile,
          rank: sync.rank,
          rankLabel: sync.rankLabel,
          rankColors: sync.rankColors,
          isOp: sync.isOp,
          ...(sync.coins !== undefined ? { coins: sync.coins } : {}),
        };
        this.simulation.updatePlayerProfile(this.profile);
        this.callbacks.onAccountSync?.(sync);
        return;
      }

      if (msg.type === 'ranks_catalog' && Array.isArray(msg.ranks)) {
        this.callbacks.onRanksCatalog?.(msg.ranks as RankDefinition[]);
        return;
      }

      if (msg.type === 'pyarena_ext_img' && typeof msg.rev === 'number' && typeof msg.dataUrl === 'string') {
        this.cachedPyExtImg = { rev: msg.rev, dataUrl: msg.dataUrl };
        if (
          this.simulation.pyArena?.exteriorScreen &&
          this.simulation.pyArena.exteriorScreen.imageRev === msg.rev
        ) {
          this.simulation.pyArena.exteriorScreen.imageDataUrl = msg.dataUrl;
        }
        return;
      }

      if ((msg.type === 'control_denied' || msg.type === 'control_error') && typeof msg.message === 'string') {
        this.callbacks.onControlDenied?.(msg.message);
        return;
      }

      if (msg.type === 'voice_peers' && Array.isArray(msg.peers)) {
        this.callbacks.onVoicePeers?.(msg.peers as string[]);
        return;
      }

      if (msg.type === 'voice_peer_joined' && typeof msg.peerId === 'string') {
        this.callbacks.onVoicePeerJoined?.(msg.peerId);
        return;
      }

      if (msg.type === 'voice_peer_left' && typeof msg.peerId === 'string') {
        this.callbacks.onVoicePeerLeft?.(msg.peerId);
        return;
      }

      if (
        msg.type === 'voice_signal' &&
        typeof msg.fromId === 'string' &&
        typeof msg.signalType === 'string'
      ) {
        this.callbacks.onVoiceSignal?.(
          msg.fromId,
          msg.signalType as 'offer' | 'answer' | 'ice',
          msg.data
        );
        return;
      }
    };

    ws.onclose = (ev) => {
      this.callbacks.onConnectionChange?.(false);
      if (ev.code === 4001) {
        this.closed = true;
        this.callbacks.onKicked?.(ev.reason || 'Kicked by server admin');
        return;
      }
      if (!this.closed && ev.code !== 4000) {
        this.reconnectTimer = window.setTimeout(() => this.connect(), 1200);
      }
    };

    ws.onerror = () => {
      // handled by onclose
    };
  }

  private playSoundEvents(events: SoundEventKind[]): void {
    for (const ev of events) {
      if (ev === 'kick') soundEngine.kick();
      else if (ev === 'hit') soundEngine.hit();
      else if (ev === 'whistle') soundEngine.whistle();
      else if (ev === 'goal') soundEngine.goal();
      else if (ev === 'blockPlace') soundEngine.blockPlace();
      else if (ev === 'blockBreak') soundEngine.blockBreak();
      else if (ev === 'bedBreak') soundEngine.bedBreak();
      else if (ev === 'pickup') soundEngine.pickup();
      else if (ev === 'countdownTick') soundEngine.countdownTick();
      else if (ev === 'chestOpen') soundEngine.chestOpen();
      else if (ev === 'horn') soundEngine.horn();
      else if (ev === 'cheer') soundEngine.cheer();
      else if (ev === 'flare') soundEngine.flare();
      else if (ev === 'trickKick') soundEngine.trickKick();
      else if (ev === 'tagOut') soundEngine.tagOut();
      else if (ev === 'quizCorrect') soundEngine.quizCorrect();
      else if (ev === 'quizWrong') soundEngine.quizWrong();
      else if (ev === 'goalHorn') soundEngine.goalHorn();
      else if (ev === 'gunShot') soundEngine.gunShot();
      else if (ev === 'slap') soundEngine.slap();
      else if (ev === 'bonk') soundEngine.bonk();
      else if (ev === 'splat') soundEngine.splat();
      else if (ev === 'squeak') soundEngine.squeak();
      else if (ev === 'frost') soundEngine.frost();
      else if (ev === 'boostPad') soundEngine.boostPad();
      else if (ev === 'potatoBoom') soundEngine.potatoBoom();
    }
  }

  private sendJson(data: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  public sendInput(input: InputState, dt: number): void {
    // Handle local NPC / Shop / Control Booth interaction UI immediately
    if (input.interactJustPressed) {
      const human = this.simulation.getHuman();
      if (human) {
        if (this.simulation.mode === 'LOBBY') {
          const npc = this.simulation.getNearbyNpc(human);
          if (npc) {
            soundEngine.click();
            this.callbacks.onOpenNpc?.(npc);
            return;
          }
        }
        if (this.simulation.isNearbyShop(human)) {
          soundEngine.click();
          this.callbacks.onOpenShop?.();
          return;
        }
        if (this.simulation.isNearbyControlBooth(human)) {
          soundEngine.click();
          this.callbacks.onOpenControlRoom?.();
          return;
        }
        const nearKit = this.simulation.getNearbyKitRack(human);
        if (nearKit) {
          this.equipPyArenaKit(nearKit);
          return;
        }
        if (this.simulation.isNearbyRefRack(human)) {
          soundEngine.click();
          this.callbacks.onOpenRefRack?.();
          return;
        }
        const boothItem = this.simulation.getNearbyCommentaryBoothItem(human);
        if (boothItem === 'mic') {
          soundEngine.click();
          this.callbacks.onToggleBoothMic?.();
          return;
        }
        if (boothItem === 'notebook') {
          soundEngine.click();
          this.callbacks.onOpenBoothNotebook?.();
          return;
        }
        if (boothItem === 'screen') {
          soundEngine.click();
          this.callbacks.onOpenBoothScreen?.();
          return;
        }
        if (this.simulation.isNearbyFanStore(human)) {
          soundEngine.click();
          this.callbacks.onOpenFanStore?.();
          return;
        }
        if (this.simulation.isNearbyRestaurant(human)) {
          soundEngine.click();
          this.callbacks.onOpenRestaurant?.();
          return;
        }
        const nearPyScreen = this.simulation.getNearbyPyScreen(human);
        if (nearPyScreen) {
          soundEngine.click();
          this.callbacks.onOpenPyScreen?.(nearPyScreen);
          return;
        }
      }
    }

    // Local footstep feedback
    if (Math.hypot(input.moveX, input.moveY) > 0.12) {
      soundEngine.footstep(this.simulation.mode === 'LOBBY' ? 'stone' : 'grass');
    }

    // Run 60FPS client prediction & remote interpolation
    this.simulation.clientPredictAndInterpolate(dt, input);

    // Send input to server at ~30Hz while active, or ~2Hz keepalive when completely idle
    this.sendAcc += dt;
    const hasDiscrete =
      input.actionJustPressed || input.placeJustPressed || input.interactJustPressed;
    const isIdle =
      Math.abs(input.moveX) < 0.01 &&
      Math.abs(input.moveY) < 0.01 &&
      !input.sprint &&
      !hasDiscrete;

    const minInterval = isIdle && this.wasIdle ? 0.5 : 0.032;

    if (hasDiscrete || this.sendAcc >= minInterval) {
      const stepDt = Math.min(0.05, this.sendAcc > 0 ? this.sendAcc : dt);
      this.sendAcc = 0;
      this.wasIdle = isIdle;
      this.inputSeq += 1;
      const packet = { ...input, seq: this.inputSeq };
      this.pendingInputs.push({ seq: this.inputSeq, input: packet, dt: stepDt });
      if (this.pendingInputs.length > 40) {
        this.pendingInputs.shift();
      }
      this.sendJson({
        type: 'input',
        input: packet,
      });
    }
  }

  public sendChat(text: string): void {
    const clean = text.replace(/[\r\n]+/g, ' ').trim().slice(0, 120);
    if (!clean) return;
    this.sendJson({ type: 'chat', text: clean });
  }

  public sendEmote(emoteId: EmoteId, flagId?: CheerFlagId): void {
    this.simulation.triggerPlayerEmote(this.profile.id, emoteId, flagId);
    this.sendJson({ type: 'emote', emoteId, flagId });
  }

  public stopEmote(): void {
    this.simulation.stopPlayerEmote(this.profile.id);
    this.sendJson({ type: 'stop_emote' });
  }

  public sendVoiceSignal(
    targetId: string,
    signalType: 'offer' | 'answer' | 'ice',
    data: unknown
  ): void {
    this.sendJson({ type: 'voice_signal', targetId, signalType, data });
  }

  public joinMode(mode: GameModeId, stadiumIndex?: number): void {
    this.queueRequested = mode.startsWith('DUEL_');
    this.lastQueueStatusKey = '';
    if (!mode.startsWith('DUEL_')) {
      this.expectedMode = mode;
      this.modeSwitchAt = Date.now();
    } else {
      this.expectedMode = null;
    }
    this.sendJson({ type: 'join_mode', mode, stadiumIndex });
  }

  public cancelQueue(): void {
    this.queueRequested = false;
    this.lastQueueStatusKey = '';
    this.sendJson({ type: 'cancel_queue' });
    this.callbacks.onQueueStatus?.(null);
  }

  public leaveToLobby(): void {
    this.queueRequested = false;
    this.lastQueueStatusKey = '';
    this.expectedMode = 'LOBBY';
    this.modeSwitchAt = Date.now();
    this.currentRoomId = 'lobby';
    this.sendJson({ type: 'leave_to_lobby' });
    this.callbacks.onQueueStatus?.(null);
  }

  public playAgain(): void {
    this.sendJson({ type: 'play_again' });
  }

  public buyShopItem(itemId: string): void {
    this.sendJson({ type: 'buy_shop', itemId });
  }

  public selectNextKeeper(playerId: string): void {
    this.sendJson({ type: 'select_keeper', keeperId: playerId });
  }

  public warpToStadium(index: number): void {
    this.sendJson({ type: 'warp_stadium', index });
  }

  public warpPyArenaZone(
    zone:
      | 'gate'
      | 'pitch'
      | 'ultras'
      | 'vip'
      | 'control'
      | 'reserve'
      | 'futsal'
      | 'basketball'
      | 'tennis'
      | 'fanzone'
      | 'restaurant'
      | 'store'
      | 'parking'
      | 'tunnel'
  ): void {
    this.sendJson({ type: 'pyarena_warp', zone });
  }

  public sendPyArenaControl(action: PyArenaControlAction): void {
    this.sendJson({ type: 'pyarena_control', action });
  }

  public equipPyArenaKit(side: 'A' | 'B'): void {
    soundEngine.pickup();
    if (this.simulation.mode === 'POTATOLIGA_PYARENA') {
      this.simulation.equipPyArenaKit(this.profile.id, side);
    }
    this.sendJson({ type: 'pyarena_equip_kit', side });
  }

  public equipPyArenaStoreItem(
    kind: 'kit' | 'scarf' | 'hat' | 'clear_all',
    side: 'A' | 'B' | null
  ): void {
    soundEngine.pickup();
    if (this.simulation.mode === 'POTATOLIGA_PYARENA') {
      this.simulation.equipPyArenaStoreItem(this.profile.id, kind, side);
    }
    this.sendJson({ type: 'pyarena_store_equip', kind, side });
  }

  public orderPyArenaFood(itemId: string): void {
    soundEngine.pickup();
    if (this.simulation.mode === 'POTATOLIGA_PYARENA') {
      this.simulation.orderPyArenaFood(this.profile.id, itemId);
    }
    this.sendJson({ type: 'pyarena_order_food', itemId });
  }

  public equipPyArenaRefKit(colorId: PyRefKitColorId | null): void {
    soundEngine.pickup();
    if (this.simulation.mode === 'POTATOLIGA_PYARENA') {
      this.simulation.equipPyArenaRefKit(this.profile.id, colorId);
    }
    this.sendJson({ type: 'pyarena_equip_ref_kit', colorId });
  }

  public triggerRefAction(action: 'yellow' | 'red' | 'whistle'): void {
    if (action === 'whistle') {
      soundEngine.whistle();
    } else {
      soundEngine.pickup();
    }
    if (this.simulation.mode === 'POTATOLIGA_PYARENA') {
      this.simulation.triggerRefAction(this.profile.id, action);
    }
    this.sendJson({ type: 'pyarena_ref_action', action });
  }

  public togglePyArenaCommentary(): void {
    soundEngine.pickup();
    if (this.simulation.mode === 'POTATOLIGA_PYARENA') {
      this.simulation.togglePyArenaCommentary(this.profile.id);
    }
    this.sendJson({ type: 'pyarena_commentary_toggle' });
  }

  public stopPyArenaCommentary(): void {
    soundEngine.click();
    if (this.simulation.mode === 'POTATOLIGA_PYARENA') {
      this.simulation.stopPyArenaCommentary(this.profile.id);
    }
    this.sendJson({ type: 'pyarena_commentary_stop' });
  }

  public submitQuizAnswer(choiceIndex: number): void {
    if (this.simulation.mode !== 'BRAIN_QUIZ') return;
    this.sendJson({ type: 'quiz_answer', choiceIndex });
  }

  public submitLogoDrawing(grid: string, ready = false): void {
    if (this.simulation.mode !== 'LOGO_BATTLE') return;
    this.sendJson({ type: 'logo_submit', grid, ready });
  }

  public submitLogoVote(targetId: string, rating: LogoVoteRating): void {
    if (this.simulation.mode !== 'LOGO_BATTLE') return;
    this.sendJson({ type: 'logo_vote', targetId, rating });
  }

  public updateProfile(profile: PlayerProfile): void {
    this.profile = profile;
    this.simulation.updatePlayerProfile(profile);
    this.sendJson({
      type: 'update_profile',
      displayName: profile.displayName,
      color: profile.color,
      kit: profile.kit || 'solid',
      hat: profile.hat || 'none',
      skinColor: profile.skinColor || '#dfb48c',
      hairStyle: profile.hairStyle || 'short',
      hairColor: profile.hairColor || '#141418',
      number: profile.number,
    });
  }

  public destroy(): void {
    this.closed = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
