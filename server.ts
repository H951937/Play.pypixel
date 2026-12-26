import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { GameSimulation, MODE_META } from './src/engine/gameSimulation.ts';
import { VALID_EMOTE_IDS } from './src/engine/emotes.ts';
import { VALID_CHEER_FLAG_IDS } from './src/engine/cheerFlags.ts';
import { VALID_HAIR_STYLE_IDS, VALID_HAT_IDS, VALID_KIT_IDS } from './src/engine/kits.ts';
import { isValidLogoVoteRating, sanitizeLogoGrid } from './src/engine/logoBattleBank.ts';
import {
  BUILT_IN_RANKS,
  BUILT_IN_RANK_MAP,
  OP_COMMANDS,
  normalizeRankId,
  parseRankColor,
  resolveRank,
} from './src/engine/ranks.ts';
import { PY_REF_KIT_BY_ID, canAccessPyArenaControl } from './src/engine/pyArenaUtils.ts';
import type { RankDefinition } from './src/engine/ranks.ts';
import type {
  ChatMessage,
  CheerFlagId,
  EmoteId,
  GameModeId,
  HairStyleId,
  HatId,
  InputState,
  KitId,
  PyArenaControlAction,
  PyRefKitColorId,
  ServerPopulationInfo,
} from './src/types/game.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'pypixelsa';
const OWNER_USERNAME = (process.env.OWNER_USERNAME || 'H95').trim().toLowerCase();
const OWNER_EMAIL = (process.env.OWNER_EMAIL || 'hsamalahdl216@gmail.com').trim().toLowerCase();
const RANKS_STORE_DIR = path.join(__dirname, 'data');
const RANKS_STORE_PATH = path.join(RANKS_STORE_DIR, 'server-ranks.json');

interface VerifiedFirebaseIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
}

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cachedGoogleCerts: Record<string, string> = {};
let cachedGoogleCertsExpiry = 0;

async function fetchGoogleCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && now < cachedGoogleCertsExpiry && Object.keys(cachedGoogleCerts).length > 0) {
    return cachedGoogleCerts;
  }
  try {
    const res = await fetch(GOOGLE_CERTS_URL);
    if (!res.ok) return cachedGoogleCerts;
    const data = (await res.json()) as Record<string, string>;
    if (data && typeof data === 'object') {
      cachedGoogleCerts = data;
      const cacheControl = res.headers.get('cache-control') || '';
      const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
      const maxAgeSec = maxAgeMatch ? Math.min(86400, Math.max(60, Number(maxAgeMatch[1]))) : 3600;
      cachedGoogleCertsExpiry = now + maxAgeSec * 1000;
    }
  } catch {
    // keep existing cache on transient network error
  }
  return cachedGoogleCerts;
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedFirebaseIdentity | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      iss?: string;
      aud?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };
    if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) return null;
    const expectedIss = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.iss !== expectedIss ||
      payload.aud !== FIREBASE_PROJECT_ID ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload.iat !== 'number' ||
      payload.iat > nowSec + 60
    ) {
      return null;
    }
    let certs = await fetchGoogleCerts(false);
    let cert = certs[header.kid];
    if (!cert) {
      certs = await fetchGoogleCerts(true);
      cert = certs[header.kid];
    }
    if (!cert) return null;
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    if (!verifier.verify(cert, parts[2], 'base64url')) return null;
    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '',
      emailVerified: payload.email_verified === true,
    };
  } catch {
    return null;
  }
}
const TICK_RATE = 30;
const BROADCAST_INTERVAL = 0.048; // ~20 Hz network snapshots backed by 30 Hz physics + 60 FPS client interpolation
const AOI_PLAYER_THRESHOLD = 24;
const AOI_HALF_W = 1280;
const AOI_HALF_H = 920;
const AOI_MAX_PLAYERS = 65;
const MAX_VOICE_PEERS = 12;
const VOICE_ENTER_DIST = 680;
const VOICE_EXIT_DIST = 840;

interface PersistedAccountState {
  rankId: string;
  isOp: boolean;
  muted?: boolean;
  coinsOverride?: number;
}

interface PersistedRankStore {
  customRanks: Record<string, RankDefinition>;
  accounts: Record<string, PersistedAccountState>;
}

interface ClientSession {
  ws: WebSocket;
  playerId: string;
  username: string;
  verifiedUid: string;
  verifiedEmail: string;
  isGuest: boolean;
  displayName: string;
  color: string;
  kit: KitId;
  hat: HatId;
  skinColor: string;
  hairStyle: HairStyleId;
  hairColor: string;
  rank: string;
  rankLabel: string;
  rankColors: string[];
  isOp: boolean;
  muted: boolean;
  coins: number;
  number: number;
  roomId: string | null;
  queuedMode: GameModeId | null;
  lastChatAt: number;
  lastEmoteAt: number;
  knownProfiles: Map<string, number>;
  lastBlocksVersion: number;
  lastPyImgRev: number;
  syncedVoicePeers: Set<string>;
}

interface RoomInstance {
  id: string;
  mode: GameModeId;
  sim: GameSimulation;
  clients: Set<ClientSession>;
  socketsByPlayerId: Map<string, Set<ClientSession>>;
  chatHistory: ChatMessage[];
  graceTimers: Map<string, ReturnType<typeof setTimeout>>;
}

const VALID_MODES = new Set<string>(Object.keys(MODE_META));

function sanitizeColor(raw: unknown, fallback = '#22c55e'): string {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
  return fallback;
}

function sanitizeHairStyle(raw: unknown): HairStyleId {
  if (typeof raw === 'string' && VALID_HAIR_STYLE_IDS.has(raw as HairStyleId)) {
    return raw as HairStyleId;
  }
  return 'short';
}

function sanitizeKit(raw: unknown): KitId {
  if (typeof raw === 'string' && VALID_KIT_IDS.has(raw)) {
    return raw as KitId;
  }
  return 'solid';
}

function sanitizeHat(raw: unknown): HatId {
  if (typeof raw === 'string' && VALID_HAT_IDS.has(raw)) {
    return raw as HatId;
  }
  return 'none';
}

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Player';
  const trimmed = raw.trim().slice(0, 16);
  return trimmed || 'Player';
}

function sanitizeNumber(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 10;
  return Math.max(1, Math.min(99, Math.round(n)));
}

function sanitizeChatText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n]+/g, ' ').trim().slice(0, 120);
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

class MultiplayerServer {
  private rooms = new Map<string, RoomInstance>();
  private queues = new Map<GameModeId, ClientSession[]>();
  private allClients = new Set<ClientSession>();
  private lastMatchRoomByPlayerId = new Map<string, string>();
  private rankStore: PersistedRankStore = { customRanks: {}, accounts: {} };
  private roomSeq = 1;
  private chatSeq = 1;
  private broadcastAcc = 0;
  private voiceSyncAcc = 0;
  private popAcc = 1;
  private cachedPopulation: ServerPopulationInfo = {
    totalOnline: 0,
    modeCounts: {},
    queueCounts: {},
  };

  constructor() {
    this.loadRankStore();
    this.createRoom('lobby', 'LOBBY');
    this.createRoom('open_world', 'OPEN_WORLD');
    this.createRoom('potatoliga_pyarena', 'POTATOLIGA_PYARENA');
  }

  private isPersistentRoom(roomId: string): boolean {
    return (
      roomId === 'lobby' ||
      roomId === 'open_world' ||
      roomId === 'potatoliga_pyarena'
    );
  }

  private loadRankStore(): void {
    try {
      if (fs.existsSync(RANKS_STORE_PATH)) {
        const raw = JSON.parse(fs.readFileSync(RANKS_STORE_PATH, 'utf8')) as Partial<PersistedRankStore>;
        this.rankStore = {
          customRanks: raw.customRanks && typeof raw.customRanks === 'object' ? raw.customRanks : {},
          accounts: raw.accounts && typeof raw.accounts === 'object' ? raw.accounts : {},
        };
      }
    } catch {
      this.rankStore = { customRanks: {}, accounts: {} };
    }
    // Ensure canonical Owner (hsamalahdl216@gmail.com / H95) is always saved as owner + OP
    const ownerEmailKey = `e:${OWNER_EMAIL}`;
    const existingEmail = this.rankStore.accounts[ownerEmailKey];
    let dirty = false;
    if (!existingEmail || existingEmail.rankId !== 'owner' || !existingEmail.isOp) {
      this.rankStore.accounts[ownerEmailKey] = {
        rankId: 'owner',
        isOp: true,
        muted: false,
        coinsOverride: existingEmail?.coinsOverride,
      };
      dirty = true;
    }
    const ownerKey = `u:${OWNER_USERNAME}`;
    const existing = this.rankStore.accounts[ownerKey];
    if (!existing || existing.rankId !== 'owner' || !existing.isOp) {
      this.rankStore.accounts[ownerKey] = {
        rankId: 'owner',
        isOp: true,
        muted: false,
        coinsOverride: existing?.coinsOverride,
      };
      dirty = true;
    }
    if (dirty) {
      this.saveRankStore();
    }
  }

  private saveRankStore(): void {
    try {
      fs.mkdirSync(RANKS_STORE_DIR, { recursive: true });
      fs.writeFileSync(RANKS_STORE_PATH, JSON.stringify(this.rankStore, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to persist rank store:', err);
    }
  }

  private getAccountStorageKey(username: string, playerId: string, isGuest: boolean): string {
    const cleanUser = username.trim().toLowerCase();
    if (!isGuest && cleanUser) return `u:${cleanUser}`;
    return `id:${playerId}`;
  }

  private isPrimaryOwner(client: ClientSession): boolean {
    if (client.isGuest) return false;
    return Boolean(client.verifiedEmail && client.verifiedEmail === OWNER_EMAIL);
  }

  private getAllRanksCatalog(): RankDefinition[] {
    return [
      ...BUILT_IN_RANKS.filter((r) => r.id !== 'player'),
      ...Object.values(this.rankStore.customRanks),
    ];
  }

  private applyAccountStateToClient(client: ClientSession): void {
    const isOwner = this.isPrimaryOwner(client);
    const key = this.getAccountStorageKey(client.username, client.playerId, client.isGuest);
    const emailKey = client.verifiedEmail ? `e:${client.verifiedEmail}` : '';
    const stored =
      (emailKey ? this.rankStore.accounts[emailKey] : undefined) ||
      this.rankStore.accounts[key] ||
      this.rankStore.accounts[`id:${client.playerId}`];

    let rankId = isOwner ? 'owner' : stored?.rankId || 'player';
    const def = resolveRank(rankId, this.rankStore.customRanks);
    if (def.id !== rankId && rankId !== 'player') {
      rankId = def.id;
    }

    client.rank = def.id;
    client.rankLabel = def.label;
    client.rankColors = [...def.colors];
    client.isOp = isOwner || Boolean(stored?.isOp);
    client.muted = isOwner ? false : Boolean(stored?.muted);
    if (stored?.coinsOverride !== undefined) {
      client.coins = Math.max(0, Math.round(stored.coinsOverride));
    }
  }

  private syncClientAccountPacket(client: ClientSession, includeCoins = false): void {
    this.sendJson(client.ws, {
      type: 'account_sync',
      rank: client.rank,
      rankLabel: client.rankLabel,
      rankColors: client.rankColors,
      isOp: client.isOp,
      ...(includeCoins ? { coins: client.coins } : {}),
    });
  }

  private broadcastRanksCatalog(): void {
    const payload = JSON.stringify({
      type: 'ranks_catalog',
      ranks: this.getAllRanksCatalog(),
    });
    for (const c of this.allClients) {
      this.safeSendRaw(c.ws, payload, 64 * 1024);
    }
  }

  private sendSystemFeedback(client: ClientSession, text: string): void {
    const now = Date.now();
    const sysMsg: ChatMessage = {
      id: `sys_${now}_${this.chatSeq++}`,
      senderId: 'system',
      senderName: 'SYSTEM',
      senderNumber: 0,
      senderColor: '#facc15',
      text,
      channel: 'system',
      timestamp: now,
    };
    this.sendJson(client.ws, { type: 'chat_message', message: sysMsg });
  }

  private broadcastSystemAnnouncement(text: string): void {
    const now = Date.now();
    const sysMsg: ChatMessage = {
      id: `sys_${now}_${this.chatSeq++}`,
      senderId: 'system',
      senderName: 'ANNOUNCEMENT',
      senderNumber: 0,
      senderColor: '#22c55e',
      text,
      channel: 'system',
      timestamp: now,
    };
    for (const room of this.rooms.values()) {
      room.chatHistory.push(sysMsg);
      if (room.chatHistory.length > 35) room.chatHistory.shift();
      const payload = JSON.stringify({ type: 'chat_message', message: sysMsg });
      for (const c of room.clients) {
        this.safeSendRaw(c.ws, payload, 64 * 1024);
      }
    }
  }

  private findOnlineTarget(query: string): ClientSession | null {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    for (const c of this.allClients) {
      if (!c.playerId) continue;
      if (c.username.toLowerCase() === q || c.displayName.toLowerCase() === q) {
        return c;
      }
    }
    for (const c of this.allClients) {
      if (!c.playerId) continue;
      if (c.username.toLowerCase().startsWith(q) || c.displayName.toLowerCase().startsWith(q)) {
        return c;
      }
    }
    return null;
  }

  private refreshOnlineRankHolders(rankId: string): void {
    for (const c of this.allClients) {
      if (!c.playerId) continue;
      if (c.rank === rankId) {
        const def = resolveRank(rankId, this.rankStore.customRanks);
        c.rank = def.id;
        c.rankLabel = def.label;
        c.rankColors = [...def.colors];
        this.syncClientAccountPacket(c, false);
        if (c.roomId) {
          this.rooms.get(c.roomId)?.sim.updatePlayerProfile({
            id: c.playerId,
            displayName: c.displayName,
            color: c.color,
            kit: c.kit,
            hat: c.hat,
            skinColor: c.skinColor,
            hairStyle: c.hairStyle,
            hairColor: c.hairColor,
            rank: c.rank,
            rankLabel: c.rankLabel,
            rankColors: c.rankColors,
            number: c.number,
          });
        }
      }
    }
  }

  private safeSendRaw(ws: WebSocket, payload: string, maxBuf = 128 * 1024): void {
    try {
      if (ws.readyState === WebSocket.OPEN && ws.bufferedAmount < maxBuf) {
        ws.send(payload);
      }
    } catch {
      // ignore closed-socket race
    }
  }

  private createRoom(id: string, mode: GameModeId): RoomInstance {
    const room: RoomInstance = {
      id,
      mode,
      sim: new GameSimulation(mode),
      clients: new Set(),
      socketsByPlayerId: new Map(),
      chatHistory: [],
      graceTimers: new Map(),
    };
    this.rooms.set(id, room);
    return room;
  }

  public addClient(ws: WebSocket): ClientSession {
    const client: ClientSession = {
      ws,
      playerId: '',
      username: '',
      verifiedUid: '',
      verifiedEmail: '',
      isGuest: true,
      displayName: 'Player',
      color: '#22c55e',
      kit: 'solid',
      hat: 'none',
      skinColor: '#dfb48c',
      hairStyle: 'short',
      hairColor: '#141418',
      rank: 'player',
      rankLabel: '',
      rankColors: [],
      isOp: false,
      muted: false,
      coins: 150,
      number: 10,
      roomId: null,
      queuedMode: null,
      lastChatAt: 0,
      lastEmoteAt: 0,
      knownProfiles: new Map(),
      lastBlocksVersion: -1,
      lastPyImgRev: 0,
      syncedVoicePeers: new Set(),
    };
    this.allClients.add(client);
    return client;
  }

  public removeClient(client: ClientSession): void {
    this.leaveQueue(client);
    // Keep a short grace window for active match rooms on transient WS disconnect
    this.leaveCurrentRoom(client, true);
    this.allClients.delete(client);
  }

  private leaveQueue(client: ClientSession): void {
    if (!client.queuedMode) return;
    const q = this.queues.get(client.queuedMode);
    if (q) {
      const idx = q.indexOf(client);
      if (idx !== -1) q.splice(idx, 1);
      if (q.length === 0) this.queues.delete(client.queuedMode);
    }
    client.queuedMode = null;
  }

  private finalizePlayerRemovalFromRoom(room: RoomInstance, playerId: string): void {
    const existingTimer = room.graceTimers.get(playerId);
    if (existingTimer) {
      clearTimeout(existingTimer);
      room.graceTimers.delete(playerId);
    }
    room.sim.removePlayer(playerId);
    if (this.lastMatchRoomByPlayerId.get(playerId) === room.id) {
      this.lastMatchRoomByPlayerId.delete(playerId);
    }
    const leftMsg = JSON.stringify({
      type: 'voice_peer_left',
      peerId: playerId,
    });
    for (const other of room.clients) {
      if (other.syncedVoicePeers.has(playerId) || room.clients.size <= 16) {
        other.syncedVoicePeers.delete(playerId);
        this.safeSendRaw(other.ws, leftMsg, 64 * 1024);
      }
    }
    if (
      !this.isPersistentRoom(room.id) &&
      room.clients.size === 0 &&
      room.graceTimers.size === 0
    ) {
      this.rooms.delete(room.id);
    }
  }

  private leaveCurrentRoom(client: ClientSession, allowGrace = false): void {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (room) {
      room.clients.delete(client);
      if (client.playerId) {
        const set = room.socketsByPlayerId.get(client.playerId);
        if (set) {
          set.delete(client);
          if (set.size === 0) {
            room.socketsByPlayerId.delete(client.playerId);
          }
        }
        const stillInRoom = room.socketsByPlayerId.has(client.playerId);
        if (!stillInRoom) {
          const isMatchRoom = !this.isPersistentRoom(room.id);
          if (allowGrace && isMatchRoom && room.sim.phase !== 'ENDED') {
            this.lastMatchRoomByPlayerId.set(client.playerId, room.id);
            const oldTimer = room.graceTimers.get(client.playerId);
            if (oldTimer) clearTimeout(oldTimer);
            const pid = client.playerId;
            const timer = setTimeout(() => {
              room.graceTimers.delete(pid);
              if (!room.socketsByPlayerId.has(pid)) {
                this.finalizePlayerRemovalFromRoom(room, pid);
              }
            }, 20000);
            room.graceTimers.set(pid, timer);
          } else {
            this.finalizePlayerRemovalFromRoom(room, client.playerId);
          }
        }
      } else if (
        !this.isPersistentRoom(room.id) &&
        room.clients.size === 0 &&
        room.graceTimers.size === 0
      ) {
        this.rooms.delete(room.id);
      }
    }
    client.roomId = null;
    client.knownProfiles.clear();
    client.lastBlocksVersion = -1;
    client.lastPyImgRev = 0;
    client.syncedVoicePeers.clear();
  }

  private joinRoom(client: ClientSession, room: RoomInstance): void {
    this.leaveQueue(client);
    this.leaveCurrentRoom(client, false);
    client.roomId = room.id;
    client.knownProfiles.clear();
    client.lastBlocksVersion = -1;
    client.lastPyImgRev = 0;
    client.syncedVoicePeers.clear();

    if (client.playerId) {
      const pendingTimer = room.graceTimers.get(client.playerId);
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        room.graceTimers.delete(client.playerId);
      }
      if (!this.isPersistentRoom(room.id)) {
        this.lastMatchRoomByPlayerId.set(client.playerId, room.id);
      } else {
        this.lastMatchRoomByPlayerId.delete(client.playerId);
      }
    }

    room.clients.add(client);
    if (client.playerId) {
      let set = room.socketsByPlayerId.get(client.playerId);
      if (!set) {
        set = new Set();
        room.socketsByPlayerId.set(client.playerId, set);
      }
      set.add(client);
    }

    const joinedPlayer = room.sim.addPlayer({
      id: client.playerId,
      displayName: client.displayName,
      color: client.color,
      kit: client.kit,
      hat: client.hat,
      skinColor: client.skinColor,
      hairStyle: client.hairStyle,
      hairColor: client.hairColor,
      rank: client.rank,
      rankLabel: client.rankLabel,
      rankColors: client.rankColors,
      number: client.number,
    });

    this.sendJson(client.ws, {
      type: 'chat_history',
      messages: room.chatHistory,
    });

    // Sync room voice peers for WebRTC proximity audio (capped in crowded rooms)
    if (room.clients.size <= 16) {
      const peerIds: string[] = [];
      const joinedMsg = JSON.stringify({ type: 'voice_peer_joined', peerId: client.playerId });
      for (const other of room.clients) {
        if (other !== client && other.playerId && other.playerId !== client.playerId) {
          peerIds.push(other.playerId);
          client.syncedVoicePeers.add(other.playerId);
          if (!other.syncedVoicePeers.has(client.playerId)) {
            other.syncedVoicePeers.add(client.playerId);
            this.safeSendRaw(other.ws, joinedMsg, 64 * 1024);
          }
        }
      }
      this.sendJson(client.ws, {
        type: 'voice_peers',
        peers: peerIds,
      });
    } else {
      this.syncClientProximityVoicePeers(room, client, joinedPlayer.x, joinedPlayer.y, true);
    }
  }

  private syncClientProximityVoicePeers(
    room: RoomInstance,
    client: ClientSession,
    cx: number,
    cy: number,
    forceSend = false
  ): void {
    const commId =
      room.mode === 'POTATOLIGA_PYARENA' ? room.sim.pyArena?.commentatorId ?? null : null;
    const isCommentator = Boolean(commId && client.playerId === commId);
    const candidates: { id: string; distSq: number }[] = [];
    const seenIds = new Set<string>();

    if (isCommentator) {
      for (const other of room.clients) {
        if (other !== client && other.playerId && !seenIds.has(other.playerId)) {
          seenIds.add(other.playerId);
          candidates.push({ id: other.playerId, distSq: 0 });
        }
      }
    } else {
      if (commId && commId !== client.playerId) {
        seenIds.add(commId);
        candidates.push({ id: commId, distSq: -1 });
      }
      const nearby = room.sim.queryNearbyPlayers(cx, cy, VOICE_EXIT_DIST, VOICE_EXIT_DIST, 32, client.playerId);
      for (let i = 0; i < nearby.length; i++) {
        const p = nearby[i];
        if (p.id === client.playerId || seenIds.has(p.id)) continue;
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dSq = dx * dx + dy * dy;
        const maxR = client.syncedVoicePeers.has(p.id) ? VOICE_EXIT_DIST : VOICE_ENTER_DIST;
        if (dSq <= maxR * maxR) {
          seenIds.add(p.id);
          candidates.push({ id: p.id, distSq: dSq });
        }
      }
      if (candidates.length > MAX_VOICE_PEERS) {
        candidates.sort((a, b) => a.distSq - b.distSq);
        candidates.length = MAX_VOICE_PEERS;
      }
    }

    let changed = forceSend || candidates.length !== client.syncedVoicePeers.size;
    if (!changed) {
      for (let i = 0; i < candidates.length; i++) {
        if (!client.syncedVoicePeers.has(candidates[i].id)) {
          changed = true;
          break;
        }
      }
    }
    if (!changed) return;

    client.syncedVoicePeers.clear();
    const peers: string[] = new Array(candidates.length);
    for (let i = 0; i < candidates.length; i++) {
      peers[i] = candidates[i].id;
      client.syncedVoicePeers.add(candidates[i].id);
    }
    this.sendJson(client.ws, { type: 'voice_peers', peers });
  }

  private handleJoinMode(client: ClientSession, mode: GameModeId): void {
    if (!client.playerId) return;
    if (mode === 'LOBBY') {
      const lobby = this.rooms.get('lobby')!;
      this.joinRoom(client, lobby);
      return;
    }
    if (mode === 'OPEN_WORLD') {
      const ow = this.rooms.get('open_world')!;
      this.joinRoom(client, ow);
      return;
    }
    if (mode === 'POTATOLIGA_PYARENA') {
      const pyArenaRoom = this.rooms.get('potatoliga_pyarena')!;
      this.joinRoom(client, pyArenaRoom);
      return;
    }

    const meta = MODE_META[mode];
    if (meta.isDuelQueue) {
      // Enter server matchmaking queue
      this.leaveQueue(client);
      let q = this.queues.get(mode);
      if (!q) {
        q = [];
        this.queues.set(mode, q);
      }
      q.push(client);
      client.queuedMode = mode;

      if (q.length >= meta.minPlayers) {
        const matched = q.splice(0, meta.minPlayers);
        if (q.length === 0) this.queues.delete(mode);
        const roomId = `match_${mode}_${this.roomSeq++}`;
        const room = this.createRoom(roomId, mode);
        for (const c of matched) {
          c.queuedMode = null;
          this.joinRoom(c, room);
          this.sendJson(c.ws, { type: 'queue_matched', mode, roomId });
        }
        room.sim.startMatchSetup();
      } else {
        this.sendJson(client.ws, {
          type: 'queue_status',
          mode,
          inQueue: q.length,
          needed: meta.minPlayers,
        });
      }
      return;
    }

    let targetRoom: RoomInstance | null = null;
    for (const r of this.rooms.values()) {
      if (
        r.mode === mode &&
        r.sim.phase === 'WAITING' &&
        r.clients.size < meta.maxPlayers
      ) {
        targetRoom = r;
        break;
      }
    }
    if (!targetRoom) {
      targetRoom = this.createRoom(`match_${mode}_${this.roomSeq++}`, mode);
    }
    this.joinRoom(client, targetRoom);
  }

  public handleMessage(client: ClientSession, rawText: string): void {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return;
    }
    const type = msg.type;
    if (typeof type !== 'string') return;

    if (type === 'hello') {
      const rawId = typeof msg.playerId === 'string' ? msg.playerId.trim().slice(0, 48) : '';
      if (!rawId) return;
      const rawToken = typeof msg.idToken === 'string' ? msg.idToken.trim() : '';

      const finalizeHello = (verified: VerifiedFirebaseIdentity | null) => {
        if (client.ws.readyState !== WebSocket.OPEN) return;

        const effectiveIsGuest = Boolean(msg.isGuest);
        const verifiedUid = !effectiveIsGuest && verified ? verified.uid : '';
        const verifiedEmail =
          !effectiveIsGuest && verified && verified.emailVerified ? verified.email : '';
        const effectiveId = verifiedUid || rawId;

        let preservedRoomId: string | null = null;

        // Evict any older/zombie socket for the same playerId before joining
        for (const other of Array.from(this.allClients)) {
          if (other !== client && other.playerId === effectiveId) {
            if (other.roomId && other.roomId !== 'lobby') {
              preservedRoomId = other.roomId;
            }
            this.leaveQueue(other);
            this.leaveCurrentRoom(other, true);
            other.playerId = '';
            this.allClients.delete(other);
            try {
              other.ws.close(4000, 'Session replaced');
            } catch {
              // ignore
            }
          }
        }

        client.playerId = effectiveId;
        client.verifiedUid = verifiedUid;
        client.verifiedEmail = verifiedEmail;
        client.username =
          typeof msg.username === 'string' ? msg.username.trim().slice(0, 24) : '';
        client.isGuest = effectiveIsGuest;
        client.displayName = sanitizeName(msg.displayName);
        client.color = sanitizeColor(msg.color, '#22c55e');
        client.kit = sanitizeKit(msg.kit);
        client.hat = sanitizeHat(msg.hat);
        client.skinColor = sanitizeColor(msg.skinColor, '#dfb48c');
        client.hairStyle = sanitizeHairStyle(msg.hairStyle);
        client.hairColor = sanitizeColor(msg.hairColor, '#141418');
        client.number = sanitizeNumber(msg.number);
        client.coins = Math.max(0, Math.min(99999999, Math.round(Number(msg.coins) || 150)));
        this.applyAccountStateToClient(client);

        const requestedRoomId =
          typeof msg.reconnectRoomId === 'string' ? msg.reconnectRoomId.trim().slice(0, 64) : '';
        const candidateRoomId =
          requestedRoomId || preservedRoomId || this.lastMatchRoomByPlayerId.get(effectiveId) || '';
        const candidateRoom =
          candidateRoomId && candidateRoomId !== 'lobby' ? this.rooms.get(candidateRoomId) : undefined;

        const targetRoom =
          candidateRoom &&
          (candidateRoom.id === 'open_world' ||
            candidateRoom.id === 'potatoliga_pyarena' ||
            candidateRoom.sim.phase !== 'ENDED')
            ? candidateRoom
            : this.rooms.get('lobby')!;

        this.joinRoom(client, targetRoom);
        this.sendJson(client.ws, {
          type: 'welcome',
          playerId: client.playerId,
          roomId: targetRoom.id,
        });
        this.sendJson(client.ws, {
          type: 'ranks_catalog',
          ranks: this.getAllRanksCatalog(),
        });
        const acctKey = this.getAccountStorageKey(client.username, client.playerId, client.isGuest);
        const hasCoinsOverride = this.rankStore.accounts[acctKey]?.coinsOverride !== undefined;
        this.syncClientAccountPacket(client, hasCoinsOverride);
      };

      if (rawToken && !msg.isGuest) {
        void verifyFirebaseIdToken(rawToken).then((verified) => finalizeHello(verified));
      } else {
        finalizeHello(null);
      }
      return;
    }

    if (!client.playerId) return;

    if (type === 'resync') {
      client.knownProfiles.clear();
      client.lastBlocksVersion = -1;
      return;
    }

    if (type === 'update_profile') {
      client.displayName = sanitizeName(msg.displayName);
      client.color = sanitizeColor(msg.color, '#22c55e');
      client.kit = sanitizeKit(msg.kit);
      client.hat = sanitizeHat(msg.hat);
      client.skinColor = sanitizeColor(msg.skinColor, '#dfb48c');
      client.hairStyle = sanitizeHairStyle(msg.hairStyle);
      client.hairColor = sanitizeColor(msg.hairColor, '#141418');
      client.number = sanitizeNumber(msg.number);
      if (client.roomId) {
        this.rooms.get(client.roomId)?.sim.updatePlayerProfile({
          id: client.playerId,
          displayName: client.displayName,
          color: client.color,
          kit: client.kit,
          hat: client.hat,
          skinColor: client.skinColor,
          hairStyle: client.hairStyle,
          hairColor: client.hairColor,
          rank: client.rank,
          rankLabel: client.rankLabel,
          rankColors: client.rankColors,
          number: client.number,
        });
      }
      return;
    }

    if (type === 'input') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room) return;
      const input = msg.input as InputState | undefined;
      if (!input || typeof input !== 'object') return;
      if (!room.sim.hasPlayer(client.playerId)) {
        room.sim.addPlayer({
          id: client.playerId,
          displayName: client.displayName,
          color: client.color,
          kit: client.kit,
          hat: client.hat,
          skinColor: client.skinColor,
          hairStyle: client.hairStyle,
          hairColor: client.hairColor,
          rank: client.rank,
          rankLabel: client.rankLabel,
          rankColors: client.rankColors,
          number: client.number,
        });
      }
      room.sim.setPlayerInput(client.playerId, input);
      return;
    }

    if (type === 'join_mode') {
      const mode = msg.mode;
      if (typeof mode !== 'string' || !VALID_MODES.has(mode)) return;
      this.handleJoinMode(client, mode as GameModeId);
      if (typeof msg.stadiumIndex === 'number' && mode === 'OPEN_WORLD' && client.roomId) {
        const idx = Math.max(0, Math.min(19, Math.floor(msg.stadiumIndex)));
        this.rooms.get(client.roomId)?.sim.warpPlayerToStadium(client.playerId, idx);
      }
      return;
    }

    if (type === 'cancel_queue') {
      this.leaveQueue(client);
      return;
    }

    if (type === 'leave_to_lobby') {
      this.leaveQueue(client);
      const lobby = this.rooms.get('lobby')!;
      this.joinRoom(client, lobby);
      return;
    }

    if (type === 'play_again') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room) return;
      if (room.sim.phase === 'ENDED') {
        room.sim.resetEndedMatch();
      }
      return;
    }

    if (type === 'buy_shop') {
      if (!client.roomId || typeof msg.itemId !== 'string') return;
      this.rooms.get(client.roomId)?.sim.buyShopItem(client.playerId, msg.itemId);
      return;
    }

    if (type === 'select_keeper') {
      if (!client.roomId || typeof msg.keeperId !== 'string') return;
      this.rooms.get(client.roomId)?.sim.selectNextKeeper(client.playerId, msg.keeperId);
      return;
    }

    if (type === 'warp_stadium') {
      if (!client.roomId || typeof msg.index !== 'number') return;
      const idx = Math.max(0, Math.min(19, Math.floor(msg.index)));
      this.rooms.get(client.roomId)?.sim.warpPlayerToStadium(client.playerId, idx);
      return;
    }

    if (type === 'pyarena_warp') {
      if (!client.roomId || typeof msg.zone !== 'string') return;
      const room = this.rooms.get(client.roomId);
      if (!room || room.mode !== 'POTATOLIGA_PYARENA') return;
      const allowedZones = new Set([
        'gate',
        'pitch',
        'ultras',
        'vip',
        'control',
        'reserve',
        'futsal',
        'basketball',
        'tennis',
        'fanzone',
        'restaurant',
        'store',
        'parking',
        'tunnel',
      ]);
      if (!allowedZones.has(msg.zone)) return;
      const z = msg.zone as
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
        | 'tunnel';
      if (z === 'control' && !canAccessPyArenaControl(client.rank, client.isOp)) {
        const deniedMsg = 'غير مسموح لغير المصرحين بالدخول >:(';
        this.sendJson(client.ws, { type: 'control_denied', message: deniedMsg });
        return;
      }
      room.sim.warpPyArenaZone(client.playerId, z);
      return;
    }

    if (type === 'pyarena_control') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room || room.mode !== 'POTATOLIGA_PYARENA') return;
      if (!canAccessPyArenaControl(client.rank, client.isOp)) {
        const deniedMsg = 'غير مسموح لغير المصرحين بالدخول >:(';
        this.sendJson(client.ws, { type: 'control_denied', message: deniedMsg });
        this.sendSystemFeedback(client, deniedMsg);
        return;
      }
      const action = msg.action as PyArenaControlAction | undefined;
      if (!action || typeof action !== 'object' || typeof action.kind !== 'string') return;
      const res = room.sim.applyPyArenaControl(action);
      if (!res.ok && res.error) {
        this.sendJson(client.ws, { type: 'control_error', message: res.error });
        this.sendSystemFeedback(client, res.error);
      }
      return;
    }

    if (type === 'pyarena_equip_kit') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room || room.mode !== 'POTATOLIGA_PYARENA') return;
      const side = msg.side === 'B' ? 'B' : msg.side === 'A' ? 'A' : null;
      if (!side) return;
      room.sim.equipPyArenaKit(client.playerId, side);
      return;
    }

    if (type === 'pyarena_store_equip') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room || room.mode !== 'POTATOLIGA_PYARENA') return;
      const kind = msg.kind;
      if (kind !== 'kit' && kind !== 'scarf' && kind !== 'hat' && kind !== 'clear_all') return;
      const side = msg.side === 'A' || msg.side === 'B' ? msg.side : null;
      room.sim.equipPyArenaStoreItem(client.playerId, kind, side);
      return;
    }

    if (type === 'pyarena_order_food') {
      if (!client.roomId || typeof msg.itemId !== 'string') return;
      const room = this.rooms.get(client.roomId);
      if (!room || room.mode !== 'POTATOLIGA_PYARENA') return;
      room.sim.orderPyArenaFood(client.playerId, msg.itemId);
      return;
    }

    if (type === 'pyarena_equip_ref_kit') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room || room.mode !== 'POTATOLIGA_PYARENA') return;
      if (msg.colorId === null) {
        room.sim.equipPyArenaRefKit(client.playerId, null);
        return;
      }
      if (typeof msg.colorId !== 'string' || !(msg.colorId in PY_REF_KIT_BY_ID)) return;
      room.sim.equipPyArenaRefKit(client.playerId, msg.colorId as PyRefKitColorId);
      return;
    }

    if (type === 'pyarena_ref_action') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room || room.mode !== 'POTATOLIGA_PYARENA') return;
      const act = msg.action;
      if (act !== 'yellow' && act !== 'red' && act !== 'whistle') return;
      room.sim.triggerRefAction(client.playerId, act);
      return;
    }

    if (type === 'pyarena_commentary_toggle') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room || room.mode !== 'POTATOLIGA_PYARENA') return;
      const res = room.sim.togglePyArenaCommentary(client.playerId);
      if (res.ok && room.clients.size > 16) {
        for (const c of room.clients) {
          const sp = room.sim.getPlayerById(c.playerId);
          if (sp) this.syncClientProximityVoicePeers(room, c, sp.x, sp.y);
        }
      }
      return;
    }

    if (type === 'pyarena_commentary_stop') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room || room.mode !== 'POTATOLIGA_PYARENA') return;
      const stopped = room.sim.stopPyArenaCommentary(client.playerId);
      if (stopped && room.clients.size > 16) {
        for (const c of room.clients) {
          const sp = room.sim.getPlayerById(c.playerId);
          if (sp) this.syncClientProximityVoicePeers(room, c, sp.x, sp.y);
        }
      }
      return;
    }

    if (type === 'quiz_answer') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room || room.mode !== 'BRAIN_QUIZ') return;
      const idx = Number(msg.choiceIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx > 3) return;
      room.sim.submitQuizAnswer(client.playerId, idx);
      return;
    }

    if (type === 'logo_submit') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room || room.mode !== 'LOGO_BATTLE') return;
      const grid = sanitizeLogoGrid(msg.grid);
      const ready = Boolean(msg.ready);
      room.sim.submitLogoDrawing(client.playerId, grid, ready);
      return;
    }

    if (type === 'logo_vote') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room || room.mode !== 'LOGO_BATTLE') return;
      const targetId = typeof msg.targetId === 'string' ? msg.targetId : '';
      if (!targetId || !isValidLogoVoteRating(msg.rating)) return;
      room.sim.submitLogoVote(client.playerId, targetId, msg.rating);
      return;
    }

    if (type === 'chat') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room) return;
      const text = sanitizeChatText(msg.text);
      if (!text) return;

      if (text.startsWith('/')) {
        this.handleSlashCommand(client, room, text);
        return;
      }

      if (client.muted && !client.isOp && client.rank !== 'owner') {
        this.sendSystemFeedback(client, 'تم كتمك في الشات من قِبل المشرف.');
        return;
      }

      const now = Date.now();
      if (now - client.lastChatAt < 350) return;
      client.lastChatAt = now;

      const chatMsg: ChatMessage = {
        id: `msg_${now}_${this.chatSeq++}`,
        senderId: client.playerId,
        senderName: client.displayName,
        senderNumber: client.number,
        senderColor: client.color,
        ...(client.rankLabel
          ? {
              senderRankId: client.rank,
              senderRankLabel: client.rankLabel,
              senderRankColors: client.rankColors,
            }
          : {}),
        text,
        channel: 'room',
        timestamp: now,
      };
      room.chatHistory.push(chatMsg);
      if (room.chatHistory.length > 35) {
        room.chatHistory.shift();
      }
      const payload = JSON.stringify({ type: 'chat_message', message: chatMsg });
      for (const c of room.clients) {
        this.safeSendRaw(c.ws, payload, 64 * 1024);
      }
      return;
    }

    if (type === 'emote') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room) return;
      if (typeof msg.emoteId !== 'string' || !VALID_EMOTE_IDS.has(msg.emoteId)) return;
      const now = Date.now();
      if (now - client.lastEmoteAt < 450) return;
      client.lastEmoteAt = now;
      const flagId =
        typeof msg.flagId === 'string' && VALID_CHEER_FLAG_IDS.has(msg.flagId)
          ? (msg.flagId as CheerFlagId)
          : undefined;
      room.sim.triggerPlayerEmote(client.playerId, msg.emoteId as EmoteId, flagId);
      return;
    }

    if (type === 'stop_emote') {
      if (!client.roomId) return;
      const room = this.rooms.get(client.roomId);
      if (!room) return;
      room.sim.stopPlayerEmote(client.playerId);
      return;
    }

    if (type === 'voice_signal') {
      if (!client.roomId || typeof msg.targetId !== 'string' || typeof msg.signalType !== 'string') {
        return;
      }
      const room = this.rooms.get(client.roomId);
      if (!room) return;
      const targets = room.socketsByPlayerId.get(msg.targetId);
      if (!targets) return;
      const payload = JSON.stringify({
        type: 'voice_signal',
        fromId: client.playerId,
        signalType: msg.signalType,
        data: msg.data,
      });
      for (const target of targets) {
        this.safeSendRaw(target.ws, payload, 64 * 1024);
      }
      return;
    }
  }

  private handleSlashCommand(client: ClientSession, room: RoomInstance, rawText: string): void {
    // Strict authorization check: ONLY Owner (H95) or players with OP can run commands
    if (!client.isOp && client.rank !== 'owner') {
      this.sendSystemFeedback(client, 'لا يمكنك استخدام الأوامر. الأوامر متاحة للأونر ومن معه OP فقط.');
      return;
    }

    const body = rawText.slice(1).trim();
    if (!body) {
      this.sendSystemFeedback(client, 'اكتب /help لعرض جميع الأوامر المتاحة.');
      return;
    }

    const parts = body.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    if (cmd === 'help') {
      const list = OP_COMMANDS.map((c) => c.usage).join(' · ');
      this.sendSystemFeedback(client, `الأوامر: ${list}`);
      return;
    }

    if (cmd === 'ranks') {
      const labels = this.getAllRanksCatalog()
        .map((r) => `${r.label} (${r.id})`)
        .join(', ');
      this.sendSystemFeedback(client, `الرتب المتاحة: ${labels}`);
      return;
    }

    if (cmd === 'newsgroup' || cmd === 'newgroup' || cmd === 'createrank') {
      const rankName = args[0]?.trim();
      const rawColorTokens = args
        .slice(1)
        .flatMap((tok) => tok.split(/[,+،]/))
        .map((s) => s.trim())
        .filter(Boolean);

      if (!rankName || rawColorTokens.length === 0) {
        this.sendSystemFeedback(
          client,
          'الاستخدام: /newsgroup <الرتبة> <لون1> [لون2] [لون3] — مثال: /newsgroup Hero red gold white'
        );
        return;
      }

      if (rawColorTokens.length > 3) {
        this.sendSystemFeedback(client, 'يمكن دمج حتى 3 ألوان كحد أقصى للرتبة.');
        return;
      }

      const id = normalizeRankId(rankName);
      if (!id || id.length > 16) {
        this.sendSystemFeedback(client, 'اسم الرتبة غير صالح (بحد أقصى 16 حرفاً).');
        return;
      }
      if (BUILT_IN_RANK_MAP[id]) {
        this.sendSystemFeedback(client, `الرتبة "${id}" أساسية وموجودة بالفعل. اختر اسماً جديداً.`);
        return;
      }

      const parsedColors: string[] = [];
      for (const tok of rawColorTokens) {
        const hex = parseRankColor(tok);
        if (!hex) {
          this.sendSystemFeedback(
            client,
            `لون غير معروف: "${tok}". استخدم: أحمر/red، أخضر/green، أزرق/blue، أصفر/yellow، ذهبي/gold، وردي/pink، تركوازي/turquoise، أبيض/white أو #hex`
          );
          return;
        }
        parsedColors.push(hex);
      }

      const cleanLabel = rankName.replace(/[\[\]]/g, '').slice(0, 14).toUpperCase();
      const created: RankDefinition = {
        id,
        label: cleanLabel || id.toUpperCase(),
        colors: parsedColors,
        builtIn: false,
      };
      this.rankStore.customRanks[id] = created;
      this.saveRankStore();
      this.broadcastRanksCatalog();
      this.refreshOnlineRankHolders(id);
      this.sendSystemFeedback(
        client,
        `تم إنشاء الرتبة [${created.label}] بـ ${parsedColors.length} ألوان: ${parsedColors.join(' + ')}`
      );
      return;
    }

    if (cmd === 'delgroup' || cmd === 'delrank') {
      const rawRank = args[0];
      if (!rawRank) {
        this.sendSystemFeedback(client, 'الاستخدام: /delgroup <اسم الرتبة>');
        return;
      }
      const id = normalizeRankId(rawRank);
      if (!this.rankStore.customRanks[id]) {
        this.sendSystemFeedback(client, `لا توجد رتبة مخصصة باسم "${rawRank}".`);
        return;
      }
      delete this.rankStore.customRanks[id];
      for (const acc of Object.values(this.rankStore.accounts)) {
        if (acc.rankId === id) acc.rankId = 'player';
      }
      this.saveRankStore();
      this.broadcastRanksCatalog();
      for (const c of this.allClients) {
        if (c.rank === id) {
          this.applyAccountStateToClient(c);
          this.syncClientAccountPacket(c, false);
          if (c.roomId) {
            this.rooms.get(c.roomId)?.sim.updatePlayerProfile({
              id: c.playerId,
              displayName: c.displayName,
              color: c.color,
              kit: c.kit,
              hat: c.hat,
              skinColor: c.skinColor,
              hairStyle: c.hairStyle,
              hairColor: c.hairColor,
              rank: c.rank,
              rankLabel: c.rankLabel,
              rankColors: c.rankColors,
              number: c.number,
            });
          }
        }
      }
      this.sendSystemFeedback(client, `تم حذف الرتبة المخصصة "${id}".`);
      return;
    }

    if (cmd === 'op' || cmd === 'deop') {
      const targetName = args[0];
      if (!targetName) {
        this.sendSystemFeedback(client, `الاستخدام: /${cmd} <اسم اللاعب>`);
        return;
      }
      const grant = cmd === 'op';
      const target = this.findOnlineTarget(targetName);
      if (target) {
        if (!grant && this.isPrimaryOwner(target)) {
          this.sendSystemFeedback(client, 'لا يمكن سحب صلاحية OP من الأونر الرئيسي.');
          return;
        }
        const key = this.getAccountStorageKey(target.username, target.playerId, target.isGuest);
        const cur = this.rankStore.accounts[key] || { rankId: target.rank || 'player', isOp: false };
        cur.isOp = grant;
        this.rankStore.accounts[key] = cur;
        this.saveRankStore();
        this.applyAccountStateToClient(target);
        this.syncClientAccountPacket(target, false);
        this.sendSystemFeedback(
          client,
          grant ? `تم إعطاء OP لـ ${target.displayName}.` : `تم سحب OP من ${target.displayName}.`
        );
        this.sendSystemFeedback(
          target,
          grant ? 'تم منحك صلاحية OP من قِبل الأونر.' : 'تم سحب صلاحية OP منك.'
        );
        return;
      }

      const offKey = `u:${targetName.trim().toLowerCase()}`;
      if (!grant && targetName.trim().toLowerCase() === OWNER_USERNAME) {
        this.sendSystemFeedback(client, 'لا يمكن سحب صلاحية OP من الأونر الرئيسي.');
        return;
      }
      const cur = this.rankStore.accounts[offKey] || { rankId: 'player', isOp: false };
      cur.isOp = grant;
      this.rankStore.accounts[offKey] = cur;
      this.saveRankStore();
      this.sendSystemFeedback(
        client,
        grant
          ? `تم حفظ صلاحية OP للحساب ${targetName} (ستتفعل عند دخوله).`
          : `تم سحب صلاحية OP من الحساب ${targetName}.`
      );
      return;
    }

    if (cmd === 'setrank') {
      const targetName = args[0];
      const rankArg = args.slice(1).join(' ');
      if (!targetName || !rankArg) {
        this.sendSystemFeedback(client, 'الاستخدام: /setrank <اسم اللاعب> <الرتبة>');
        return;
      }
      const normRank = normalizeRankId(rankArg);
      const isValidBuiltIn = Boolean(BUILT_IN_RANK_MAP[normRank]);
      const isValidCustom = Boolean(this.rankStore.customRanks[normRank]);
      if (!isValidBuiltIn && !isValidCustom) {
        this.sendSystemFeedback(
          client,
          `الرتبة "${rankArg}" غير موجودة. اكتب /ranks لعرض الرتب أو أنشئها عبر /newsgroup.`
        );
        return;
      }
      const def = resolveRank(normRank, this.rankStore.customRanks);
      const target = this.findOnlineTarget(targetName);
      if (target) {
        const key = this.getAccountStorageKey(target.username, target.playerId, target.isGuest);
        const cur = this.rankStore.accounts[key] || { rankId: 'player', isOp: target.isOp };
        cur.rankId = def.id;
        this.rankStore.accounts[key] = cur;
        this.saveRankStore();
        this.applyAccountStateToClient(target);
        this.syncClientAccountPacket(target, false);
        if (target.roomId) {
          this.rooms.get(target.roomId)?.sim.updatePlayerProfile({
            id: target.playerId,
            displayName: target.displayName,
            color: target.color,
            kit: target.kit,
            hat: target.hat,
            skinColor: target.skinColor,
            hairStyle: target.hairStyle,
            hairColor: target.hairColor,
            rank: target.rank,
            rankLabel: target.rankLabel,
            rankColors: target.rankColors,
            number: target.number,
          });
        }
        const badgeText = def.label ? `[${def.label}]` : 'Player';
        this.sendSystemFeedback(client, `تم تعيين رتبة ${target.displayName} إلى ${badgeText}.`);
        if (target !== client) {
          this.sendSystemFeedback(target, `تم تغيير رتبتك إلى ${badgeText}.`);
        }
        return;
      }

      const offKey = `u:${targetName.trim().toLowerCase()}`;
      const cur = this.rankStore.accounts[offKey] || { rankId: 'player', isOp: false };
      cur.rankId = def.id;
      this.rankStore.accounts[offKey] = cur;
      this.saveRankStore();
      const badgeText = def.label ? `[${def.label}]` : 'Player';
      this.sendSystemFeedback(client, `تم حفظ رتبة ${badgeText} للحساب ${targetName} عند دخوله.`);
      return;
    }

    if (cmd === 'setmoney' || cmd === 'givemoney') {
      const targetName = args[0];
      const rawAmt = Number(args[1]);
      if (!targetName || !Number.isFinite(rawAmt)) {
        this.sendSystemFeedback(client, `الاستخدام: /${cmd} <اسم اللاعب> <المبلغ>`);
        return;
      }
      const amt = Math.round(rawAmt);
      const target = this.findOnlineTarget(targetName);
      if (target) {
        const nextCoins = Math.max(
          0,
          Math.min(99999999, cmd === 'setmoney' ? amt : target.coins + amt)
        );
        target.coins = nextCoins;
        const key = this.getAccountStorageKey(target.username, target.playerId, target.isGuest);
        const cur = this.rankStore.accounts[key] || { rankId: target.rank || 'player', isOp: target.isOp };
        cur.coinsOverride = nextCoins;
        this.rankStore.accounts[key] = cur;
        this.saveRankStore();
        this.syncClientAccountPacket(target, true);
        this.sendSystemFeedback(client, `أصبح رصيد ${target.displayName} الآن ${nextCoins} عملة.`);
        if (target !== client) {
          this.sendSystemFeedback(target, `تم تحديث رصيد عملاتك إلى ${nextCoins}.`);
        }
        return;
      }

      const offKey = `u:${targetName.trim().toLowerCase()}`;
      const cur = this.rankStore.accounts[offKey] || { rankId: 'player', isOp: false };
      const base = cur.coinsOverride ?? 150;
      const nextCoins = Math.max(0, Math.min(99999999, cmd === 'setmoney' ? amt : base + amt));
      cur.coinsOverride = nextCoins;
      this.rankStore.accounts[offKey] = cur;
      this.saveRankStore();
      this.sendSystemFeedback(client, `تم حفظ رصيد ${nextCoins} عملة للحساب ${targetName}.`);
      return;
    }

    if (cmd === 'kick') {
      const targetName = args[0];
      if (!targetName) {
        this.sendSystemFeedback(client, 'الاستخدام: /kick <اسم اللاعب> [السبب]');
        return;
      }
      const target = this.findOnlineTarget(targetName);
      if (!target) {
        this.sendSystemFeedback(client, `اللاعب "${targetName}" غير متصل حالياً.`);
        return;
      }
      if (this.isPrimaryOwner(target)) {
        this.sendSystemFeedback(client, 'لا يمكن طرد الأونر الرئيسي.');
        return;
      }
      const reason = args.slice(1).join(' ') || 'Kicked by Owner';
      this.sendSystemFeedback(client, `تم طرد ${target.displayName}.`);
      try {
        target.ws.close(4001, reason);
      } catch {
        // ignore
      }
      return;
    }

    if (cmd === 'mute' || cmd === 'unmute') {
      const targetName = args[0];
      if (!targetName) {
        this.sendSystemFeedback(client, `الاستخدام: /${cmd} <اسم اللاعب>`);
        return;
      }
      const target = this.findOnlineTarget(targetName);
      if (!target) {
        this.sendSystemFeedback(client, `اللاعب "${targetName}" غير متصل حالياً.`);
        return;
      }
      if (cmd === 'mute' && this.isPrimaryOwner(target)) {
        this.sendSystemFeedback(client, 'لا يمكن كتم الأونر الرئيسي.');
        return;
      }
      const shouldMute = cmd === 'mute';
      target.muted = shouldMute;
      const key = this.getAccountStorageKey(target.username, target.playerId, target.isGuest);
      const cur = this.rankStore.accounts[key] || { rankId: target.rank || 'player', isOp: target.isOp };
      cur.muted = shouldMute;
      this.rankStore.accounts[key] = cur;
      this.saveRankStore();
      this.sendSystemFeedback(
        client,
        shouldMute ? `تم كتم ${target.displayName} في الشات.` : `تم فك كتم ${target.displayName}.`
      );
      this.sendSystemFeedback(
        target,
        shouldMute ? 'تم كتمك في الشات من قِبل الإدارة.' : 'تم فك كتمك في الشات.'
      );
      return;
    }

    if (cmd === 'tp') {
      const nameA = args[0];
      const nameB = args[1];
      if (!nameA) {
        this.sendSystemFeedback(client, 'الاستخدام: /tp <اسم اللاعب> [الهدف]');
        return;
      }
      const pA = nameB ? this.findOnlineTarget(nameA) : client;
      const pB = nameB ? this.findOnlineTarget(nameB) : this.findOnlineTarget(nameA);
      if (!pA || !pB) {
        this.sendSystemFeedback(client, 'أحد اللاعبين غير متصل حالياً.');
        return;
      }
      if (pA.roomId !== room.id || pB.roomId !== room.id) {
        this.sendSystemFeedback(client, 'يجب أن يكون اللاعبان في نفس الغرفة للانتقال.');
        return;
      }
      const entA = room.sim.getPlayerById(pA.playerId);
      const entB = room.sim.getPlayerById(pB.playerId);
      if (!entA || !entB) return;
      entA.x = entB.x;
      entA.y = entB.y;
      entA.vx = 0;
      entA.vy = 0;
      this.sendSystemFeedback(client, `تم نقل ${pA.displayName} إلى ${pB.displayName}.`);
      return;
    }

    if (cmd === 'broadcast' || cmd === 'bc') {
      const msgText = args.join(' ').trim();
      if (!msgText) {
        this.sendSystemFeedback(client, 'الاستخدام: /broadcast <الرسالة>');
        return;
      }
      this.broadcastSystemAnnouncement(msgText);
      return;
    }

    this.sendSystemFeedback(client, `أمر غير معروف: /${cmd}. اكتب /help لعرض الأوامر.`);
  }

  private getPopulation(forceRefresh = false): ServerPopulationInfo {
    if (!forceRefresh) return this.cachedPopulation;
    const modeCounts: Record<string, number> = {};
    const queueCounts: Record<string, number> = {};
    let total = 0;
    for (const r of this.rooms.values()) {
      const sz = r.clients.size;
      if (sz > 0) {
        modeCounts[r.mode] = (modeCounts[r.mode] || 0) + sz;
        total += sz;
      }
    }
    for (const [m, q] of this.queues.entries()) {
      queueCounts[m] = q.length;
      total += q.length;
    }
    this.cachedPopulation = {
      totalOnline: total,
      modeCounts,
      queueCounts,
    };
    return this.cachedPopulation;
  }

  private broadcastRoomSnapshot(room: RoomInstance, population: ServerPopulationInfo): void {
    const sim = room.sim;
    const meta = MODE_META[room.mode];
    const isVoid = sim.world.isVoidWorld;
    const blocksInfo = sim.getBlocksJson();

    const ballsOut = sim.balls.map((b) => ({
      id: b.id,
      x: r1(b.x),
      y: r1(b.y),
      vx: r1(b.vx),
      vy: r1(b.vy),
      radius: b.radius,
      spin: r2(b.spin),
      lastTouchId: b.lastTouchId,
      lastTouchTeam: b.lastTouchTeam,
      squash: r2(b.squash),
      ...(b.stadiumIndex !== undefined ? { stadiumIndex: b.stadiumIndex } : {}),
      ...(b.ballTrailColor ? { ballTrailColor: b.ballTrailColor } : {}),
      ...(b.trickLabel ? { trickLabel: b.trickLabel } : {}),
      ...(b.trickTimer && b.trickTimer > 0 ? { trickTimer: r1(b.trickTimer) } : {}),
    }));

    const drainedRewards = sim.drainRewards();
    for (const rw of drainedRewards) {
      for (const c of room.clients) {
        if (c.playerId === rw.playerId) {
          c.coins = Math.max(0, Math.min(99999999, c.coins + rw.coins));
          const key = this.getAccountStorageKey(c.username, c.playerId, c.isGuest);
          const stored = this.rankStore.accounts[key];
          if (stored && stored.coinsOverride !== undefined) {
            stored.coinsOverride = c.coins;
            this.saveRankStore();
          }
        }
      }
    }

    const sanitizedBrainQuiz =
      room.mode === 'BRAIN_QUIZ' && sim.brainQuiz
        ? {
            ...sim.brainQuiz,
            timeLeft: r1(sim.brainQuiz.timeLeft),
            correctIndex:
              sim.brainQuiz.status === 'question' ? null : sim.brainQuiz.correctIndex,
          }
        : undefined;

    const extScreen = room.mode === 'POTATOLIGA_PYARENA' ? sim.pyArena?.exteriorScreen : undefined;
    const pyArenaForSnap =
      room.mode === 'POTATOLIGA_PYARENA' && sim.pyArena
        ? extScreen?.imageDataUrl
          ? {
              ...sim.pyArena,
              exteriorScreen: {
                ...extScreen,
                imageDataUrl: '__KEEP__',
              },
            }
          : sim.pyArena
        : undefined;

    const basePrefix = JSON.stringify({
      roomId: room.id,
      mode: room.mode,
      phase: sim.phase,
      timeRemaining: r1(sim.timeRemaining),
      waitCountdown: r1(sim.waitCountdown),
      minPlayers: meta.minPlayers,
      maxPlayers: meta.maxPlayers,
      roomPlayerCount: sim.players.length,
      scores: sim.scores,
      winnerTeam: sim.winnerTeam,
      winnerName: sim.winnerName,
      winnerId: sim.winnerId,
      bannerText: sim.bannerText,
      bannerColor: sim.bannerColor,
      shakeIntensity: r1(sim.shakeIntensity),
      balls: ballsOut,
      beds: sim.beds,
      generators: sim.generators,
      chests: sim.chests,
      stadiums: room.mode === 'OPEN_WORLD' ? sim.stadiums : [],
      ...(pyArenaForSnap ? { pyArena: pyArenaForSnap } : {}),
      ...(room.mode === 'BALL_TAG' && sim.ballTag ? { ballTag: sim.ballTag } : {}),
      ...(sanitizedBrainQuiz ? { brainQuiz: sanitizedBrainQuiz } : {}),
      ...(room.mode === 'ROCKET_GHALABA' && sim.rocketState
        ? {
            rocketState: {
              ...sim.rocketState,
              overtimeElapsed: r1(sim.rocketState.overtimeElapsed),
              boostPads: sim.rocketState.boostPads.map((bp) => ({
                ...bp,
                respawnTimer: r1(bp.respawnTimer),
              })),
              explosion: sim.rocketState.explosion
                ? {
                    ...sim.rocketState.explosion,
                    timer: r1(sim.rocketState.explosion.timer),
                  }
                : null,
            },
          }
        : {}),
      ...(room.mode === 'AHLAM_ALASR' && sim.ahlamState
        ? {
            ahlamState: {
              targetKills: sim.ahlamState.targetKills,
              killFeed: sim.ahlamState.killFeed.map((kf) => ({ ...kf, timer: r1(kf.timer) })),
              projectiles: sim.ahlamState.projectiles.map((pr) => ({
                ...pr,
                x: r1(pr.x),
                y: r1(pr.y),
                vx: r1(pr.vx),
                vy: r1(pr.vy),
                life: r1(pr.life),
                angle: r2(pr.angle),
              })),
            },
          }
        : {}),
      ...(room.mode === 'SHROOM_RUSH' && sim.shroomRushState
        ? {
            shroomRushState: {
              targetScore: sim.shroomRushState.targetScore,
              scores: sim.shroomRushState.scores,
              items: sim.shroomRushState.items.map((it) => ({
                id: it.id,
                x: r1(it.x),
                y: r1(it.y),
                kind: it.kind,
                bobPhase: r2(it.bobPhase),
              })),
            },
          }
        : {}),
      ...(room.mode === 'HOT_POTATO_SPORE' && sim.hotPotatoState
        ? {
            hotPotatoState: {
              ...sim.hotPotatoState,
              fuseLeft: r1(sim.hotPotatoState.fuseLeft),
              passCooldown: r1(sim.hotPotatoState.passCooldown),
              resetTimer: r1(sim.hotPotatoState.resetTimer),
              explosion: sim.hotPotatoState.explosion
                ? {
                    ...sim.hotPotatoState.explosion,
                    timer: r1(sim.hotPotatoState.explosion.timer),
                  }
                : null,
            },
          }
        : {}),
      ...(room.mode === 'LOGO_BATTLE' && sim.logoBattleState
        ? {
            logoBattleState: {
              ...sim.logoBattleState,
              timeLeft: r1(sim.logoBattleState.timeLeft),
              // Keep opponents' drawings hidden until the voting showcase starts
              submissions:
                sim.logoBattleState.phase === 'drawing' ? {} : sim.logoBattleState.submissions,
            },
          }
        : {}),
      soundEvents: sim.drainSoundEvents(),
      rewards: drainedRewards,
      population,
    }).slice(0, -1);

    // Pre-serialize each player fragment ONCE per room tick (eliminates N^2 JSON.stringify)
    const fragMap = new Map<string, { pv: number; compact: string; full: string | null; compactObj: Record<string, unknown> }>();
    for (let i = 0; i < sim.players.length; i++) {
      const p = sim.players[i];
      const compactObj: Record<string, unknown> = {
        id: p.id,
        x: r1(p.x),
        y: r1(p.y),
        vx: r1(p.vx),
        vy: r1(p.vy),
        facing: r2(p.facing),
        radius: p.radius,
        team: p.team,
        alive: p.alive,
      };
      if (p.isKeeper) compactObj.isKeeper = true;
      if (p.pyKitSide) compactObj.pyKitSide = p.pyKitSide;
      if (p.pyRefKit) compactObj.pyRefKit = p.pyRefKit;
      if (p.pyScarfSide) compactObj.pyScarfSide = p.pyScarfSide;
      if (p.pyFanHatSide) compactObj.pyFanHatSide = p.pyFanHatSide;
      if (p.refCardTimer && p.refCardTimer > 0 && p.refCardKind) {
        compactObj.refCardKind = p.refCardKind;
        compactObj.refCardTimer = r1(p.refCardTimer);
      }
      if (p.goals) compactObj.goals = p.goals;
      if (p.kills) compactObj.kills = p.kills;
      if (p.hitFlashTimer > 0) compactObj.hitFlashTimer = r1(p.hitFlashTimer);
      if (p.invulnTimer > 0) compactObj.invulnTimer = r1(p.invulnTimer);
      if (p.speedBoostTimer > 0) compactObj.speedBoostTimer = r1(p.speedBoostTimer);
      if (p.respawnTimer !== 0) compactObj.respawnTimer = r1(p.respawnTimer);
      if (p.emoteTimer && p.emoteTimer > 0 && p.emoteId) {
        compactObj.emoteId = p.emoteId;
        compactObj.emoteTimer = r1(p.emoteTimer);
        if (p.emoteFlagId) compactObj.emoteFlagId = p.emoteFlagId;
      }
      if (room.mode === 'ROCKET_GHALABA') {
        compactObj.boost = Math.round(p.boost ?? 100);
        if (p.flipTimer && p.flipTimer > 0) compactObj.flipTimer = r1(p.flipTimer);
      }
      if (room.mode === 'AHLAM_ALASR') {
        compactObj.hp = Math.round(p.hp);
        compactObj.maxHp = p.maxHp;
        if (p.ahlamWeapon) compactObj.ahlamWeapon = p.ahlamWeapon;
        if (p.slowTimer && p.slowTimer > 0) compactObj.slowTimer = r1(p.slowTimer);
        if (p.slipTimer && p.slipTimer > 0) compactObj.slipTimer = r1(p.slipTimer);
      }
      if (isVoid) {
        compactObj.hp = p.hp;
        compactObj.maxHp = p.maxHp;
        compactObj.swordTier = p.swordTier;
        if (p.hasKbStick) compactObj.hasKbStick = true;
        if (p.blocks) compactObj.blocks = p.blocks;
        if (p.apples) compactObj.apples = p.apples;
        if (p.iron) compactObj.iron = p.iron;
        if (p.gold) compactObj.gold = p.gold;
        if (p.diamond) compactObj.diamond = p.diamond;
      }

      fragMap.set(p.id, {
        pv: p.pv ?? 1,
        compact: JSON.stringify(compactObj),
        full: null,
        compactObj,
      });
    }

    const useAoi = sim.players.length > AOI_PLAYER_THRESHOLD;

    for (const c of room.clients) {
      if (c.ws.readyState !== WebSocket.OPEN || c.ws.bufferedAmount > 64 * 1024) {
        continue;
      }

      const selfPlayer = sim.getPlayerById(c.playerId);
      const visiblePlayers =
        useAoi && selfPlayer
          ? sim.queryNearbyPlayers(
              selfPlayer.x,
              selfPlayer.y,
              AOI_HALF_W,
              AOI_HALF_H,
              AOI_MAX_PLAYERS,
              c.playerId
            )
          : sim.players;

      const playerFrags: string[] = new Array(visiblePlayers.length);
      for (let i = 0; i < visiblePlayers.length; i++) {
        const vp = visiblePlayers[i];
        const entry = fragMap.get(vp.id);
        if (!entry) continue;

        if (c.knownProfiles.get(vp.id) !== entry.pv) {
          if (entry.full === null) {
            entry.full = JSON.stringify({
              ...entry.compactObj,
              name: vp.name,
              number: vp.number,
              color: vp.color,
              kit: vp.kit,
              hat: vp.hat,
              skinColor: vp.skinColor,
              hairStyle: vp.hairStyle,
              hairColor: vp.hairColor,
              rank: vp.rank,
              rankLabel: vp.rankLabel,
              rankColors: vp.rankColors,
              pyKitSide: vp.pyKitSide ?? null,
              pyRefKit: vp.pyRefKit ?? null,
              pyScarfSide: vp.pyScarfSide ?? null,
              pyFanHatSide: vp.pyFanHatSide ?? null,
              pv: entry.pv,
            });
          }
          if (c.knownProfiles.size > 1500) {
            c.knownProfiles.clear();
          }
          c.knownProfiles.set(vp.id, entry.pv);
          playerFrags[i] = entry.full;
        } else {
          playerFrags[i] = entry.compact;
        }
      }

      if (extScreen && extScreen.imageDataUrl && c.lastPyImgRev !== extScreen.imageRev) {
        c.lastPyImgRev = extScreen.imageRev;
        const imgPkt = JSON.stringify({
          type: 'pyarena_ext_img',
          rev: extScreen.imageRev,
          dataUrl: extScreen.imageDataUrl,
        });
        this.safeSendRaw(c.ws, imgPkt, 256 * 1024);
      } else if (extScreen && !extScreen.imageDataUrl) {
        c.lastPyImgRev = extScreen.imageRev;
      }

      let pkt = `{"type":"snapshot","snapshot":${basePrefix},"ackSeq":${sim.getAckSeq(c.playerId)}`;
      if (c.lastBlocksVersion !== blocksInfo.version) {
        c.lastBlocksVersion = blocksInfo.version;
        pkt += `,"blocksVersion":${blocksInfo.version},"blocks":${blocksInfo.json}`;
      }
      pkt += `,"players":[${playerFrags.join(',')}]}}`;
      this.safeSendRaw(c.ws, pkt, 128 * 1024);
    }
  }

  public tick(dt: number): void {
    this.popAcc += dt;
    const refreshPop = this.popAcc >= 0.5;
    if (refreshPop) this.popAcc = 0;
    const population = this.getPopulation(refreshPop);

    this.broadcastAcc += dt;
    const shouldBroadcast = this.broadcastAcc >= BROADCAST_INTERVAL;
    if (shouldBroadcast) this.broadcastAcc = 0;

    this.voiceSyncAcc += dt;
    const shouldSyncVoice = this.voiceSyncAcc >= 1.0;
    if (shouldSyncVoice) this.voiceSyncAcc = 0;

    for (const room of this.rooms.values()) {
      if (room.clients.size === 0 && !this.isPersistentRoom(room.id)) {
        continue;
      }
      try {
        room.sim.step(dt);
        if (room.clients.size === 0) continue;

        if (shouldBroadcast) {
          this.broadcastRoomSnapshot(room, population);
        }

        if (shouldSyncVoice && room.clients.size > 16) {
          for (const c of room.clients) {
            const sp = room.sim.getPlayerById(c.playerId);
            if (sp) {
              this.syncClientProximityVoicePeers(room, c, sp.x, sp.y);
            }
          }
        }
      } catch (err) {
        console.error(`Room ${room.id} tick error:`, err);
      }
    }

    // Update queued clients on queue count (~2 Hz)
    if (refreshPop) {
      for (const [mode, q] of this.queues.entries()) {
        const needed = MODE_META[mode].minPlayers;
        const msg = JSON.stringify({
          type: 'queue_status',
          mode,
          inQueue: q.length,
          needed,
        });
        for (const c of q) {
          this.safeSendRaw(c.ws, msg, 64 * 1024);
        }
      }
    }
  }

  private sendJson(ws: WebSocket, data: unknown): void {
    this.safeSendRaw(ws, JSON.stringify(data), 128 * 1024);
  }
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 256 * 1024,
    perMessageDeflate: false,
  });

  const gameServer = new MultiplayerServer();

  wss.on('connection', (ws: WebSocket & { isAlive?: boolean }) => {
    ws.isAlive = true;
    const client = gameServer.addClient(ws);

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (data) => {
      ws.isAlive = true;
      try {
        gameServer.handleMessage(client, data.toString());
      } catch (err) {
        console.error('WS message handler error:', err);
      }
    });

    ws.on('close', () => {
      gameServer.removeClient(client);
    });

    ws.on('error', () => {
      gameServer.removeClient(client);
    });
  });

  // WebSocket keepalive heartbeat prevents idle proxy disconnects mid-match
  setInterval(() => {
    for (const ws of wss.clients) {
      const sock = ws as WebSocket & { isAlive?: boolean };
      if (sock.isAlive === false) {
        try {
          sock.terminate();
        } catch {
          // ignore
        }
        continue;
      }
      sock.isAlive = false;
      try {
        if (sock.readyState === WebSocket.OPEN) {
          sock.ping();
        }
      } catch {
        // ignore
      }
    }
  }, 15000);

  // Authoritative fixed-rate simulation loop (30 Hz physics, 20 Hz delta/AOI broadcast)
  let lastTick = Date.now();
  setInterval(() => {
    const now = Date.now();
    const dt = Math.min(0.05, (now - lastTick) / 1000);
    lastTick = now;
    try {
      gameServer.tick(dt);
    } catch (err) {
      console.error('Server tick error:', err);
    }
  }, Math.round(1000 / TICK_RATE));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const distDir = path.join(__dirname, 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'));
  const runningUnderTsx = process.execArgv.some((arg) => arg.includes('tsx'));
  const isProd =
    hasBuiltDist &&
    (process.env.NODE_ENV === 'production' ||
      (!runningUnderTsx && process.env.npm_lifecycle_event !== 'dev'));

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Pypixel multiplayer server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Pypixel server:', err);
  process.exit(1);
});
