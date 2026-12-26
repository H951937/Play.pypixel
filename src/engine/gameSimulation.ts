import type {
  AhlamAlAsrState,
  AhlamProjectile,
  AhlamWeaponId,
  BallEntity,
  BallTagState,
  BedObject,
  BrainQuizQuestion,
  BrainQuizState,
  CheerFlagId,
  ChestObject,
  EmoteId,
  EntityPlayer,
  GameModeId,
  GeneratorObject,
  HairStyleId,
  HatId,
  HotPotatoState,
  HudSnapshot,
  InputState,
  KitId,
  LobbyNpc,
  LogoBattleState,
  LogoVoteRating,
  MatchRewardEvent,
  MushroomItem,
  MushroomItemKind,
  Particle,
  PlayerProfile,
  PyArenaControlAction,
  PyArenaGateId,
  PyArenaState,
  PyRefKitColorId,
  RocketGhalabaState,
  ScoreboardRow,
  ServerPopulationInfo,
  ServerSnapshotPayload,
  ShroomRushState,
  SoundEventKind,
  StadiumInfo,
  TeamId,
  WorldBlock,
} from '../types/game.ts';
import { AHLAM_WEAPON_BY_ID, pickRandomAhlamWeapon } from './ahlamWeapons.ts';
import { EMOTE_BY_ID } from './emotes.ts';
import { DEFAULT_CHEER_FLAG_ID, VALID_CHEER_FLAG_IDS } from './cheerFlags.ts';
import { buildBrainQuizDeck } from './brainQuizBank.ts';
import {
  EMPTY_LOGO_GRID,
  LOGO_VOTE_POINTS,
  isValidLogoVoteRating,
  pickRandomLogoPrompt,
  sanitizeLogoGrid,
} from './logoBattleBank.ts';
import {
  CITY_NPCS,
  CITY_PITCHES,
  CITY_SPAWN,
} from './sportsCityData.ts';
import {
  PYARENA_FAN_MENU_ITEMS,
  PYARENA_FORMATIONS,
  PYARENA_GATES,
  PY_REF_KIT_BY_ID,
  VALID_PYARENA_KIT_PATTERNS,
  createDefaultGatesLocked,
  createDefaultPyArenaState,
  extractYouTubeVideoId,
  sanitizePyArenaImageInput,
} from './pyArenaUtils.ts';
import type { WorldConfig } from './worldBuilders.ts';
import {
  AHLAM_SPAWN_POINTS,
  LOBBY_NPCS,
  ROCKET_BOOST_PADS,
  TEAM_COLORS,
  TILE_SIZE,
  blockKey,
  buildWorldForMode,
  getTeamSpawn,
} from './worldBuilders.ts';

export interface ModeMeta {
  minPlayers: number;
  maxPlayers: number;
  matchDuration: number;
  hasWaitingLobby: boolean;
  isDuelQueue: boolean;
}

export const MODE_META: Record<GameModeId, ModeMeta> = {
  LOBBY: { minPlayers: 1, maxPlayers: 500, matchDuration: 0, hasWaitingLobby: false, isDuelQueue: false },
  SOCCER: { minPlayers: 2, maxPlayers: 12, matchDuration: 120, hasWaitingLobby: true, isDuelQueue: false },
  DUEL_SOCCER_1V1: { minPlayers: 2, maxPlayers: 2, matchDuration: 120, hasWaitingLobby: false, isDuelQueue: true },
  DUEL_SOCCER_2V2: { minPlayers: 4, maxPlayers: 4, matchDuration: 120, hasWaitingLobby: false, isDuelQueue: true },
  DUEL_SOCCER_3V3: { minPlayers: 6, maxPlayers: 6, matchDuration: 120, hasWaitingLobby: false, isDuelQueue: true },
  DUEL_BEDWARS_1V1: { minPlayers: 2, maxPlayers: 2, matchDuration: 300, hasWaitingLobby: false, isDuelQueue: true },
  DUEL_SKYWARS_1V1: { minPlayers: 2, maxPlayers: 2, matchDuration: 240, hasWaitingLobby: false, isDuelQueue: true },
  DUEL_BRIDGE_1V1: { minPlayers: 2, maxPlayers: 2, matchDuration: 180, hasWaitingLobby: false, isDuelQueue: true },
  ONE_NET_SOLO: { minPlayers: 2, maxPlayers: 8, matchDuration: 180, hasWaitingLobby: true, isDuelQueue: false },
  ONE_NET_DUO: { minPlayers: 2, maxPlayers: 7, matchDuration: 180, hasWaitingLobby: true, isDuelQueue: false },
  ONE_NET_TRIPLE: { minPlayers: 3, maxPlayers: 10, matchDuration: 180, hasWaitingLobby: true, isDuelQueue: false },
  OPEN_WORLD: { minPlayers: 1, maxPlayers: 500, matchDuration: 0, hasWaitingLobby: false, isDuelQueue: false },
  POTATOLIGA_PYARENA: { minPlayers: 1, maxPlayers: 500, matchDuration: 0, hasWaitingLobby: false, isDuelQueue: false },
  BEDWARS_SOLO: { minPlayers: 2, maxPlayers: 4, matchDuration: 360, hasWaitingLobby: true, isDuelQueue: false },
  BEDWARS_DUO: { minPlayers: 2, maxPlayers: 8, matchDuration: 360, hasWaitingLobby: true, isDuelQueue: false },
  BEDWARS_TRIPLE: { minPlayers: 2, maxPlayers: 12, matchDuration: 360, hasWaitingLobby: true, isDuelQueue: false },
  BEDWARS_SQUAD: { minPlayers: 2, maxPlayers: 16, matchDuration: 360, hasWaitingLobby: true, isDuelQueue: false },
  SKYWARS_SOLO: { minPlayers: 2, maxPlayers: 4, matchDuration: 240, hasWaitingLobby: true, isDuelQueue: false },
  SKYWARS_DUO: { minPlayers: 2, maxPlayers: 8, matchDuration: 240, hasWaitingLobby: true, isDuelQueue: false },
  SKYWARS_TRIPLE: { minPlayers: 2, maxPlayers: 12, matchDuration: 240, hasWaitingLobby: true, isDuelQueue: false },
  SKYWARS_SQUAD: { minPlayers: 2, maxPlayers: 16, matchDuration: 240, hasWaitingLobby: true, isDuelQueue: false },
  BALL_TAG: { minPlayers: 3, maxPlayers: 12, matchDuration: 0, hasWaitingLobby: true, isDuelQueue: false },
  BRAIN_QUIZ: { minPlayers: 2, maxPlayers: 16, matchDuration: 0, hasWaitingLobby: true, isDuelQueue: false },
  PY_BASKET: { minPlayers: 2, maxPlayers: 10, matchDuration: 150, hasWaitingLobby: true, isDuelQueue: false },
  ROCKET_GHALABA: { minPlayers: 2, maxPlayers: 6, matchDuration: 300, hasWaitingLobby: true, isDuelQueue: false },
  AHLAM_ALASR: { minPlayers: 2, maxPlayers: 10, matchDuration: 180, hasWaitingLobby: true, isDuelQueue: false },
  SHROOM_RUSH: { minPlayers: 2, maxPlayers: 10, matchDuration: 90, hasWaitingLobby: true, isDuelQueue: false },
  HOT_POTATO_SPORE: { minPlayers: 2, maxPlayers: 10, matchDuration: 0, hasWaitingLobby: true, isDuelQueue: false },
  LOGO_BATTLE: { minPlayers: 2, maxPlayers: 10, matchDuration: 0, hasWaitingLobby: true, isDuelQueue: false },
};

const EMPTY_INPUT: InputState = {
  moveX: 0,
  moveY: 0,
  sprint: false,
  actionJustPressed: false,
  placeJustPressed: false,
  interactJustPressed: false,
  hotbarSlot: 1,
};

export class GameSimulation {
  public mode: GameModeId = 'LOBBY';
  public phase: HudSnapshot['phase'] = 'HUB';
  public world!: WorldConfig;
  public blocks = new Map<string, WorldBlock>();
  public beds: BedObject[] = [];
  public generators: GeneratorObject[] = [];
  public chests: ChestObject[] = [];
  public stadiums: StadiumInfo[] = [];
  public balls: BallEntity[] = [];
  public players: EntityPlayer[] = [];
  public particles: Particle[] = [];

  public timeRemaining = 0;
  public waitCountdown = 5;
  public goalFreezeTimer = 0;
  public hitstopTimer = 0;
  public shakeIntensity = 0;
  public goalCelebrationTimer = 0;
  public goalCelebrationColor = '#facc15';
  public goalCelebrationX = 0;
  public goalCelebrationY = 0;
  public goalSeq = 0;
  public bannerText: string | null = null;
  public bannerColor = '#facc15';
  public bannerTimer = 0;

  public scores: Record<string, number> = {};
  public winnerTeam: TeamId | null = null;
  public winnerName: string | null = null;
  public winnerId: string | null = null;
  public pyArena: PyArenaState | null = null;
  public ballTag: BallTagState | null = null;
  public brainQuiz: BrainQuizState | null = null;
  public rocketState: RocketGhalabaState | null = null;
  public ahlamState: AhlamAlAsrState | null = null;
  public shroomRushState: ShroomRushState | null = null;
  public hotPotatoState: HotPotatoState | null = null;
  public logoBattleState: LogoBattleState | null = null;
  private shroomCounter = 0;
  private projCounter = 0;
  private quizDeck: BrainQuizQuestion[] = [];
  private ballTagGraceTimer = 0;
  private ballTagIdleTimer = 0;
  public rewardsGranted = false;
  public activeStadiumIndex = 0;
  public blocksVersion = 1;
  public roomPlayerCount: number | null = null;

  // O(1) lookups, spatial grid (128px cells), & server/client sync caches
  private playerById = new Map<string, EntityPlayer>();
  private playerIndexById = new Map<string, number>();
  private spatialCells = new Map<number, EntityPlayer[]>();
  private usedSpatialKeys: number[] = [];
  private cachedBlocksVer = -1;
  private cachedBlocksJson = '[]';
  private profileCache = new Map<
    string,
    {
      name: string;
      color: string;
      kit: KitId;
      hat: HatId;
      skinColor: string;
      hairStyle: HairStyleId;
      hairColor: string;
      rank?: string;
      rankLabel?: string;
      rankColors?: string[];
      baseColor?: string;
      pyKitSide?: 'A' | 'B' | null;
      pyRefKit?: PyRefKitColorId | null;
      pyScarfSide?: 'A' | 'B' | null;
      pyFanHatSide?: 'A' | 'B' | null;
      number: number;
      pv: number;
    }
  >();

  // Server-authoritative input map & frame event buffers
  private playerInputs = new Map<string, InputState>();
  private ackSeqByPlayer: Record<string, number> = {};
  private pendingSounds: SoundEventKind[] = [];
  private pendingRewards: MatchRewardEvent[] = [];
  private lastWaitSecond = -1;
  private localPlayerId = '';
  private localEmoteStopUntil = 0;
  private localEmoteStartUntil = 0;
  private lastPopulation: ServerPopulationInfo = {
    totalOnline: 1,
    modeCounts: {},
    queueCounts: {},
  };

  constructor(mode: GameModeId = 'LOBBY', localPlayerId = '') {
    this.localPlayerId = localPlayerId;
    this.loadMode(mode);
  }

  public setLocalPlayerId(id: string): void {
    this.localPlayerId = id;
  }

  public hasPlayer(id: string): boolean {
    return this.playerById.has(id);
  }

  public getPlayerById(id: string): EntityPlayer | undefined {
    return this.playerById.get(id);
  }

  public getHuman(): EntityPlayer | undefined {
    return this.playerById.get(this.localPlayerId);
  }

  public getAckSeq(playerId: string): number {
    return this.ackSeqByPlayer[playerId] ?? 0;
  }

  public getPopulationInfo(): ServerPopulationInfo {
    return this.lastPopulation;
  }

  public getNpcPlayerCount(npcId: LobbyNpc['id']): number {
    const mc = this.lastPopulation.modeCounts;
    const qc = this.lastPopulation.queueCounts;
    const sumMode = (m: GameModeId) => (mc[m] || 0) + (qc[m] || 0);
    if (npcId === 'SOCCER') return sumMode('SOCCER');
    if (npcId === 'OPEN_WORLD') return sumMode('OPEN_WORLD');
    if (npcId === 'DUELS') {
      return (
        sumMode('DUEL_SOCCER_1V1') +
        sumMode('DUEL_SOCCER_2V2') +
        sumMode('DUEL_SOCCER_3V3') +
        sumMode('DUEL_BEDWARS_1V1') +
        sumMode('DUEL_SKYWARS_1V1') +
        sumMode('DUEL_BRIDGE_1V1')
      );
    }
    if (npcId === 'ONE_NET') {
      return sumMode('ONE_NET_SOLO') + sumMode('ONE_NET_DUO') + sumMode('ONE_NET_TRIPLE');
    }
    if (npcId === 'BEDWARS') {
      return (
        sumMode('BEDWARS_SOLO') +
        sumMode('BEDWARS_DUO') +
        sumMode('BEDWARS_TRIPLE') +
        sumMode('BEDWARS_SQUAD')
      );
    }
    if (npcId === 'POTATOLIGA') {
      return sumMode('POTATOLIGA_PYARENA');
    }
    if (npcId === 'BALL_TAG') return sumMode('BALL_TAG');
    if (npcId === 'BRAIN_QUIZ') return sumMode('BRAIN_QUIZ');
    if (npcId === 'PY_BASKET') return sumMode('PY_BASKET');
    if (npcId === 'ROCKET_GHALABA') return sumMode('ROCKET_GHALABA');
    if (npcId === 'AHLAM_ALASR') return sumMode('AHLAM_ALASR');
    if (npcId === 'SHROOM_RUSH') return sumMode('SHROOM_RUSH');
    if (npcId === 'HOT_POTATO_SPORE') return sumMode('HOT_POTATO_SPORE');
    if (npcId === 'LOGO_BATTLE') return sumMode('LOGO_BATTLE');
    return (
      sumMode('SKYWARS_SOLO') +
      sumMode('SKYWARS_DUO') +
      sumMode('SKYWARS_TRIPLE') +
      sumMode('SKYWARS_SQUAD')
    );
  }

  public getBlocksJson(): { version: number; json: string } {
    if (this.cachedBlocksVer !== this.blocksVersion) {
      this.cachedBlocksVer = this.blocksVersion;
      this.cachedBlocksJson = JSON.stringify(Array.from(this.blocks.values()));
    }
    return { version: this.cachedBlocksVer, json: this.cachedBlocksJson };
  }

  public drainSoundEvents(): SoundEventKind[] {
    return this.pendingSounds.splice(0);
  }

  public drainRewards(): MatchRewardEvent[] {
    return this.pendingRewards.splice(0);
  }

  public loadMode(mode: GameModeId): void {
    this.mode = mode;
    const built = buildWorldForMode(mode);
    this.world = built.world;
    this.blocks = built.blocks;
    this.blocksVersion += 1;
    this.beds = built.beds;
    this.generators = built.generators;
    this.chests = built.chests;
    this.stadiums = built.stadiums;
    this.balls = built.balls;
    this.players = [];
    this.playerById.clear();
    this.playerIndexById.clear();
    this.roomPlayerCount = null;
    this.particles = [];
    this.playerInputs.clear();
    this.ackSeqByPlayer = {};
    this.pendingSounds = [];
    this.pendingRewards = [];
    this.scores = {};
    this.winnerTeam = null;
    this.winnerName = null;
    this.winnerId = null;
    this.pyArena = mode === 'POTATOLIGA_PYARENA' ? createDefaultPyArenaState() : null;
    this.ballTag = null;
    this.brainQuiz = null;
    this.rocketState = mode === 'ROCKET_GHALABA' ? this.createInitialRocketState() : null;
    this.ahlamState = mode === 'AHLAM_ALASR' ? { targetKills: 15, projectiles: [], killFeed: [] } : null;
    this.shroomRushState = mode === 'SHROOM_RUSH' ? this.createInitialShroomRushState() : null;
    this.hotPotatoState = mode === 'HOT_POTATO_SPORE' ? this.createInitialHotPotatoState() : null;
    this.logoBattleState = null;
    this.quizDeck = [];
    this.ballTagGraceTimer = 0;
    this.ballTagIdleTimer = 0;
    this.rewardsGranted = false;
    this.bannerText = null;
    this.bannerTimer = 0;
    this.goalFreezeTimer = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.goalCelebrationTimer = 0;
    this.goalCelebrationColor = '#facc15';
    this.goalCelebrationX = 0;
    this.goalCelebrationY = 0;

    const meta = MODE_META[mode];
    this.timeRemaining = meta.matchDuration;
    this.waitCountdown = 5;
    this.lastWaitSecond = -1;

    if (mode === 'LOBBY') {
      this.phase = 'HUB';
    } else if (mode === 'OPEN_WORLD' || mode === 'POTATOLIGA_PYARENA') {
      this.phase = 'PLAYING';
      this.scores = { red: 0, blue: 0, green: 0, yellow: 0 };
    } else if (meta.hasWaitingLobby) {
      this.phase = 'WAITING';
    } else {
      this.phase = 'PLAYING';
      this.scores = { red: 0, blue: 0, green: 0, yellow: 0 };
    }
  }

  private getStarterBlocksForMode(): number {
    if (this.mode === 'DUEL_BRIDGE_1V1') return 32;
    if (
      this.mode.startsWith('BEDWARS') ||
      this.mode === 'DUEL_BEDWARS_1V1' ||
      this.mode.startsWith('SKYWARS') ||
      this.mode === 'DUEL_SKYWARS_1V1'
    ) {
      return 16;
    }
    return 0;
  }

  public addPlayer(profile: {
    id: string;
    displayName: string;
    color: string;
    kit?: KitId;
    hat?: HatId;
    skinColor?: string;
    hairStyle?: HairStyleId;
    hairColor?: string;
    rank?: string;
    rankLabel?: string;
    rankColors?: string[];
    number: number;
  }): EntityPlayer {
    const existing = this.playerById.get(profile.id);
    if (existing) {
      existing.name = profile.displayName;
      existing.baseColor = profile.color;
      if (!existing.pyKitSide && !existing.pyRefKit) {
        existing.color = profile.color;
      }
      existing.kit = profile.kit || existing.kit || 'solid';
      existing.hat = profile.hat || existing.hat || 'none';
      existing.skinColor = profile.skinColor || existing.skinColor || '#dfb48c';
      existing.hairStyle = profile.hairStyle || existing.hairStyle || 'short';
      existing.hairColor = profile.hairColor || existing.hairColor || '#141418';
      if (profile.rank !== undefined) existing.rank = profile.rank;
      if (profile.rankLabel !== undefined) existing.rankLabel = profile.rankLabel;
      if (profile.rankColors !== undefined) existing.rankColors = profile.rankColors;
      existing.number = profile.number;
      existing.pv = (existing.pv ?? 1) + 1;
      return existing;
    }

    const team = this.pickBalancedTeam(this.mode);
    const sp = getTeamSpawn(this.mode, team, this.world);
    let x = sp.x;
    let y = sp.y;
    if (this.phase === 'WAITING' && this.world.waitBox) {
      const cx = this.world.waitBox.x + this.world.waitBox.w / 2;
      const cy = this.world.waitBox.y + this.world.waitBox.h / 2;
      x = cx + (Math.random() - 0.5) * 140;
      y = cy + (Math.random() - 0.5) * 140;
    } else if (this.phase === 'WAITING' && this.world.isVoidWorld) {
      x = sp.x + (Math.random() - 0.5) * 28;
      y = sp.y + (Math.random() - 0.5) * 28;
    } else if (this.mode === 'OPEN_WORLD') {
      x = CITY_SPAWN.x + (Math.random() - 0.5) * 90;
      y = CITY_SPAWN.y + (Math.random() - 0.5) * 50;
    }

    const player: EntityPlayer = {
      id: profile.id,
      name: profile.displayName,
      number: profile.number,
      color: profile.color,
      baseColor: profile.color,
      kit: profile.kit || 'solid',
      hat: profile.hat || 'none',
      skinColor: profile.skinColor || '#dfb48c',
      hairStyle: profile.hairStyle || 'short',
      hairColor: profile.hairColor || '#141418',
      rank: profile.rank || 'player',
      rankLabel: profile.rankLabel || '',
      rankColors: profile.rankColors,
      pyKitSide: null,
      pyRefKit: null,
      pyScarfSide: null,
      pyFanHatSide: null,
      refCardKind: null,
      refCardTimer: 0,
      team,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: this.mode === 'POTATOLIGA_PYARENA' ? -Math.PI / 2 : team === 'blue' ? Math.PI : 0,
      radius: 15,
      isHuman: profile.id === this.localPlayerId,
      isKeeper: false,
      hp: 20,
      maxHp: 20,
      alive: true,
      respawnTimer: 0,
      invulnTimer: 0,
      attackCooldown: 0,
      attackSwingTimer: 0,
      kickCooldown: 0,
      sprintStamina: 100,
      speedBoostTimer: 0,
      hitFlashTimer: 0,
      swordTier: this.mode === 'DUEL_BRIDGE_1V1' ? 1 : 0,
      hasKbStick: false,
      blocks: this.getStarterBlocksForMode(),
      apples: 0,
      iron: 0,
      gold: 0,
      diamond: 0,
      kills: 0,
      goals: 0,
      boost: 100,
      flipTimer: 0,
      ahlamWeapon: this.mode === 'AHLAM_ALASR' ? pickRandomAhlamWeapon().id : undefined,
      slowTimer: 0,
      slipTimer: 0,
      pv: 1,
    };
    this.players.push(player);
    this.playerById.set(player.id, player);
    this.playerInputs.set(profile.id, { ...EMPTY_INPUT });
    this.onParticipantJoined(player);
    return player;
  }

  public removePlayer(playerId: string): void {
    const existing = this.playerById.get(playerId);
    if (existing) {
      const idx = this.players.indexOf(existing);
      if (idx !== -1) {
        const last = this.players.pop()!;
        if (idx < this.players.length) {
          this.players[idx] = last;
        }
      }
      this.playerById.delete(playerId);
    }
    this.playerInputs.delete(playerId);
    delete this.ackSeqByPlayer[playerId];
    if (this.mode === 'POTATOLIGA_PYARENA' && this.pyArena?.commentatorId === playerId) {
      this.pyArena.commentatorId = null;
      this.pyArena.commentatorName = null;
      this.pyArena.version += 1;
    }

    if (this.phase === 'WAITING' && this.players.length < MODE_META[this.mode].minPlayers) {
      this.waitCountdown = 5;
      this.lastWaitSecond = -1;
    }
    if (this.phase === 'PICK_KEEPER' && this.mode.startsWith('ONE_NET')) {
      if (this.players.length < 2) {
        this.waitCountdown = 5;
        this.lastWaitSecond = -1;
        this.winnerId = null;
        this.winnerTeam = null;
        this.winnerName = null;
        this.phase = 'WAITING';
        for (const p of this.players) {
          p.isKeeper = false;
        }
      } else if (playerId === this.winnerId) {
        // Winner left before choosing keeper: pick a fallback remaining player automatically
        this.assignRandomKeeper();
        this.rebalanceNonKeeperTeams();
        if (this.balls[0]) this.resetBall(this.balls[0]);
        this.phase = 'PLAYING';
        this.timeRemaining = MODE_META[this.mode].matchDuration;
        this.rewardsGranted = false;
        this.winnerTeam = null;
        this.winnerName = null;
        this.winnerId = null;
      }
      return;
    }
    if (
      this.phase === 'PLAYING' &&
      this.mode !== 'LOBBY' &&
      this.mode !== 'OPEN_WORLD' &&
      this.mode !== 'POTATOLIGA_PYARENA'
    ) {
      if (this.mode === 'BALL_TAG' && this.ballTag) {
        this.ballTag.shooterIds = this.ballTag.shooterIds.filter((id) => id !== playerId);
        this.ballTag.aliveRunnerIds = this.ballTag.aliveRunnerIds.filter((id) => id !== playerId);
        this.ballTag.eliminatedIds = this.ballTag.eliminatedIds.filter((id) => id !== playerId);
        if (this.players.length < 3) {
          const champ = [...this.players].sort((a, b) => b.kills - a.kills)[0];
          this.phase = 'ENDED';
          this.winnerId = champ?.id ?? null;
          this.winnerName = champ?.name ?? null;
          this.winnerTeam = champ?.team ?? 'ffa';
          this.pendingSounds.push('whistle');
          if (champ && !this.rewardsGranted) {
            this.rewardsGranted = true;
            for (const pl of this.players) {
              this.pendingRewards.push({
                playerId: pl.id,
                coins: pl.id === this.winnerId ? 45 : 20,
                win: pl.id === this.winnerId,
                goals: 0,
                kills: pl.kills,
              });
            }
          }
          return;
        }
        if (this.ballTag.shooterIds.length < 2 || this.ballTag.aliveRunnerIds.length === 0) {
          this.startBallTagRound();
        }
        return;
      }
      if (this.mode === 'BRAIN_QUIZ' && this.brainQuiz) {
        if (this.players.length < 2) {
          const champ = this.players[0];
          this.brainQuiz.status = 'finished';
          this.phase = 'ENDED';
          this.winnerId = champ?.id ?? null;
          this.winnerName = champ?.name ?? null;
          this.winnerTeam = champ?.team ?? 'ffa';
          this.pendingSounds.push('whistle');
          if (champ && !this.rewardsGranted) {
            this.rewardsGranted = true;
            this.pendingRewards.push({
              playerId: champ.id,
              coins: 45,
              win: true,
              goals: 0,
              kills: 0,
            });
          }
          return;
        }
        if (
          this.brainQuiz.status === 'question' &&
          this.players.every((pl) => this.brainQuiz!.submittedAnswers[pl.id] !== undefined)
        ) {
          this.enterBrainQuizReveal();
        }
        return;
      }
      if (this.mode === 'LOGO_BATTLE' && this.logoBattleState) {
        if (this.players.length < 2) {
          this.finishLogoBattleMatch();
          return;
        }
        if (
          this.logoBattleState.phase === 'drawing' &&
          this.players.every((pl) => this.logoBattleState!.readyIds.includes(pl.id))
        ) {
          this.enterLogoBattleVoting();
        }
        return;
      }
      if (this.mode.startsWith('ONE_NET') && existing?.isKeeper && this.players.length >= 2) {
        this.assignRandomKeeper();
      }
      if (this.world.isVoidWorld && this.mode !== 'DUEL_BRIDGE_1V1') {
        this.checkEliminationVictory();
      } else if (this.players.length === 1 && MODE_META[this.mode].minPlayers >= 2) {
        // Remaining player wins by forfeit
        this.finishMatchWithWinner(this.players[0].team);
      }
    }
  }

  public updatePlayerProfile(profile: {
    id: string;
    displayName: string;
    color: string;
    kit?: KitId;
    hat?: HatId;
    skinColor?: string;
    hairStyle?: HairStyleId;
    hairColor?: string;
    rank?: string;
    rankLabel?: string;
    rankColors?: string[];
    number: number;
  }): void {
    const p = this.playerById.get(profile.id);
    if (p) {
      p.name = profile.displayName;
      p.baseColor = profile.color;
      p.color = profile.color;
      p.kit = profile.kit || p.kit || 'solid';
      p.hat = profile.hat || p.hat || 'none';
      p.skinColor = profile.skinColor || p.skinColor || '#dfb48c';
      p.hairStyle = profile.hairStyle || p.hairStyle || 'short';
      p.hairColor = profile.hairColor || p.hairColor || '#141418';
      if (profile.rank !== undefined) p.rank = profile.rank;
      if (profile.rankLabel !== undefined) p.rankLabel = profile.rankLabel;
      if (profile.rankColors !== undefined) p.rankColors = profile.rankColors;
      p.number = profile.number;
      p.pyKitSide = null;
      p.pyRefKit = null;
      p.refCardKind = null;
      p.refCardTimer = 0;
      p.pv = (p.pv ?? 1) + 1;
    }
  }

  public triggerPlayerEmote(playerId: string, emoteId: EmoteId, flagId?: CheerFlagId): void {
    const p = this.playerById.get(playerId);
    if (!p) return;
    p.emoteId = emoteId;
    p.emoteTimer = 100000;
    if (flagId && VALID_CHEER_FLAG_IDS.has(flagId)) {
      p.emoteFlagId = flagId;
    } else if (!p.emoteFlagId) {
      p.emoteFlagId = DEFAULT_CHEER_FLAG_ID;
    }
    if (playerId === this.localPlayerId) {
      this.localEmoteStartUntil = Date.now() + 900;
      this.localEmoteStopUntil = 0;
    }
    if (this.localPlayerId) {
      this.spawnEmoteParticles(p.x, p.y, emoteId);
    }
  }

  public stopPlayerEmote(playerId: string): boolean {
    const p = this.playerById.get(playerId);
    if (!p) return false;
    const hadEmote = Boolean(p.emoteId || (p.emoteTimer && p.emoteTimer > 0));
    p.emoteId = undefined;
    p.emoteTimer = 0;
    p.emoteFlagId = undefined;
    if (playerId === this.localPlayerId) {
      this.localEmoteStopUntil = Date.now() + 900;
      this.localEmoteStartUntil = 0;
    }
    return hadEmote;
  }

  private spawnEmoteParticles(x: number, y: number, emoteId: EmoteId): void {
    const def = EMOTE_BY_ID[emoteId];
    if (!def) return;
    const cols = def.particleColors;
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 45 + Math.random() * 115;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y - 6 + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 28,
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85,
        size: 3 + Math.floor(Math.random() * 3),
        color: cols[i % cols.length],
      });
    }
  }

  public setPlayerInput(playerId: string, input: InputState): void {
    const existing = this.playerInputs.get(playerId);
    // Preserve edge-triggered flags across sub-ticks until consumed
    const sanitizedPower =
      typeof input.shotPower === 'number' && Number.isFinite(input.shotPower)
        ? Math.max(0, Math.min(1, input.shotPower))
        : undefined;
    this.playerInputs.set(playerId, {
      seq: input.seq,
      moveX: Math.max(-1, Math.min(1, Number(input.moveX) || 0)),
      moveY: Math.max(-1, Math.min(1, Number(input.moveY) || 0)),
      sprint: Boolean(input.sprint),
      actionJustPressed: Boolean(input.actionJustPressed) || Boolean(existing?.actionJustPressed),
      shotPower: input.actionJustPressed ? sanitizedPower ?? existing?.shotPower : existing?.shotPower,
      placeJustPressed: Boolean(input.placeJustPressed) || Boolean(existing?.placeJustPressed),
      interactJustPressed: Boolean(input.interactJustPressed) || Boolean(existing?.interactJustPressed),
      hotbarSlot: Math.max(0, Math.min(3, Math.round(input.hotbarSlot ?? 1))),
      ...(typeof input.aimAngle === 'number' && Number.isFinite(input.aimAngle)
        ? { aimAngle: input.aimAngle }
        : existing?.aimAngle !== undefined
        ? { aimAngle: existing.aimAngle }
        : {}),
    });
    if (input.seq !== undefined) {
      this.ackSeqByPlayer[playerId] = input.seq;
    }
  }

  public warpPlayerToStadium(playerId: string, index: number): void {
    if (this.mode !== 'OPEN_WORLD') return;
    const st = this.stadiums[index];
    const p = this.players.find((pl) => pl.id === playerId);
    if (!st || !p) return;
    p.x = st.x + st.width * (p.team === 'red' ? 0.28 : 0.72);
    p.y = st.y + st.height * 0.5;
    p.vx = 0;
    p.vy = 0;
    this.pendingSounds.push('pickup');
  }

  public buyShopItem(playerId: string, itemId: string): boolean {
    const p = this.players.find((pl) => pl.id === playerId);
    if (!p || !p.alive) return false;
    switch (itemId) {
      case 'wool':
        if (p.iron < 4) return false;
        p.iron -= 4;
        p.blocks += 16;
        break;
      case 'stone_sword':
        if (p.iron < 10 || p.swordTier >= 1) return false;
        p.iron -= 10;
        p.swordTier = 1;
        break;
      case 'iron_sword':
        if (p.gold < 7 || p.swordTier >= 2) return false;
        p.gold -= 7;
        p.swordTier = 2;
        break;
      case 'kb_stick':
        if (p.gold < 5 || p.hasKbStick) return false;
        p.gold -= 5;
        p.hasKbStick = true;
        break;
      case 'apple':
        if (p.gold < 3) return false;
        p.gold -= 3;
        p.apples += 1;
        break;
      case 'speed':
        if (p.diamond < 2) return false;
        p.diamond -= 2;
        p.speedBoostTimer = 15;
        break;
      default:
        return false;
    }
    this.pendingSounds.push('pickup');
    return true;
  }

  public startMatchSetup(): void {
    this.phase = 'PLAYING';
    this.timeRemaining = MODE_META[this.mode].matchDuration;
    this.scores = { red: 0, blue: 0, green: 0, yellow: 0 };
    this.rewardsGranted = false;
    this.winnerTeam = null;
    this.winnerName = null;
    this.winnerId = null;

    if (this.mode === 'BALL_TAG') {
      this.initBallTagMode();
      return;
    }
    if (this.mode === 'BRAIN_QUIZ') {
      this.initBrainQuizMode();
      this.pendingSounds.push('whistle');
      return;
    }
    if (this.mode === 'ROCKET_GHALABA') {
      this.rocketState = this.createInitialRocketState();
    }
    if (this.mode === 'AHLAM_ALASR') {
      this.ahlamState = { targetKills: 15, projectiles: [], killFeed: [] };
    }
    if (this.mode === 'SHROOM_RUSH') {
      this.shroomRushState = this.createInitialShroomRushState();
      this.seedShroomRushItems();
    }
    if (this.mode === 'HOT_POTATO_SPORE') {
      this.hotPotatoState = this.createInitialHotPotatoState();
      this.assignRandomHotPotato();
    }
    if (this.mode === 'LOGO_BATTLE') {
      this.initLogoBattleMode();
      this.pendingSounds.push('whistle');
      return;
    }

    if (this.mode.startsWith('ONE_NET')) {
      this.assignRandomKeeper();
      this.rebalanceNonKeeperTeams();
    } else if (!this.world.isVoidWorld) {
      for (let i = 0; i < this.players.length; i++) {
        this.players[i].isKeeper = false;
        this.players[i].team = this.pickTeamForIndex(this.mode, i);
      }
    }

    for (const chest of this.chests) {
      chest.opened = false;
    }

    const starterBlocks = this.getStarterBlocksForMode();
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      const sp = getTeamSpawn(this.mode, p.isKeeper ? 'keeper' : p.team, this.world);
      p.x = sp.x;
      p.y = sp.y;
      p.vx = 0;
      p.vy = 0;
      p.facing = p.team === 'blue' ? Math.PI : 0;
      p.hp = p.maxHp;
      p.alive = true;
      p.respawnTimer = 0;
      p.invulnTimer = 2.0;
      p.swordTier = this.mode === 'DUEL_BRIDGE_1V1' ? 1 : 0;
      p.hasKbStick = false;
      p.blocks = starterBlocks;
      p.apples = 0;
      p.iron = 0;
      p.gold = 0;
      p.diamond = 0;
      p.goals = 0;
      p.kills = 0;
      p.boost = 100;
      p.flipTimer = 0;
      p.slowTimer = 0;
      p.slipTimer = 0;
      p.maxHp = this.mode === 'AHLAM_ALASR' ? 100 : 20;
      p.hp = p.maxHp;
      if (this.mode === 'AHLAM_ALASR') {
        p.team = 'ffa';
        p.ahlamWeapon = pickRandomAhlamWeapon().id;
        p.radius = 15;
      } else if (this.mode === 'ROCKET_GHALABA') {
        p.radius = 20;
      } else {
        p.radius = 15;
      }
      p.lastHitById = undefined;
    }

    if (this.mode.startsWith('BEDWARS') || this.mode === 'DUEL_BEDWARS_1V1') {
      for (const bed of this.beds) {
        const hasPlayers = this.players.some((pl) => pl.team === bed.team);
        bed.alive = hasPlayers;
      }
    }

    if (this.balls.length > 0 && this.mode !== 'OPEN_WORLD') {
      this.resetBall(this.balls[0]);
    }
    this.pendingSounds.push('whistle');
  }

  public selectNextKeeper(requesterId: string, chosenKeeperId: string): boolean {
    if (this.phase !== 'PICK_KEEPER') return false;
    const req = this.players.find((p) => p.id === requesterId);
    if (!req) return false;

    const isAuthorizedWinner =
      (this.winnerId && requesterId === this.winnerId) ||
      (!this.winnerId && this.winnerName && req.name === this.winnerName);
    if (!isAuthorizedWinner) return false;

    const target = this.players.find((p) => p.id === chosenKeeperId);
    if (!target) return false;

    this.scores = { red: 0, blue: 0, green: 0, yellow: 0 };
    for (const p of this.players) {
      p.goals = 0;
      p.isKeeper = false;
      if (p.team === 'keeper') {
        p.team = 'ffa';
      }
    }

    this.assignRandomKeeper(chosenKeeperId);
    this.rebalanceNonKeeperTeams();

    for (const p of this.players) {
      const sp = getTeamSpawn(this.mode, p.isKeeper ? 'keeper' : p.team, this.world);
      p.x = sp.x;
      p.y = sp.y;
      p.vx = 0;
      p.vy = 0;
      p.facing = p.isKeeper ? Math.PI / 2 : -Math.PI / 2;
    }

    if (this.balls[0]) this.resetBall(this.balls[0]);
    this.phase = 'PLAYING';
    this.timeRemaining = MODE_META[this.mode].matchDuration;
    this.rewardsGranted = false;
    this.winnerTeam = null;
    this.winnerName = null;
    this.winnerId = null;
    this.bannerText = null;
    this.pendingSounds.push('whistle');
    return true;
  }

  public resetEndedMatch(): void {
    const built = buildWorldForMode(this.mode);
    this.blocks = built.blocks;
    this.blocksVersion += 1;
    this.beds = built.beds;
    this.generators = built.generators;
    this.chests = built.chests;
    this.balls = built.balls;
    this.rewardsGranted = false;
    this.winnerId = null;
    this.winnerName = null;
    this.winnerTeam = null;
    this.ballTag = null;
    this.brainQuiz = null;
    this.rocketState = this.mode === 'ROCKET_GHALABA' ? this.createInitialRocketState() : null;
    this.ahlamState = this.mode === 'AHLAM_ALASR' ? { targetKills: 15, projectiles: [], killFeed: [] } : null;
    this.shroomRushState = this.mode === 'SHROOM_RUSH' ? this.createInitialShroomRushState() : null;
    this.hotPotatoState = this.mode === 'HOT_POTATO_SPORE' ? this.createInitialHotPotatoState() : null;
    this.logoBattleState = null;
    for (const p of this.players) {
      p.isKeeper = false;
      p.alive = true;
      p.goals = 0;
      p.kills = 0;
      p.boost = 100;
      p.flipTimer = 0;
      p.slowTimer = 0;
      p.slipTimer = 0;
    }
    if (this.mode === 'BALL_TAG' || this.mode === 'BRAIN_QUIZ' || this.mode === 'LOGO_BATTLE') {
      if (this.players.length < MODE_META[this.mode].minPlayers) {
        this.phase = 'WAITING';
        this.waitCountdown = 5;
        this.lastWaitSecond = -1;
        if (this.world.waitBox) {
          const cx = this.world.waitBox.x + this.world.waitBox.w / 2;
          const cy = this.world.waitBox.y + this.world.waitBox.h / 2;
          for (const p of this.players) {
            p.x = cx + (Math.random() - 0.5) * 140;
            p.y = cy + (Math.random() - 0.5) * 140;
            p.vx = 0;
            p.vy = 0;
          }
        }
        return;
      }
      this.startMatchSetup();
      return;
    }
    this.startMatchSetup();
  }

  private getValidTeamsForMode(mode: GameModeId): TeamId[] {
    if (
      mode === 'LOBBY' ||
      mode === 'ONE_NET_SOLO' ||
      mode === 'BALL_TAG' ||
      mode === 'BRAIN_QUIZ' ||
      mode === 'AHLAM_ALASR' ||
      mode === 'SHROOM_RUSH' ||
      mode === 'HOT_POTATO_SPORE' ||
      mode === 'LOGO_BATTLE'
    ) {
      return ['ffa'];
    }
    if (mode === 'ONE_NET_TRIPLE') return ['red', 'blue', 'green'];
    if (mode === 'DUEL_BEDWARS_1V1' || mode === 'DUEL_SKYWARS_1V1') return ['red', 'blue'];
    if (mode.startsWith('BEDWARS') || mode.startsWith('SKYWARS')) {
      return ['red', 'blue', 'green', 'yellow'];
    }
    return ['red', 'blue'];
  }

  private pickBalancedTeam(mode: GameModeId, excludeId?: string): TeamId {
    const valid = this.getValidTeamsForMode(mode);
    if (valid.length <= 1) return valid[0] || 'ffa';
    const counts = new Map<TeamId, number>();
    for (const t of valid) counts.set(t, 0);
    for (const p of this.players) {
      if (p.id === excludeId || p.isKeeper) continue;
      if (counts.has(p.team)) {
        counts.set(p.team, (counts.get(p.team) || 0) + 1);
      }
    }
    let bestTeam = valid[0];
    let bestCount = Infinity;
    for (const t of valid) {
      const c = counts.get(t) || 0;
      if (c < bestCount) {
        bestCount = c;
        bestTeam = t;
      }
    }
    return bestTeam;
  }

  private pickTeamForIndex(mode: GameModeId, index: number): TeamId {
    const valid = this.getValidTeamsForMode(mode);
    return valid[index % valid.length] || 'ffa';
  }

  private rebalanceNonKeeperTeams(): void {
    const valid = this.getValidTeamsForMode(this.mode);
    if (valid.length <= 1) {
      for (const p of this.players) {
        if (!p.isKeeper) p.team = valid[0] || 'ffa';
      }
      return;
    }
    let idx = 0;
    for (const p of this.players) {
      if (!p.isKeeper) {
        p.team = valid[idx % valid.length];
        idx++;
      }
    }
  }

  private assignRandomKeeper(chosenId?: string): void {
    for (const p of this.players) {
      p.isKeeper = false;
      if (p.team === 'keeper') {
        p.team = this.pickBalancedTeam(this.mode, p.id);
      }
    }
    if (this.players.length === 0) return;
    const keeper =
      (chosenId ? this.players.find((p) => p.id === chosenId) : undefined) ||
      this.players[Math.floor(Math.random() * this.players.length)];
    if (keeper) {
      keeper.isKeeper = true;
      keeper.team = 'keeper';
      const sp = getTeamSpawn(this.mode, 'keeper', this.world);
      keeper.x = sp.x;
      keeper.y = sp.y;
      keeper.vx = 0;
      keeper.vy = 0;
    }
  }

  public step(rawDt: number): void {
    const dt = Math.min(rawDt, 0.05);
    if (dt <= 0) return;

    const shakeDecay = this.goalCelebrationTimer > 0 ? 14 : 26;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * shakeDecay);
    if (this.goalCelebrationTimer > 0) {
      this.goalCelebrationTimer = Math.max(0, this.goalCelebrationTimer - dt);
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    this.updateParticles(dt);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Waiting Lobby countdown (starts automatically when minPlayers real players join)
    if (this.phase === 'WAITING') {
      const meta = MODE_META[this.mode];
      if (this.players.length >= meta.minPlayers) {
        this.waitCountdown -= dt;
        const sec = Math.ceil(this.waitCountdown);
        if (sec !== this.lastWaitSecond && sec > 0 && sec <= 5) {
          this.lastWaitSecond = sec;
          this.pendingSounds.push('countdownTick');
        }
        if (this.waitCountdown <= 0) {
          this.startMatchSetup();
          return;
        }
      } else {
        this.waitCountdown = 5;
        this.lastWaitSecond = -1;
      }

      for (const p of this.players) {
        const input = this.consumePlayerInput(p.id);
        this.movePlayer(p, input, dt);
        if (this.world.waitBox) {
          this.clampToWaitingDiamond(p);
        } else if (this.world.isVoidWorld) {
          this.clampToIslandWaitBounds(p);
        }
      }
      return;
    }

    if (this.phase === 'ENDED' || this.phase === 'PICK_KEEPER') {
      return;
    }

    if (this.phase === 'GOAL_FREEZE') {
      if (this.mode === 'ROCKET_GHALABA' && this.rocketState?.explosion) {
        this.rocketState.explosion.timer = Math.max(0, this.rocketState.explosion.timer - dt);
        if (this.rocketState.explosion.timer <= 0) {
          this.rocketState.explosion = null;
        }
        // Keep knocked-back cars drifting smoothly during goal explosion
        for (const p of this.players) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= Math.pow(0.92, dt * 60);
          p.vy *= Math.pow(0.92, dt * 60);
          if (this.world.pitchBounds) {
            const pb = this.world.pitchBounds;
            p.x = Math.max(pb.x + 20, Math.min(pb.x + pb.w - 20, p.x));
            p.y = Math.max(pb.y + 20, Math.min(pb.y + pb.h - 20, p.y));
          }
        }
      }
      this.goalFreezeTimer -= dt;
      if (this.goalFreezeTimer <= 0) {
        this.phase = 'PLAYING';
        this.resetKickoffPositions();
        this.pendingSounds.push('whistle');
      }
      return;
    }

    if (this.phase === 'PLAYING' && MODE_META[this.mode].matchDuration > 0) {
      if (this.mode === 'ROCKET_GHALABA' && this.rocketState?.isOvertime) {
        this.rocketState.overtimeElapsed += dt;
      } else {
        this.timeRemaining -= dt;
        if (this.timeRemaining <= 0) {
          this.timeRemaining = 0;
          if (
            this.mode === 'ROCKET_GHALABA' &&
            (this.scores.red || 0) === (this.scores.blue || 0)
          ) {
            if (!this.rocketState) this.rocketState = this.createInitialRocketState();
            this.rocketState.isOvertime = true;
            this.rocketState.overtimeElapsed = 0;
            this.bannerText = 'OVERTIME! · وقت إضافي — هدف ذهبي!';
            this.bannerColor = '#facc15';
            this.bannerTimer = 3.2;
            this.pendingSounds.push('horn');
          } else {
            this.finishTimedMatch();
            return;
          }
        }
      }
    }

    this.updateGenerators(dt);

    if (this.mode === 'OPEN_WORLD') {
      for (const st of this.stadiums) {
        if (st.resetTimer > 0) {
          st.resetTimer -= dt;
          if (st.resetTimer <= 0) {
            st.redScore = 0;
            st.blueScore = 0;
            st.winner = null;
          }
        }
      }
      // Check Red & Blue Team Selection Pads beside every Sports City pitch
      for (const p of this.players) {
        for (const cp of CITY_PITCHES) {
          const onRed =
            p.x >= cp.redPad.x &&
            p.x <= cp.redPad.x + cp.redPad.w &&
            p.y >= cp.redPad.y &&
            p.y <= cp.redPad.y + cp.redPad.h;
          const onBlue =
            p.x >= cp.bluePad.x &&
            p.x <= cp.bluePad.x + cp.bluePad.w &&
            p.y >= cp.bluePad.y &&
            p.y <= cp.bluePad.y + cp.bluePad.h;
          if (onRed && p.team !== 'red') {
            p.team = 'red';
            this.pendingSounds.push('pickup');
            if (p.id === this.localPlayerId) {
              this.bannerText = `انضممت للفريق الأحمر · ${cp.nameAr}`;
              this.bannerColor = '#ef4444';
              this.bannerTimer = 1.6;
            }
          } else if (onBlue && p.team !== 'blue') {
            p.team = 'blue';
            this.pendingSounds.push('pickup');
            if (p.id === this.localPlayerId) {
              this.bannerText = `انضممت للفريق الأزرق · ${cp.nameAr}`;
              this.bannerColor = '#3b82f6';
              this.bannerTimer = 1.6;
            }
          }
        }
      }
    }

    if (this.mode === 'POTATOLIGA_PYARENA' && this.pyArena) {
      if (this.pyArena.clockRunning && this.pyArena.clockRemaining > 0) {
        this.pyArena.clockRemaining = Math.max(0, this.pyArena.clockRemaining - dt);
        if (this.pyArena.clockRemaining === 0) {
          this.pyArena.clockRunning = false;
          this.pyArena.version += 1;
          this.pendingSounds.push('whistle');
          this.bannerText = this.pyArena.half === 1 ? 'HALF TIME!' : 'FULL TIME!';
          this.bannerColor = '#22c55e';
          this.bannerTimer = 3.0;
        }
      }
    }

    if (this.mode === 'BALL_TAG') {
      this.stepBallTagLogic(dt);
    } else if (this.mode === 'BRAIN_QUIZ') {
      this.stepBrainQuizLogic(dt);
    } else if (this.mode === 'ROCKET_GHALABA') {
      this.stepRocketGhalabaLogic(dt);
    } else if (this.mode === 'AHLAM_ALASR') {
      this.stepAhlamAlAsrLogic(dt);
    } else if (this.mode === 'SHROOM_RUSH') {
      this.stepShroomRushLogic(dt);
    } else if (this.mode === 'HOT_POTATO_SPORE') {
      this.stepHotPotatoLogic(dt);
    } else if (this.mode === 'LOGO_BATTLE') {
      this.stepLogoBattleLogic(dt);
    }

    for (const p of this.players) {
      if (p.invulnTimer > 0) p.invulnTimer -= dt;
      if (p.attackCooldown > 0) p.attackCooldown -= dt;
      if (p.attackSwingTimer && p.attackSwingTimer > 0) {
        p.attackSwingTimer = Math.max(0, p.attackSwingTimer - dt);
      }
      if (p.kickCooldown > 0) p.kickCooldown -= dt;
      if (p.speedBoostTimer > 0) p.speedBoostTimer -= dt;
      if (p.hitFlashTimer > 0) p.hitFlashTimer -= dt;
      if (p.flipTimer && p.flipTimer > 0) p.flipTimer = Math.max(0, p.flipTimer - dt);
      if (p.slowTimer && p.slowTimer > 0) p.slowTimer = Math.max(0, p.slowTimer - dt);
      if (p.slipTimer && p.slipTimer > 0) p.slipTimer = Math.max(0, p.slipTimer - dt);
      if (p.emoteTimer && p.emoteTimer > 0) {
        p.emoteTimer = Math.max(0, p.emoteTimer - dt);
        if (p.emoteTimer <= 0) {
          p.emoteId = undefined;
          p.emoteFlagId = undefined;
        }
      }
      if (p.refCardTimer && p.refCardTimer > 0) {
        p.refCardTimer = Math.max(0, p.refCardTimer - dt);
        if (p.refCardTimer <= 0) p.refCardKind = null;
      }

      if (!p.alive) {
        if (p.respawnTimer > 0) {
          p.respawnTimer -= dt;
          if (p.respawnTimer <= 0) {
            this.respawnPlayer(p);
          }
        }
        continue;
      }

      const input = this.consumePlayerInput(p.id);
      this.movePlayer(p, input, dt);
      this.handlePlayerActions(p, input);
      this.checkVoidFall(p);
    }

    this.rebuildSpatialGrid();
    this.resolvePlayerCollisions();

    for (const ball of this.balls) {
      this.stepBall(ball, dt);
    }
  }

  private consumePlayerInput(playerId: string): InputState {
    const inp = this.playerInputs.get(playerId);
    if (!inp) return EMPTY_INPUT;
    const copy = { ...inp };
    inp.actionJustPressed = false;
    inp.shotPower = undefined;
    inp.placeJustPressed = false;
    inp.interactJustPressed = false;
    return copy;
  }

  public movePlayer(p: EntityPlayer, input: InputState, dt: number): void {
    let mx = input.moveX;
    let my = input.moveY;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }

    const isMoving = len > 0.08;
    if (this.mode === 'AHLAM_ALASR' && typeof input.aimAngle === 'number' && Number.isFinite(input.aimAngle)) {
      p.facing = input.aimAngle;
    } else if (isMoving) {
      p.facing = Math.atan2(my, mx);
    }

    if (this.mode === 'ROCKET_GHALABA' && this.phase === 'PLAYING') {
      const curBoost = p.boost ?? 100;
      const isBoosting = input.sprint && curBoost > 1 && isMoving;
      if (isBoosting) {
        p.boost = Math.max(0, curBoost - dt * 36);
      } else {
        p.boost = Math.min(100, curBoost + dt * 11);
      }
      if (input.actionJustPressed && p.kickCooldown <= 0) {
        p.flipTimer = 0.24;
        p.kickCooldown = 0.72;
        const dashAng = isMoving ? Math.atan2(my, mx) : p.facing;
        p.facing = dashAng;
        p.vx += Math.cos(dashAng) * 340;
        p.vy += Math.sin(dashAng) * 340;
        this.spawnParticles(p.x, p.y, '#38bdf8', 7, 110);
      }
      const flipBonus = p.flipTimer && p.flipTimer > 0 ? 1.45 : 1;
      const maxSpd = (isBoosting ? 430 : 285) * flipBonus;
      const accel = isBoosting ? 9.5 : 5.8;
      const targetVx = mx * maxSpd;
      const targetVy = my * maxSpd;
      const blend = Math.min(1, dt * accel);
      p.vx += (targetVx - p.vx) * blend;
      p.vy += (targetVy - p.vy) * blend;
      if (isBoosting && Math.random() < 0.6) {
        const bx = p.x - Math.cos(p.facing) * 20;
        const by = p.y - Math.sin(p.facing) * 20;
        this.particles.push({
          x: bx + (Math.random() - 0.5) * 6,
          y: by + (Math.random() - 0.5) * 6,
          vx: -Math.cos(p.facing) * (90 + Math.random() * 60),
          vy: -Math.sin(p.facing) * (90 + Math.random() * 60),
          life: 0.2,
          maxLife: 0.24,
          size: 5,
          color: Math.random() < 0.5 ? '#f97316' : '#facc15',
        });
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (this.world.pitchBounds) {
        const pb = this.world.pitchBounds;
        const m = p.radius + 2;
        p.x = Math.max(pb.x + m, Math.min(pb.x + pb.w - m, p.x));
        p.y = Math.max(pb.y + m, Math.min(pb.y + pb.h - m, p.y));
      }
      return;
    }

    const canSprint = input.sprint && p.sprintStamina > 5 && isMoving;
    if (canSprint) {
      p.sprintStamina = Math.max(0, p.sprintStamina - dt * 32);
    } else {
      p.sprintStamina = Math.min(100, p.sprintStamina + dt * 20);
    }

    let speed =
      this.mode === 'POTATOLIGA_PYARENA'
        ? 265
        : this.mode === 'AHLAM_ALASR' || this.mode === 'SHROOM_RUSH'
          ? 238
          : this.mode === 'HOT_POTATO_SPORE'
            ? 232
            : 215;
    if (this.mode === 'HOT_POTATO_SPORE' && this.hotPotatoState?.carrierId === p.id) {
      speed *= 1.24;
    }
    if (canSprint) speed *= 1.38;
    if (p.speedBoostTimer > 0) speed *= 1.35;
    if (p.slowTimer && p.slowTimer > 0) speed *= 0.56;
    if (p.isKeeper) speed *= 1.12;

    const targetVx = mx * speed;
    const targetVy = my * speed;
    const blend = p.slipTimer && p.slipTimer > 0 ? Math.min(1, dt * 3.2) : Math.min(1, dt * 14);
    p.vx += (targetVx - p.vx) * blend;
    p.vy += (targetVy - p.vy) * blend;

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const lockedGates =
      this.mode === 'POTATOLIGA_PYARENA' ? this.pyArena?.gatesLocked : undefined;
    if ((this.world.solidRects && this.world.solidRects.length > 0) || lockedGates) {
      const pushFromRect = (r: { x: number; y: number; w: number; h: number }) => {
        const closestX = Math.max(r.x, Math.min(r.x + r.w, p.x));
        const closestY = Math.max(r.y, Math.min(r.y + r.h, p.y));
        const dx = p.x - closestX;
        const dy = p.y - closestY;
        const distSq = dx * dx + dy * dy;
        if (distSq < p.radius * p.radius) {
          if (distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const push = p.radius - dist;
            p.x += (dx / dist) * push;
            p.y += (dy / dist) * push;
          } else {
            const dLeft = Math.abs(p.x - r.x);
            const dRight = Math.abs(r.x + r.w - p.x);
            const dTop = Math.abs(p.y - r.y);
            const dBot = Math.abs(r.y + r.h - p.y);
            const minD = Math.min(dLeft, dRight, dTop, dBot);
            if (minD === dLeft) p.x = r.x - p.radius;
            else if (minD === dRight) p.x = r.x + r.w + p.radius;
            else if (minD === dTop) p.y = r.y - p.radius;
            else p.y = r.y + r.h + p.radius;
          }
        }
      };

      for (let pass = 0; pass < 2; pass++) {
        if (this.world.solidRects) {
          for (let i = 0; i < this.world.solidRects.length; i++) {
            pushFromRect(this.world.solidRects[i]);
          }
        }
        if (lockedGates) {
          for (let i = 0; i < PYARENA_GATES.length; i++) {
            const g = PYARENA_GATES[i];
            if (lockedGates[g.id]) {
              pushFromRect(g.rect);
            }
          }
        }
      }
    }

    const margin = p.radius + 8;
    p.x = Math.max(margin, Math.min(this.world.width - margin, p.x));
    p.y = Math.max(margin, Math.min(this.world.height - margin, p.y));

    if (this.mode.startsWith('ONE_NET') && p.isKeeper && this.world.oneNetGoal) {
      const g = this.world.oneNetGoal;
      p.x = Math.max(g.x - 16, Math.min(g.x + g.w + 16, p.x));
      p.y = Math.max(g.y + g.h + 12, Math.min(g.y + g.h + 112, p.y));
    }

    if (this.mode === 'PY_BASKET' && this.world.basketballCourtBounds) {
      const bc = this.world.basketballCourtBounds;
      const apron = 24;
      p.x = Math.max(bc.x - apron, Math.min(bc.x + bc.w + apron, p.x));
      p.y = Math.max(bc.y - apron, Math.min(bc.y + bc.h + apron, p.y));
    }

    if (this.mode === 'BALL_TAG' && this.ballTag) {
      const cx = this.ballTag.arenaCenter.x;
      const cy = this.ballTag.arenaCenter.y;
      const r = this.ballTag.arenaRadius;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const dist = Math.hypot(dx, dy);
      if (this.ballTag.shooterIds.includes(p.id)) {
        const minR = r + p.radius + 14;
        if (dist < minR) {
          const ang = dist > 0.01 ? Math.atan2(dy, dx) : 0;
          p.x = cx + Math.cos(ang) * minR;
          p.y = cy + Math.sin(ang) * minR;
        }
      } else {
        const maxR = r - p.radius - 6;
        if (dist > maxR && dist > 0.01) {
          const scale = maxR / dist;
          p.x = cx + dx * scale;
          p.y = cy + dy * scale;
        }
      }
    }
  }

  public getPlacementTile(p: EntityPlayer): { gx: number; gy: number } | null {
    if (!this.world.isVoidWorld || !p.alive) return null;
    const maxGx = Math.floor(this.world.width / TILE_SIZE) - 1;
    const maxGy = Math.floor(this.world.height / TILE_SIZE) - 1;
    const cos = Math.cos(p.facing);
    const sin = Math.sin(p.facing);
    let lastKey = '';
    for (const reach of [14, 22, 32, 42, 52, 62, 74, 86, 98]) {
      const gx = Math.floor((p.x + cos * reach) / TILE_SIZE);
      const gy = Math.floor((p.y + sin * reach) / TILE_SIZE);
      if (gx < 1 || gy < 1 || gx >= maxGx || gy >= maxGy) continue;
      const key = blockKey(gx, gy);
      if (key === lastKey) continue;
      lastKey = key;
      if (this.blocks.has(key)) continue;
      if (this.beds.some((b) => b.alive && b.gx === gx && b.gy === gy)) continue;
      if (
        this.world.shopPositions?.some(
          (s) => Math.floor(s.x / TILE_SIZE) === gx && Math.floor(s.y / TILE_SIZE) === gy
        )
      ) {
        continue;
      }
      return { gx, gy };
    }
    return null;
  }

  public isNearbyRefRack(p: EntityPlayer): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA') return false;
    const refPos = this.world.refRackPos;
    if (p.x >= 872 && p.x <= 1024 && p.y >= 88 && p.y <= 184) {
      return true;
    }
    return Boolean(refPos && Math.hypot(p.x - refPos.x, p.y - refPos.y) < Math.max(refPos.r, 110));
  }

  private findBreakableBlockTarget(p: EntityPlayer): WorldBlock | null {
    const cos = Math.cos(p.facing);
    const sin = Math.sin(p.facing);
    for (const reach of [22, 34, 46]) {
      const gx = Math.floor((p.x + cos * reach) / TILE_SIZE);
      const gy = Math.floor((p.y + sin * reach) / TILE_SIZE);
      const blk = this.blocks.get(blockKey(gx, gy));
      if (blk && blk.breakable) {
        return blk;
      }
    }
    return null;
  }

  private handlePlayerActions(p: EntityPlayer, input: InputState): void {
    if (this.mode === 'AHLAM_ALASR' && this.phase === 'PLAYING') {
      if (input.actionJustPressed && p.attackCooldown <= 0) {
        this.fireAhlamWeapon(p, input.aimAngle);
      }
      return;
    }
    if (this.mode === 'ROCKET_GHALABA') {
      return;
    }
    if (this.mode === 'SHROOM_RUSH' && this.phase === 'PLAYING') {
      if (input.actionJustPressed && p.kickCooldown <= 0) {
        this.performShroomBumpDash(p);
      }
      return;
    }
    if (this.mode === 'HOT_POTATO_SPORE' && this.phase === 'PLAYING') {
      if (input.actionJustPressed && p.kickCooldown <= 0) {
        this.performHotPotatoLunge(p);
      }
      return;
    }
    if (this.mode.startsWith('SKYWARS') || this.mode === 'DUEL_SKYWARS_1V1') {
      for (const chest of this.chests) {
        if (chest.opened) continue;
        const dist = Math.hypot(p.x - chest.x, p.y - chest.y);
        if (dist < 26 || (dist < 54 && (input.interactJustPressed || input.actionJustPressed))) {
          this.lootChest(p, chest);
        }
      }
    }

    for (const gen of this.generators) {
      if (gen.stored > 0 && Math.hypot(p.x - gen.x, p.y - gen.y) < 36) {
        if (gen.kind === 'iron') p.iron += gen.stored;
        if (gen.kind === 'gold') p.gold += gen.stored;
        if (gen.kind === 'diamond') p.diamond += gen.stored;
        gen.stored = 0;
        this.pendingSounds.push('pickup');
      }
    }

    if (this.mode === 'DUEL_BRIDGE_1V1' && this.world.bridgePortals) {
      const targetPortal = p.team === 'red' ? this.world.bridgePortals.blue : this.world.bridgePortals.red;
      if (Math.hypot(p.x - targetPortal.x, p.y - targetPortal.y) < targetPortal.r + p.radius) {
        this.scores[p.team] = (this.scores[p.team] || 0) + 1;
        p.goals += 1;
        this.onGoalScored(p.team, p.name);
        return;
      }
    }

    if (input.hotbarSlot === 3 && input.actionJustPressed) {
      if (p.apples > 0 && p.hp < p.maxHp) {
        p.apples -= 1;
        p.hp = Math.min(p.maxHp, p.hp + 10);
        this.spawnParticles(p.x, p.y, '#facc15', 8, 80);
        this.pendingSounds.push('pickup');
        return;
      }
    }

    const wantsPlace =
      input.placeJustPressed ||
      (this.world.isVoidWorld && input.hotbarSlot === 0 && input.actionJustPressed);
    if (wantsPlace && this.world.isVoidWorld && p.blocks > 0) {
      const target = this.getPlacementTile(p);
      if (target) {
        const key = blockKey(target.gx, target.gy);
        const kind =
          p.team === 'red'
            ? 'wool_red'
            : p.team === 'blue'
            ? 'wool_blue'
            : p.team === 'green'
            ? 'wool_green'
            : 'wool_yellow';
        this.blocks.set(key, {
          gx: target.gx,
          gy: target.gy,
          kind,
          team: p.team,
          breakable: true,
          hp: 1,
        });
        this.blocksVersion += 1;
        p.blocks -= 1;
        this.spawnParticles(
          target.gx * TILE_SIZE + 16,
          target.gy * TILE_SIZE + 16,
          TEAM_COLORS[p.team],
          5,
          50
        );
        this.pendingSounds.push('blockPlace');
        return;
      }
    }

    if (input.actionJustPressed) {
      let didKick = false;
      if (p.kickCooldown <= 0) {
        const charge =
          typeof input.shotPower === 'number' && Number.isFinite(input.shotPower)
            ? Math.max(0, Math.min(1, input.shotPower))
            : input.sprint
            ? 0.55
            : 0.35;
        const power = 300 + charge * 490 + (input.sprint ? 55 : 0);
        const burstColor = charge >= 0.78 ? '#ef4444' : charge >= 0.45 ? '#facc15' : '#ffffff';
        const burstCount = 4 + Math.round(charge * 12);

        for (const ball of this.balls) {
          const dist = Math.hypot(ball.x - p.x, ball.y - p.y);
          if (dist < p.radius + ball.radius + 26) {
            const dirX = Math.cos(p.facing);
            const dirY = Math.sin(p.facing);
            ball.vx = dirX * power + p.vx * 0.35;
            ball.vy = dirY * power + p.vy * 0.35;
            ball.lastTouchId = p.id;
            ball.lastTouchTeam = p.team;
            ball.shotFromX = p.x;
            ball.shotFromY = p.y;
            ball.squash = 0.25 + charge * 0.25;
            ball.trickDamage = undefined;
            ball.ballTrailColor = undefined;
            ball.trickLabel = undefined;
            ball.trickTimer = 0;

            if (this.mode === 'BALL_TAG' && this.ballTag) {
              if (this.ballTag.shooterIds.includes(p.id)) {
                ball.isTagShot = true;
                ball.ballTrailColor = '#ef4444';
                ball.trickTimer = 1.6;
                this.onBallTagShooterAttempt(p.id);
              } else {
                ball.isTagShot = false;
              }
            }

            p.kickCooldown = 0.25;
            didKick = true;
            this.spawnParticles(ball.x, ball.y, burstColor, burstCount, 80 + Math.round(charge * 90));
            if (charge >= 0.75) {
              this.shakeIntensity = Math.max(this.shakeIntensity, 4);
            }
            this.pendingSounds.push('kick');
          }
        }
      }

      if (!didKick && this.world.isVoidWorld && p.attackCooldown <= 0) {
        p.attackCooldown = 0.32;
        p.attackSwingTimer = 0.22;
        for (const bed of this.beds) {
          if (!bed.alive || bed.team === p.team) continue;
          const bx = bed.gx * TILE_SIZE + 16;
          const by = bed.gy * TILE_SIZE + 16;
          if (Math.hypot(p.x - bx, p.y - by) < 58) {
            bed.alive = false;
            this.spawnParticles(bx, by, bed.color, 20, 170);
            this.shakeIntensity = 9;
            this.hitstopTimer = 0.05;
            this.bannerText = `${bed.team.toUpperCase()} BED DESTROYED!`;
            this.bannerColor = bed.color;
            this.bannerTimer = 2.4;
            this.pendingSounds.push('bedBreak');
            this.checkEliminationVictory();
            return;
          }
        }

        let hitAnyPlayer = false;
        const meleeReach = 50;
        for (const other of this.players) {
          if (other.id === p.id || !other.alive || other.team === p.team || other.invulnTimer > 0) {
            continue;
          }
          const dx = other.x - p.x;
          const dy = other.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < meleeReach + other.radius) {
            hitAnyPlayer = true;
            const dmg = p.swordTier >= 3 ? 9 : p.swordTier === 2 ? 7 : p.swordTier === 1 ? 5 : 3;
            const kb = p.hasKbStick || input.hotbarSlot === 2 ? 490 : 290;
            const nx = dist > 0 ? dx / dist : Math.cos(p.facing);
            const ny = dist > 0 ? dy / dist : Math.sin(p.facing);
            other.hp -= dmg;
            other.vx += nx * kb;
            other.vy += ny * kb;
            other.hitFlashTimer = 0.16;
            other.lastHitById = p.id;
            this.spawnParticles(other.x, other.y, '#ef4444', 8, 120);
            this.pendingSounds.push('hit');
            this.shakeIntensity = 4;
            this.hitstopTimer = 0.035;
            if (other.hp <= 0) {
              this.killPlayer(other, p);
            }
          }
        }

        if (!hitAnyPlayer) {
          const blk = this.findBreakableBlockTarget(p);
          if (blk) {
            blk.hp -= 1;
            const bx = blk.gx * TILE_SIZE + 16;
            const by = blk.gy * TILE_SIZE + 16;
            const col = blk.team ? TEAM_COLORS[blk.team] : '#a4764c';
            if (blk.hp <= 0) {
              this.blocks.delete(blockKey(blk.gx, blk.gy));
              this.blocksVersion += 1;
              this.spawnParticles(bx, by, col, 8, 85);
            } else {
              this.spawnParticles(bx, by, col, 4, 50);
            }
            this.pendingSounds.push('blockBreak');
          }
        }
      }
    }
  }

  private lootChest(p: EntityPlayer, chest: ChestObject): void {
    chest.opened = true;
    if (chest.isMid) {
      p.swordTier = Math.max(p.swordTier, 3);
      p.blocks += 32;
      p.apples += 3;
      p.hasKbStick = true;
      p.speedBoostTimer = Math.max(p.speedBoostTimer, 10);
    } else if (chest.id.endsWith('_2')) {
      p.swordTier = Math.max(p.swordTier, 2);
      p.blocks += 24;
      p.apples += 2;
      p.speedBoostTimer = Math.max(p.speedBoostTimer, 6);
    } else {
      p.swordTier = Math.max(p.swordTier, 1);
      p.blocks += 24;
      p.apples += 1;
    }
    this.spawnParticles(chest.x, chest.y, chest.isMid ? '#38bdf8' : '#f59e0b', 12, 95);
    this.pendingSounds.push('chestOpen');
  }

  private checkVoidFall(p: EntityPlayer): void {
    if (!this.world.isVoidWorld || !p.alive) return;
    const gx = Math.floor(p.x / TILE_SIZE);
    const gy = Math.floor(p.y / TILE_SIZE);
    const r = 12;
    const onTile =
      this.blocks.has(blockKey(gx, gy)) ||
      this.blocks.has(blockKey(Math.floor((p.x - r) / TILE_SIZE), gy)) ||
      this.blocks.has(blockKey(Math.floor((p.x + r) / TILE_SIZE), gy)) ||
      this.blocks.has(blockKey(gx, Math.floor((p.y - r) / TILE_SIZE))) ||
      this.blocks.has(blockKey(gx, Math.floor((p.y + r) / TILE_SIZE)));

    if (!onTile) {
      this.killPlayer(p, null);
    }
  }

  private killPlayer(victim: EntityPlayer, killer: EntityPlayer | null): void {
    victim.alive = false;
    this.spawnParticles(victim.x, victim.y, TEAM_COLORS[victim.team] || victim.color, 14, 140);
    if (killer) {
      killer.kills += 1;
    } else if (victim.lastHitById) {
      const last = this.players.find((pl) => pl.id === victim.lastHitById);
      if (last) last.kills += 1;
    }

    this.pendingSounds.push('hit');

    let canRespawn = false;
    if (this.mode === 'DUEL_BRIDGE_1V1') {
      canRespawn = true;
      victim.respawnTimer = 1.5;
    } else if (this.mode.startsWith('BEDWARS') || this.mode === 'DUEL_BEDWARS_1V1') {
      const bed = this.beds.find((b) => b.team === victim.team);
      if (bed && bed.alive) {
        canRespawn = true;
        victim.respawnTimer = 3.0;
      }
    }

    if (!canRespawn) {
      victim.respawnTimer = -1;
      this.checkEliminationVictory();
    }
  }

  private respawnPlayer(p: EntityPlayer): void {
    const sp =
      this.mode === 'AHLAM_ALASR'
        ? AHLAM_SPAWN_POINTS[Math.floor(Math.random() * AHLAM_SPAWN_POINTS.length)]
        : getTeamSpawn(this.mode, p.team, this.world);
    p.x = sp.x;
    p.y = sp.y;
    p.vx = 0;
    p.vy = 0;
    p.hp = p.maxHp;
    p.alive = true;
    p.invulnTimer = 1.5;
    p.slowTimer = 0;
    p.slipTimer = 0;
    if (this.mode === 'AHLAM_ALASR' && !p.ahlamWeapon) {
      p.ahlamWeapon = pickRandomAhlamWeapon().id;
    }
  }

  private checkEliminationVictory(): void {
    if (!this.world.isVoidWorld || this.mode === 'DUEL_BRIDGE_1V1') return;
    const aliveTeams = new Set<TeamId>();
    for (const p of this.players) {
      const bed = this.beds.find((b) => b.team === p.team);
      if (p.alive || (bed && bed.alive)) {
        aliveTeams.add(p.team);
      }
    }
    if (aliveTeams.size <= 1) {
      const winner = Array.from(aliveTeams)[0] || null;
      this.finishMatchWithWinner(winner);
    }
  }

  private updateGenerators(dt: number): void {
    for (const gen of this.generators) {
      gen.timer += dt;
      if (gen.timer >= gen.interval) {
        gen.timer = 0;
        if (gen.stored < gen.maxStored) {
          gen.stored += 1;
        }
      }
    }
  }

  private static readonly GRID_CELL = 128;

  private rebuildSpatialGrid(): void {
    for (let i = 0; i < this.usedSpatialKeys.length; i++) {
      const bucket = this.spatialCells.get(this.usedSpatialKeys[i]);
      if (bucket) bucket.length = 0;
    }
    this.usedSpatialKeys.length = 0;
    this.playerIndexById.clear();

    const cell = GameSimulation.GRID_CELL;
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      this.playerIndexById.set(p.id, i);
      const cx = Math.floor(p.x / cell);
      const cy = Math.floor(p.y / cell);
      const key = (cx + 1024) * 4096 + (cy + 1024);
      let bucket = this.spatialCells.get(key);
      if (!bucket) {
        bucket = [];
        this.spatialCells.set(key, bucket);
      }
      if (bucket.length === 0) {
        this.usedSpatialKeys.push(key);
      }
      bucket.push(p);
    }
  }

  public queryNearbyPlayers(
    cxPos: number,
    cyPos: number,
    halfW: number,
    halfH: number,
    maxCount: number,
    mustIncludeId?: string
  ): EntityPlayer[] {
    if (this.players.length <= maxCount) {
      return this.players;
    }
    const cell = GameSimulation.GRID_CELL;
    const minCx = Math.floor((cxPos - halfW) / cell);
    const maxCx = Math.floor((cxPos + halfW) / cell);
    const minCy = Math.floor((cyPos - halfH) / cell);
    const maxCy = Math.floor((cyPos + halfH) / cell);

    const found: EntityPlayer[] = [];
    let hasMust = !mustIncludeId;
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const key = (cx + 1024) * 4096 + (cy + 1024);
        const bucket = this.spatialCells.get(key);
        if (!bucket || bucket.length === 0) continue;
        for (let i = 0; i < bucket.length; i++) {
          const p = bucket[i];
          if (Math.abs(p.x - cxPos) <= halfW && Math.abs(p.y - cyPos) <= halfH) {
            if (p.id === mustIncludeId) hasMust = true;
            found.push(p);
          }
        }
      }
    }

    if (!hasMust && mustIncludeId) {
      const self = this.playerById.get(mustIncludeId);
      if (self) found.push(self);
    }

    if (found.length <= maxCount) {
      return found;
    }

    // Keep the closest players when a dense crowd gathers in one spot
    found.sort((a, b) => {
      if (a.id === mustIncludeId) return -1;
      if (b.id === mustIncludeId) return 1;
      const da = (a.x - cxPos) * (a.x - cxPos) + (a.y - cyPos) * (a.y - cyPos);
      const db = (b.x - cxPos) * (b.x - cxPos) + (b.y - cyPos) * (b.y - cyPos);
      return da - db;
    });
    found.length = maxCount;
    return found;
  }

  private resolvePlayerCollisions(): void {
    const cell = GameSimulation.GRID_CELL;
    for (let i = 0; i < this.players.length; i++) {
      const a = this.players[i];
      if (!a.alive) continue;
      const acx = Math.floor(a.x / cell);
      const acy = Math.floor(a.y / cell);

      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const key = (acx + ox + 1024) * 4096 + (acy + oy + 1024);
          const bucket = this.spatialCells.get(key);
          if (!bucket || bucket.length === 0) continue;

          for (let k = 0; k < bucket.length; k++) {
            const b = bucket[k];
            if (!b.alive) continue;
            const bIdx = this.playerIndexById.get(b.id) ?? -1;
            if (bIdx <= i) continue;

            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minDist = a.radius + b.radius;
            const distSq = dx * dx + dy * dy;
            if (distSq > 0 && distSq < minDist * minDist) {
              const dist = Math.sqrt(distSq);
              const overlap = (minDist - dist) * 0.5;
              const nx = dx / dist;
              const ny = dy / dist;
              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;
            }
          }
        }
      }
    }
  }

  private stepBall(ball: BallEntity, dt: number): void {
    if (ball.trickTimer && ball.trickTimer > 0) {
      ball.trickTimer = Math.max(0, ball.trickTimer - dt);
      if (ball.trickLabel === 'رابونا' && Math.hypot(ball.vx, ball.vy) > 120) {
        // Authentic Rabona whip curve
        const ax = -ball.vy * 0.48;
        const ay = ball.vx * 0.48;
        ball.vx += ax * dt;
        ball.vy += ay * dt;
      }
      if (ball.ballTrailColor && Math.random() < 0.65) {
        this.particles.push({
          x: ball.x + (Math.random() - 0.5) * 8,
          y: ball.y + (Math.random() - 0.5) * 8,
          vx: -ball.vx * 0.08 + (Math.random() - 0.5) * 35,
          vy: -ball.vy * 0.08 + (Math.random() - 0.5) * 35,
          life: 0.22,
          maxLife: 0.25,
          size: 4,
          color: ball.ballTrailColor,
        });
      }
      if (ball.trickTimer <= 0) {
        ball.ballTrailColor = undefined;
        ball.trickLabel = undefined;
        if (!this.mode.includes('BALL_TAG')) {
          ball.trickDamage = undefined;
        }
      }
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    const damp = Math.pow(0.985, dt * 60);
    ball.vx *= damp;
    ball.vy *= damp;
    ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.04;
    ball.squash = Math.max(0, ball.squash - dt * 2.5);

    const cell = GameSimulation.GRID_CELL;
    const bcx = Math.floor(ball.x / cell);
    const bcy = Math.floor(ball.y / cell);
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const key = (bcx + ox + 1024) * 4096 + (bcy + oy + 1024);
        const bucket = this.spatialCells.get(key);
        if (!bucket || bucket.length === 0) continue;
        for (let k = 0; k < bucket.length; k++) {
          const p = bucket[k];
          if (!p.alive) continue;
          const dx = ball.x - p.x;
          const dy = ball.y - p.y;
          const minDist = p.radius + ball.radius;
          const distSq = dx * dx + dy * dy;
          if (distSq > 0 && distSq < minDist * minDist) {
            // In BALL_TAG, fast ball thrown by a shooter eliminates runners!
            if (
              this.mode === 'BALL_TAG' &&
              this.ballTag &&
              ball.isTagShot &&
              ball.lastTouchId &&
              this.ballTag.shooterIds.includes(ball.lastTouchId) &&
              this.ballTag.aliveRunnerIds.includes(p.id) &&
              Math.hypot(ball.vx, ball.vy) > 85
            ) {
              this.eliminateBallTagRunner(p, ball);
              continue;
            }

            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            ball.x += nx * overlap;
            ball.y += ny * overlap;
            const speed = Math.hypot(p.vx, p.vy);
            if (this.mode === 'ROCKET_GHALABA') {
              const flipMul = p.flipTimer && p.flipTimer > 0 ? 1.55 : 1.0;
              ball.vx = p.vx * 1.48 * flipMul + nx * Math.max(185, speed * 0.92 * flipMul);
              ball.vy = p.vy * 1.48 * flipMul + ny * Math.max(185, speed * 0.92 * flipMul);
              ball.squash = 0.34;
              if (speed > 260) {
                this.spawnParticles(ball.x, ball.y, '#facc15', 6, 150);
                this.pendingSounds.push('hit');
              }
            } else {
              ball.vx = p.vx * 1.15 + nx * Math.max(95, speed * 0.55);
              ball.vy = p.vy * 1.15 + ny * Math.max(95, speed * 0.55);
              ball.squash = 0.18;
            }
            ball.lastTouchId = p.id;
            ball.lastTouchTeam = p.team;
          }
        }
      }
    }

    if (this.mode === 'LOBBY') {
      const pad = 48;
      if (ball.x - ball.radius < pad) {
        ball.x = pad + ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.8;
      } else if (ball.x + ball.radius > this.world.width - pad) {
        ball.x = this.world.width - pad - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.8;
      }
      if (ball.y - ball.radius < pad) {
        ball.y = pad + ball.radius;
        ball.vy = Math.abs(ball.vy) * 0.8;
      } else if (ball.y + ball.radius > this.world.height - pad) {
        ball.y = this.world.height - pad - ball.radius;
        ball.vy = -Math.abs(ball.vy) * 0.8;
      }
      return;
    }

    if (this.mode === 'BALL_TAG') {
      const pad = 44;
      if (ball.x - ball.radius < pad) {
        ball.x = pad + ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.85;
        ball.isTagShot = false;
      } else if (ball.x + ball.radius > this.world.width - pad) {
        ball.x = this.world.width - pad - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.85;
        ball.isTagShot = false;
      }
      if (ball.y - ball.radius < pad) {
        ball.y = pad + ball.radius;
        ball.vy = Math.abs(ball.vy) * 0.85;
        ball.isTagShot = false;
      } else if (ball.y + ball.radius > this.world.height - pad) {
        ball.y = this.world.height - pad - ball.radius;
        ball.vy = -Math.abs(ball.vy) * 0.85;
        ball.isTagShot = false;
      }
      return;
    }

    if (this.mode === 'OPEN_WORLD' && ball.stadiumIndex !== undefined) {
      const st = this.stadiums[ball.stadiumIndex];
      if (!st) return;
      const goalH = st.goalH ?? 120;
      const goalTop = st.y + st.height / 2 - goalH / 2;
      const goalBot = st.y + st.height / 2 + goalH / 2;
      const inGoalY = ball.y > goalTop && ball.y < goalBot;

      if (ball.x - ball.radius < st.x) {
        if (inGoalY) {
          this.scoreOpenWorldGoal(st, 'blue', ball);
          return;
        }
        ball.x = st.x + ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.82;
      } else if (ball.x + ball.radius > st.x + st.width) {
        if (inGoalY) {
          this.scoreOpenWorldGoal(st, 'red', ball);
          return;
        }
        ball.x = st.x + st.width - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.82;
      }

      if (ball.y - ball.radius < st.y) {
        ball.y = st.y + ball.radius;
        ball.vy = Math.abs(ball.vy) * 0.82;
      } else if (ball.y + ball.radius > st.y + st.height) {
        ball.y = st.y + st.height - ball.radius;
        ball.vy = -Math.abs(ball.vy) * 0.82;
      }
      return;
    }

    if (this.mode.startsWith('ONE_NET') && this.world.oneNetGoal) {
      const g = this.world.oneNetGoal;
      const wallPad = 48;
      if (ball.y - ball.radius < g.y + g.h && ball.x > g.x && ball.x < g.x + g.w) {
        const scorer =
          this.players.find((pl) => pl.id === ball.lastTouchId && !pl.isKeeper) ||
          this.players.find((pl) => !pl.isKeeper);
        if (scorer) {
          scorer.goals += 1;
          const scoreKey = this.mode === 'ONE_NET_SOLO' ? scorer.id : scorer.team;
          this.scores[scoreKey] = (this.scores[scoreKey] || 0) + 1;
          this.onOneNetGoal(scorer, scoreKey);
        }
        return;
      }
      if (ball.x - ball.radius < wallPad) {
        ball.x = wallPad + ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.82;
      } else if (ball.x + ball.radius > this.world.width - wallPad) {
        ball.x = this.world.width - wallPad - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.82;
      }
      if (ball.y - ball.radius < wallPad) {
        ball.y = wallPad + ball.radius;
        ball.vy = Math.abs(ball.vy) * 0.82;
      } else if (ball.y + ball.radius > this.world.height - wallPad) {
        ball.y = this.world.height - wallPad - ball.radius;
        ball.vy = -Math.abs(ball.vy) * 0.82;
      }
      return;
    }

    if (this.mode === 'POTATOLIGA_PYARENA' && ball.id === 'pyarena_reserve_ball' && this.world.trainingPitchBounds) {
      const tp = this.world.trainingPitchBounds;
      const gTop = tp.y + tp.h / 2 - tp.goalH / 2;
      const gBot = tp.y + tp.h / 2 + tp.goalH / 2;
      const inGoalY = ball.y > gTop && ball.y < gBot;
      if (ball.x - ball.radius < tp.x) {
        if (inGoalY) {
          this.triggerGoalCelebration('#22c55e', tp.x, tp.y + tp.h / 2, tp.x, tp.y, tp.w, tp.h);
          this.pendingSounds.push('whistle');
          ball.x = tp.x + tp.w / 2;
          ball.y = tp.y + tp.h / 2;
          ball.vx = 0;
          ball.vy = 0;
          return;
        }
        ball.x = tp.x + ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.84;
      } else if (ball.x + ball.radius > tp.x + tp.w) {
        if (inGoalY) {
          this.triggerGoalCelebration('#22c55e', tp.x + tp.w, tp.y + tp.h / 2, tp.x, tp.y, tp.w, tp.h);
          this.pendingSounds.push('whistle');
          ball.x = tp.x + tp.w / 2;
          ball.y = tp.y + tp.h / 2;
          ball.vx = 0;
          ball.vy = 0;
          return;
        }
        ball.x = tp.x + tp.w - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.84;
      }
      if (ball.y - ball.radius < tp.y) {
        ball.y = tp.y + ball.radius;
        ball.vy = Math.abs(ball.vy) * 0.84;
      } else if (ball.y + ball.radius > tp.y + tp.h) {
        ball.y = tp.y + tp.h - ball.radius;
        ball.vy = -Math.abs(ball.vy) * 0.84;
      }
      return;
    }

    // Walled Indoor Futsal Arena: real bouncy perimeter walls + left/right goals
    if (this.mode === 'POTATOLIGA_PYARENA' && ball.id === 'pyarena_futsal_ball' && this.world.futsalPitchBounds) {
      const fp = this.world.futsalPitchBounds;
      const gTop = fp.y + fp.h / 2 - fp.goalH / 2;
      const gBot = fp.y + fp.h / 2 + fp.goalH / 2;
      const inGoalY = ball.y > gTop && ball.y < gBot;
      if (ball.x - ball.radius < fp.x) {
        if (inGoalY) {
          this.triggerGoalCelebration('#38bdf8', fp.x, fp.y + fp.h / 2, fp.x, fp.y, fp.w, fp.h);
          this.pendingSounds.push('whistle');
          ball.x = fp.x + fp.w / 2;
          ball.y = fp.y + fp.h / 2;
          ball.vx = 0;
          ball.vy = 0;
          return;
        }
        ball.x = fp.x + ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.9;
        this.pendingSounds.push('hit');
      } else if (ball.x + ball.radius > fp.x + fp.w) {
        if (inGoalY) {
          this.triggerGoalCelebration('#38bdf8', fp.x + fp.w, fp.y + fp.h / 2, fp.x, fp.y, fp.w, fp.h);
          this.pendingSounds.push('whistle');
          ball.x = fp.x + fp.w / 2;
          ball.y = fp.y + fp.h / 2;
          ball.vx = 0;
          ball.vy = 0;
          return;
        }
        ball.x = fp.x + fp.w - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.9;
        this.pendingSounds.push('hit');
      }
      if (ball.y - ball.radius < fp.y) {
        ball.y = fp.y + ball.radius;
        ball.vy = Math.abs(ball.vy) * 0.9;
        this.pendingSounds.push('hit');
      } else if (ball.y + ball.radius > fp.y + fp.h) {
        ball.y = fp.y + fp.h - ball.radius;
        ball.vy = -Math.abs(ball.vy) * 0.9;
        this.pendingSounds.push('hit');
      }
      return;
    }

    // Tennis Court: fenced boundary bounce + low-speed center net deflection
    if (this.mode === 'POTATOLIGA_PYARENA' && ball.id === 'pyarena_tennis_ball' && this.world.tennisCourtBounds) {
      const tc = this.world.tennisCourtBounds;
      const minX = tc.x - 28;
      const maxX = tc.x + tc.w + 28;
      const minY = tc.y - 20;
      const maxY = tc.y + tc.h + 20;
      if (ball.x - ball.radius < minX) {
        ball.x = minX + ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.86;
      } else if (ball.x + ball.radius > maxX) {
        ball.x = maxX - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.86;
      }
      if (ball.y - ball.radius < minY) {
        ball.y = minY + ball.radius;
        ball.vy = Math.abs(ball.vy) * 0.86;
      } else if (ball.y + ball.radius > maxY) {
        ball.y = maxY - ball.radius;
        ball.vy = -Math.abs(ball.vy) * 0.86;
      }
      const netX = tc.x + tc.w / 2;
      const speed = Math.hypot(ball.vx, ball.vy);
      if (Math.abs(ball.x - netX) < ball.radius + 3 && ball.y >= tc.y && ball.y <= tc.y + tc.h) {
        if (speed < 120) {
          ball.x = ball.x < netX ? netX - ball.radius - 3 : netX + ball.radius + 3;
          ball.vx = -ball.vx * 0.65;
        }
      }
      return;
    }

    // Basketball Court: court boundaries + left/right hoop swish scoring
    if (this.mode === 'POTATOLIGA_PYARENA' && ball.id === 'pyarena_basket_ball' && this.world.basketballCourtBounds) {
      const bc = this.world.basketballCourtBounds;
      const minX = bc.x - 20;
      const maxX = bc.x + bc.w + 20;
      const minY = bc.y - 20;
      const maxY = bc.y + bc.h + 20;
      if (ball.x - ball.radius < minX) {
        ball.x = minX + ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.85;
      } else if (ball.x + ball.radius > maxX) {
        ball.x = maxX - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.85;
      }
      if (ball.y - ball.radius < minY) {
        ball.y = minY + ball.radius;
        ball.vy = Math.abs(ball.vy) * 0.85;
      } else if (ball.y + ball.radius > maxY) {
        ball.y = maxY - ball.radius;
        ball.vy = -Math.abs(ball.vy) * 0.85;
      }
      const hoopY = bc.y + bc.h / 2;
      const leftHoopX = bc.x + 28;
      const rightHoopX = bc.x + bc.w - 28;
      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed > 65) {
        if (Math.hypot(ball.x - leftHoopX, ball.y - hoopY) < 21) {
          this.triggerGoalCelebration('#f97316', leftHoopX, hoopY, bc.x, bc.y, bc.w, bc.h);
          this.pendingSounds.push('goal');
          ball.x = leftHoopX + 36;
          ball.y = hoopY;
          ball.vx = 48;
          ball.vy = (Math.random() - 0.5) * 40;
          return;
        }
        if (Math.hypot(ball.x - rightHoopX, ball.y - hoopY) < 21) {
          this.triggerGoalCelebration('#f97316', rightHoopX, hoopY, bc.x, bc.y, bc.w, bc.h);
          this.pendingSounds.push('goal');
          ball.x = rightHoopX - 36;
          ball.y = hoopY;
          ball.vx = -48;
          ball.vy = (Math.random() - 0.5) * 40;
          return;
        }
      }
      return;
    }

    // Dedicated PY-basket mode: big court boundaries + real +2 / +3 scoring (first to 21)
    if (this.mode === 'PY_BASKET' && this.world.basketballCourtBounds) {
      const bc = this.world.basketballCourtBounds;
      const minX = bc.x - 14;
      const maxX = bc.x + bc.w + 14;
      const minY = bc.y - 14;
      const maxY = bc.y + bc.h + 14;
      if (ball.x - ball.radius < minX) {
        ball.x = minX + ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.86;
      } else if (ball.x + ball.radius > maxX) {
        ball.x = maxX - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.86;
      }
      if (ball.y - ball.radius < minY) {
        ball.y = minY + ball.radius;
        ball.vy = Math.abs(ball.vy) * 0.86;
      } else if (ball.y + ball.radius > maxY) {
        ball.y = maxY - ball.radius;
        ball.vy = -Math.abs(ball.vy) * 0.86;
      }
      const hoopY = bc.y + bc.h / 2;
      const leftHoopX = bc.x + 42;
      const rightHoopX = bc.x + bc.w - 42;
      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed > 55) {
        const hitLeft = Math.hypot(ball.x - leftHoopX, ball.y - hoopY) < 22;
        const hitRight = Math.hypot(ball.x - rightHoopX, ball.y - hoopY) < 22;
        if (hitLeft || hitRight) {
          const hoopX = hitLeft ? leftHoopX : rightHoopX;
          const scoringTeam: TeamId = hitLeft ? 'blue' : 'red';
          const shotX = ball.shotFromX ?? ball.x;
          const shotY = ball.shotFromY ?? ball.y;
          const shotDist = Math.hypot(shotX - hoopX, shotY - hoopY);
          const pts = shotDist >= 230 ? 3 : 2;
          this.scores[scoringTeam] = (this.scores[scoringTeam] || 0) + pts;
          const scorer = this.players.find((pl) => pl.id === ball.lastTouchId);
          if (scorer) scorer.goals += pts;
          const col = pts === 3 ? '#facc15' : TEAM_COLORS[scoringTeam];
          this.triggerGoalCelebration(col, hoopX, hoopY, bc.x, bc.y, bc.w, bc.h);
          this.pendingSounds.push('goal');
          this.bannerText = scorer
            ? `${pts === 3 ? '3PT! +3' : '+2!'} · ${scorer.name}`
            : pts === 3
            ? '3PT! +3'
            : 'SWISH! +2';
          this.bannerColor = col;
          this.bannerTimer = 2.0;
          ball.x = hoopX;
          ball.y = hoopY;
          ball.vx = 0;
          ball.vy = 0;
          ball.shotFromX = undefined;
          ball.shotFromY = undefined;
          if ((this.scores[scoringTeam] || 0) >= 21) {
            this.finishMatchWithWinner(scoringTeam);
          } else {
            this.phase = 'GOAL_FREEZE';
            this.goalFreezeTimer = 1.25;
          }
          return;
        }
      }
      return;
    }

    if (this.world.pitchBounds) {
      const p = this.world.pitchBounds;
      const goalTop = p.y + p.h / 2 - p.goalH / 2;
      const goalBot = p.y + p.h / 2 + p.goalH / 2;
      const inGoalY = ball.y > goalTop && ball.y < goalBot;

      // Rocket Ghalaba chamfered corner bumpers so the giant ball never gets trapped in corners
      if (this.mode === 'ROCKET_GHALABA') {
        const ch = 68;
        const corners: [number, number, number, number][] = [
          [p.x, p.y, 1, 1],
          [p.x + p.w, p.y, -1, 1],
          [p.x, p.y + p.h, 1, -1],
          [p.x + p.w, p.y + p.h, -1, -1],
        ];
        for (const [cx, cy, sx, sy] of corners) {
          const lx = (ball.x - cx) * sx;
          const ly = (ball.y - cy) * sy;
          if (lx + ly < ch + ball.radius * 1.4) {
            const nx = sx * Math.SQRT1_2;
            const ny = sy * Math.SQRT1_2;
            const push = ch + ball.radius * 1.4 - (lx + ly);
            ball.x += nx * push * 0.72;
            ball.y += ny * push * 0.72;
            const dot = ball.vx * nx + ball.vy * ny;
            if (dot < 0) {
              ball.vx -= 1.88 * dot * nx;
              ball.vy -= 1.88 * dot * ny;
            }
          }
        }
      }

      const bounce = this.mode === 'ROCKET_GHALABA' ? 0.9 : 0.84;
      if (ball.x - ball.radius < p.x) {
        if (inGoalY) {
          this.creditScorer('blue', ball);
          this.onGoalScored('blue', this.findScorerName(ball));
          return;
        }
        ball.x = p.x + ball.radius;
        ball.vx = Math.abs(ball.vx) * bounce;
      } else if (ball.x + ball.radius > p.x + p.w) {
        if (inGoalY) {
          this.creditScorer('red', ball);
          this.onGoalScored('red', this.findScorerName(ball));
          return;
        }
        ball.x = p.x + p.w - ball.radius;
        ball.vx = -Math.abs(ball.vx) * bounce;
      }

      if (ball.y - ball.radius < p.y) {
        ball.y = p.y + ball.radius;
        ball.vy = Math.abs(ball.vy) * bounce;
      } else if (ball.y + ball.radius > p.y + p.h) {
        ball.y = p.y + p.h - ball.radius;
        ball.vy = -Math.abs(ball.vy) * bounce;
      }
    }
  }

  private findScorerName(ball: BallEntity): string {
    const p = this.players.find((pl) => pl.id === ball.lastTouchId);
    return p ? p.name : '';
  }

  private creditScorer(scoringTeam: TeamId, ball: BallEntity): void {
    this.scores[scoringTeam] = (this.scores[scoringTeam] || 0) + 1;
    const p = this.players.find((pl) => pl.id === ball.lastTouchId && pl.team === scoringTeam);
    if (p) p.goals += 1;
  }

  private scoreOpenWorldGoal(st: StadiumInfo, scoringTeam: 'red' | 'blue', ball: BallEntity): void {
    if (st.resetTimer > 0) return;
    const goalX = scoringTeam === 'red' ? st.x + st.width : st.x;
    const goalY = st.y + st.height / 2;
    if (scoringTeam === 'red') st.redScore += 1;
    else st.blueScore += 1;

    const scorer = this.players.find((pl) => pl.id === ball.lastTouchId);
    if (scorer) scorer.goals += 1;

    ball.x = st.x + st.width / 2;
    ball.y = st.y + st.height / 2;
    ball.vx = 0;
    ball.vy = 0;
    this.pendingSounds.push('goal');
    const human = this.getHuman();
    const nearHuman =
      !human || Math.hypot(human.x - (st.x + st.width / 2), human.y - (st.y + st.height / 2)) < st.width * 1.15;
    if (nearHuman) {
      this.triggerGoalCelebration(TEAM_COLORS[scoringTeam], goalX, goalY, st.x, st.y, st.width, st.height);
    }

    if (st.redScore >= 5 || st.blueScore >= 5) {
      st.winner = st.redScore >= 5 ? 'red' : 'blue';
      st.resetTimer = 3.5;
      for (const p of this.players) {
        if (Math.hypot(p.x - (st.x + st.width / 2), p.y - (st.y + st.height / 2)) < st.width) {
          this.pendingRewards.push({
            playerId: p.id,
            coins: p.team === st.winner ? 40 : 10,
            win: p.team === st.winner,
            goals: p.goals,
            kills: 0,
          });
        }
      }
    }
  }

  private onGoalScored(scoringTeam: TeamId, scorerName: string): void {
    this.pendingSounds.push('goal');
    this.hitstopTimer = 0.06;

    const p = this.world.pitchBounds;
    const pyColor =
      this.mode === 'POTATOLIGA_PYARENA' && this.pyArena
        ? scoringTeam === 'red'
          ? this.pyArena.teamA.color
          : this.pyArena.teamB.color
        : TEAM_COLORS[scoringTeam];
    const goalX = p
      ? scoringTeam === 'red'
        ? p.x + p.w
        : p.x
      : this.balls[0]?.x ?? this.world.width / 2;
    const goalY = p ? p.y + p.h / 2 : this.balls[0]?.y ?? this.world.height / 2;

    this.triggerGoalCelebration(
      pyColor,
      goalX,
      goalY,
      p?.x ?? 0,
      p?.y ?? 0,
      p?.w ?? this.world.width,
      p?.h ?? this.world.height
    );

    this.bannerText = scorerName ? `GOAL! ${scorerName}` : 'GOAL!';
    this.bannerColor = pyColor;
    this.bannerTimer = 2.4;

    if (this.mode === 'POTATOLIGA_PYARENA') {
      if (this.pyArena) {
        if (scoringTeam === 'red') this.pyArena.teamA.score += 1;
        else if (scoringTeam === 'blue') this.pyArena.teamB.score += 1;
        if (!this.pyArena.cornerScreen) {
          this.pyArena.cornerScreen = createDefaultPyArenaState().cornerScreen!;
        }
        this.pyArena.cornerScreen.goalAnimUntil = Date.now() + 5500;
        this.pyArena.cornerScreen.lastGoalScorer = scorerName || '';
        this.pyArena.cornerScreen.lastGoalTeamName =
          scoringTeam === 'red' ? this.pyArena.teamA.name : this.pyArena.teamB.name;
        this.pyArena.cornerScreen.lastGoalTeamColor = pyColor;
        this.pyArena.version += 1;
      }
      if (this.balls[0] && this.world.pitchBounds) {
        const pb = this.world.pitchBounds;
        this.balls[0].x = pb.x + pb.w / 2;
        this.balls[0].y = pb.y + pb.h / 2;
        this.balls[0].vx = 0;
        this.balls[0].vy = 0;
        this.balls[0].lastTouchId = null;
      }
      return;
    }

    if (this.mode === 'ROCKET_GHALABA') {
      // Exclusive Rocket Ghalaba goal explosion + deep stadium horn + radial car blast!
      this.pendingSounds.push('goalHorn');
      this.shakeIntensity = 18;
      if (!this.rocketState) this.rocketState = this.createInitialRocketState();
      this.rocketState.explosion = {
        x: goalX,
        y: goalY,
        color: pyColor,
        timer: 1.75,
        maxTimer: 1.75,
      };
      this.spawnParticles(goalX, goalY, pyColor, 34, 420);
      this.spawnParticles(goalX, goalY, '#facc15', 22, 340);
      for (const pl of this.players) {
        const dx = pl.x - goalX;
        const dy = pl.y - goalY;
        const dist = Math.max(40, Math.hypot(dx, dy));
        const power = Math.max(260, 780 - dist * 0.45);
        pl.vx = (dx / dist) * power;
        pl.vy = (dy / dist) * power;
      }
      if (this.rocketState.isOvertime) {
        this.bannerText = scorerName ? `GOLDEN GOAL! ${scorerName}` : 'GOLDEN GOAL!';
        this.bannerColor = '#facc15';
        this.bannerTimer = 3.6;
        this.finishMatchWithWinner(scoringTeam);
        return;
      }
      this.phase = 'GOAL_FREEZE';
      this.goalFreezeTimer = 2.3;
      return;
    }

    const goalCap = this.mode.startsWith('DUEL_') ? 5 : 99;
    if ((this.scores[scoringTeam] || 0) >= goalCap) {
      this.finishMatchWithWinner(scoringTeam);
      return;
    }
    this.phase = 'GOAL_FREEZE';
    this.goalFreezeTimer = 2.0;
  }

  private onOneNetGoal(scorer: EntityPlayer, scoreKey: string): void {
    this.pendingSounds.push('goal');
    const goalCol = scorer.team === 'ffa' ? scorer.color : TEAM_COLORS[scorer.team];
    const p = this.world.pitchBounds;
    const goalX = p ? p.x + p.w : this.balls[0]?.x ?? this.world.width / 2;
    const goalY = p ? p.y + p.h / 2 : this.balls[0]?.y ?? this.world.height / 2;
    this.triggerGoalCelebration(
      goalCol,
      goalX,
      goalY,
      p?.x ?? 0,
      p?.y ?? 0,
      p?.w ?? this.world.width,
      p?.h ?? this.world.height
    );
    this.bannerText = `GOAL! ${scorer.name}`;
    this.bannerColor = goalCol;
    this.bannerTimer = 2.4;

    if ((this.scores[scoreKey] || 0) >= 5) {
      this.winnerTeam = scorer.team;
      this.winnerName = scorer.name;
      this.winnerId = scorer.id;
      if (!this.rewardsGranted) {
        this.rewardsGranted = true;
        for (const p of this.players) {
          const won =
            this.mode === 'ONE_NET_SOLO'
              ? p.id === scorer.id
              : !p.isKeeper && p.team === scorer.team;
          this.pendingRewards.push({
            playerId: p.id,
            coins: won ? 60 : 15,
            win: won,
            goals: p.goals,
            kills: 0,
          });
        }
      }
      this.phase = 'PICK_KEEPER';
      return;
    }

    this.phase = 'GOAL_FREEZE';
    this.goalFreezeTimer = 1.8;
  }

  private resetKickoffPositions(): void {
    for (const p of this.players) {
      const sp = getTeamSpawn(this.mode, p.isKeeper ? 'keeper' : p.team, this.world);
      p.x = sp.x;
      p.y = sp.y;
      p.vx = 0;
      p.vy = 0;
    }
    if (this.balls[0]) {
      this.resetBall(this.balls[0]);
    }
  }

  private resetBall(ball: BallEntity): void {
    ball.x = this.world.width / 2;
    ball.y = this.world.height / 2;
    ball.vx = 0;
    ball.vy = 0;
    ball.lastTouchId = null;
  }

  private finishTimedMatch(): void {
    if (this.mode === 'AHLAM_ALASR') {
      const champ = [...this.players].sort((a, b) => b.kills - a.kills)[0];
      this.phase = 'ENDED';
      this.winnerId = champ?.id ?? null;
      this.winnerName = champ?.name ?? null;
      this.winnerTeam = 'ffa';
      this.pendingSounds.push('whistle');
      if (!this.rewardsGranted) {
        this.rewardsGranted = true;
        for (const p of this.players) {
          const won = p.id === this.winnerId;
          this.pendingRewards.push({
            playerId: p.id,
            coins: won ? 75 : 25,
            win: won,
            goals: 0,
            kills: p.kills,
          });
        }
      }
      return;
    }
    if (this.mode === 'SHROOM_RUSH') {
      const sc = this.shroomRushState?.scores || {};
      const champ = [...this.players].sort((a, b) => (sc[b.id] || 0) - (sc[a.id] || 0))[0];
      this.finishFfaWinner(champ?.id ?? null, champ?.name ?? null);
      return;
    }
    const red = this.scores.red || 0;
    const blue = this.scores.blue || 0;
    if (red > blue) this.finishMatchWithWinner('red');
    else if (blue > red) this.finishMatchWithWinner('blue');
    else this.finishMatchWithWinner(null);
  }

  private finishMatchWithWinner(winner: TeamId | null): void {
    this.phase = 'ENDED';
    this.winnerTeam = winner;
    this.pendingSounds.push('whistle');
    if (!this.rewardsGranted) {
      this.rewardsGranted = true;
      for (const p of this.players) {
        const won = Boolean(winner && p.team === winner);
        this.pendingRewards.push({
          playerId: p.id,
          coins: won ? 60 : winner === null ? 25 : 15,
          win: won,
          goals: p.goals,
          kills: p.kills,
        });
      }
    }
  }

  private clampToWaitingDiamond(p: EntityPlayer): void {
    if (!this.world.waitBox) return;
    const cx = this.world.waitBox.x + this.world.waitBox.w / 2;
    const cy = this.world.waitBox.y + this.world.waitBox.h / 2;
    const maxSum = 160; // inside the oak log ring
    const dx = p.x - cx;
    const dy = p.y - cy;
    const sum = Math.abs(dx) + Math.abs(dy);
    if (sum > maxSum) {
      const scale = maxSum / sum;
      p.x = cx + dx * scale;
      p.y = cy + dy * scale;
    }
  }

  private clampToIslandWaitBounds(p: EntityPlayer): void {
    const sp = getTeamSpawn(this.mode, p.team, this.world);
    const maxOffset = 68;
    p.x = Math.max(sp.x - maxOffset, Math.min(sp.x + maxOffset, p.x));
    p.y = Math.max(sp.y - maxOffset, Math.min(sp.y + maxOffset, p.y));
  }

  public getNearbyNpc(p: EntityPlayer): LobbyNpc | null {
    if (this.mode !== 'LOBBY') return null;
    for (const npc of LOBBY_NPCS) {
      if (Math.hypot(p.x - npc.x, p.y - npc.y) < 72) {
        return npc;
      }
    }
    return null;
  }

  public getNearbyCityNpc(p: EntityPlayer): string | null {
    if (this.mode !== 'OPEN_WORLD') return null;
    for (const cn of CITY_NPCS) {
      if (Math.hypot(p.x - cn.x, p.y - cn.y) < 88) {
        return cn.id;
      }
    }
    return null;
  }

  public applyCityBoost(playerId: string, duration = 12): void {
    const p = this.players.find((pl) => pl.id === playerId);
    if (!p) return;
    p.speedBoostTimer = Math.max(p.speedBoostTimer, duration);
    p.hp = p.maxHp;
    this.spawnParticles(p.x, p.y, '#4ade80', 12, 110);
    this.pendingSounds.push('pickup');
  }

  public isNearbyShop(p: EntityPlayer): boolean {
    if (!this.world.shopPositions) return false;
    for (const s of this.world.shopPositions) {
      if (Math.hypot(p.x - s.x, p.y - s.y) < 72) return true;
    }
    return false;
  }

  public isNearbyControlBooth(p: EntityPlayer): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA' || !this.world.controlBoothPos) return false;
    const cb = this.world.controlBoothPos;
    return Math.hypot(p.x - cb.x, p.y - cb.y) < Math.max(cb.r, 115);
  }

  public getNearbyKitRack(p: EntityPlayer): 'A' | 'B' | null {
    if (this.mode !== 'POTATOLIGA_PYARENA') return null;
    const home = this.world.kitRackHomePos;
    if (
      (p.x >= 1490 && p.x <= 1806 && p.y >= 36 && p.y <= 328) ||
      (home && Math.hypot(p.x - home.x, p.y - home.y) < Math.max(home.r, 135))
    ) {
      return 'A';
    }
    const away = this.world.kitRackAwayPos;
    if (
      (p.x >= 2034 && p.x <= 2350 && p.y >= 36 && p.y <= 328) ||
      (away && Math.hypot(p.x - away.x, p.y - away.y) < Math.max(away.r, 135))
    ) {
      return 'B';
    }
    return null;
  }

  public isInVipZone(p: EntityPlayer): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA' || !this.world.vipZoneBounds) return false;
    const vz = this.world.vipZoneBounds;
    if (p.x >= 1814 && p.x <= 2026) return false;
    return p.x >= vz.x && p.x <= vz.x + vz.w && p.y >= vz.y && p.y <= vz.y + vz.h;
  }

  public isPlayerInCommentaryBooth(p: EntityPlayer): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA' || !this.world.commentaryBoothBounds) return false;
    const b = this.world.commentaryBoothBounds;
    return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  }

  public getNearbyCommentaryBoothItem(p: EntityPlayer): 'mic' | 'notebook' | 'screen' | null {
    if (!this.isPlayerInCommentaryBooth(p)) return null;
    const mic = this.world.commentaryMicPos;
    const scr = this.world.commentaryScreenPos;
    const nb = this.world.commentaryNotebookPos;
    let bestItem: 'mic' | 'notebook' | 'screen' | null = null;
    let bestDist = Infinity;
    if (mic) {
      const d = Math.hypot(p.x - mic.x, p.y - mic.y);
      if (d <= mic.r && d < bestDist) {
        bestDist = d;
        bestItem = 'mic';
      }
    }
    if (nb) {
      const d = Math.hypot(p.x - nb.x, p.y - nb.y);
      if (d <= nb.r && d < bestDist) {
        bestDist = d;
        bestItem = 'notebook';
      }
    }
    if (scr) {
      const d = Math.hypot(p.x - scr.x, p.y - scr.y);
      if (d <= scr.r && d < bestDist) {
        bestDist = d;
        bestItem = 'screen';
      }
    }
    return bestItem;
  }

  public togglePyArenaCommentary(playerId: string): { ok: boolean; active: boolean } {
    if (this.mode !== 'POTATOLIGA_PYARENA' || !this.pyArena) return { ok: false, active: false };
    const p = this.playerById.get(playerId);
    if (!p || !this.isPlayerInCommentaryBooth(p)) return { ok: false, active: false };
    if (this.pyArena.commentatorId === playerId) {
      this.pyArena.commentatorId = null;
      this.pyArena.commentatorName = null;
      this.pyArena.version += 1;
      this.pendingSounds.push('pickup');
      return { ok: true, active: false };
    }
    this.pyArena.commentatorId = p.id;
    this.pyArena.commentatorName = p.name;
    this.pyArena.version += 1;
    this.pendingSounds.push('pickup');
    return { ok: true, active: true };
  }

  public stopPyArenaCommentary(playerId: string): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA' || !this.pyArena) return false;
    if (this.pyArena.commentatorId !== playerId) return false;
    this.pyArena.commentatorId = null;
    this.pyArena.commentatorName = null;
    this.pyArena.version += 1;
    this.pendingSounds.push('pickup');
    return true;
  }

  public isNearbyFanStore(p: EntityPlayer): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA') return false;
    const fs = this.world.fanStorePos;
    if (fs && Math.hypot(p.x - fs.x, p.y - fs.y) < fs.r) return true;
    const fk = this.world.fanStoreKioskPos;
    if (fk && Math.hypot(p.x - fk.x, p.y - fk.y) < fk.r) return true;
    return false;
  }

  public isNearbyRestaurant(p: EntityPlayer): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA' || !this.world.restaurantPos) return false;
    const rp = this.world.restaurantPos;
    return Math.hypot(p.x - rp.x, p.y - rp.y) < rp.r;
  }

  public getNearbyPyScreen(p: EntityPlayer): 'corner' | 'exterior' | null {
    if (this.mode !== 'POTATOLIGA_PYARENA') return null;
    const ext = this.world.exteriorScreenPos;
    if (ext && Math.hypot(p.x - ext.x, p.y - ext.y) <= ext.r) {
      return 'exterior';
    }
    const cor = this.world.cornerScreenPos;
    if (cor && Math.hypot(p.x - cor.x, p.y - cor.y) <= cor.r) {
      return 'corner';
    }
    return null;
  }

  public warpPyArenaZone(
    playerId: string,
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
  ): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA') return false;
    const p = this.playerById.get(playerId);
    if (!p) return false;
    const spots: Record<typeof zone, { x: number; y: number; facing: number }> = {
      gate: { x: 1920, y: 2235, facing: -Math.PI / 2 },
      pitch: { x: 1920, y: 1260, facing: 0 },
      ultras: { x: 1120, y: 1260, facing: 0 },
      vip: { x: 1450, y: 618, facing: Math.PI / 2 },
      control: { x: 1742, y: 618, facing: Math.PI / 2 },
      reserve: { x: 3430, y: 1250, facing: 0 },
      futsal: { x: 3470, y: 320, facing: 0 },
      tennis: { x: 3470, y: 770, facing: 0 },
      basketball: { x: 1200, y: 2690, facing: 0 },
      fanzone: { x: 1920, y: 2660, facing: -Math.PI / 2 },
      restaurant: { x: 2600, y: 2628, facing: -Math.PI / 2 },
      store: { x: 2455, y: 2258, facing: -Math.PI / 2 },
      parking: { x: 460, y: 1520, facing: 0 },
      tunnel: { x: 1920, y: 390, facing: Math.PI / 2 },
    };
    const dest = spots[zone];
    if (!dest) return false;
    p.x = dest.x;
    p.y = dest.y;
    p.vx = 0;
    p.vy = 0;
    p.facing = dest.facing;
    return true;
  }

  public equipPyArenaKit(playerId: string, side: 'A' | 'B'): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA' || !this.pyArena) return false;
    const p = this.playerById.get(playerId);
    if (!p) return false;
    p.pyKitSide = side;
    p.pyRefKit = null;
    p.refCardKind = null;
    p.refCardTimer = 0;
    p.team = side === 'A' ? 'red' : 'blue';
    p.color = side === 'A' ? this.pyArena.teamA.color : this.pyArena.teamB.color;
    p.pv = (p.pv ?? 1) + 1;
    this.pendingSounds.push('pickup');
    return true;
  }

  public equipPyArenaStoreItem(
    playerId: string,
    kind: 'kit' | 'scarf' | 'hat' | 'clear_all',
    side: 'A' | 'B' | null
  ): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA' || !this.pyArena) return false;
    const p = this.playerById.get(playerId);
    if (!p) return false;
    if (kind === 'clear_all') {
      p.pyKitSide = null;
      p.pyScarfSide = null;
      p.pyFanHatSide = null;
      if (!p.pyRefKit) {
        p.color = p.baseColor || '#22c55e';
        p.team = this.pickBalancedTeam(this.mode, p.id);
      }
      p.pv = (p.pv ?? 1) + 1;
      this.pendingSounds.push('pickup');
      return true;
    }
    if (kind === 'kit') {
      if (!side) {
        p.pyKitSide = null;
        if (!p.pyRefKit) {
          p.color = p.baseColor || '#22c55e';
          p.team = this.pickBalancedTeam(this.mode, p.id);
        }
      } else {
        p.pyKitSide = side;
        p.pyRefKit = null;
        p.refCardKind = null;
        p.refCardTimer = 0;
        p.team = side === 'A' ? 'red' : 'blue';
        p.color = side === 'A' ? this.pyArena.teamA.color : this.pyArena.teamB.color;
      }
      p.pv = (p.pv ?? 1) + 1;
      this.spawnParticles(p.x, p.y - 12, p.color, 10, 90);
      this.pendingSounds.push('pickup');
      return true;
    }
    if (kind === 'scarf') {
      p.pyScarfSide = side;
      const col = side === 'A' ? this.pyArena.teamA.color : side === 'B' ? this.pyArena.teamB.color : '#cbd5e1';
      p.pv = (p.pv ?? 1) + 1;
      this.spawnParticles(p.x, p.y - 12, col, 10, 90);
      this.pendingSounds.push('pickup');
      return true;
    }
    if (kind === 'hat') {
      p.pyFanHatSide = side;
      const col = side === 'A' ? this.pyArena.teamA.color : side === 'B' ? this.pyArena.teamB.color : '#cbd5e1';
      p.pv = (p.pv ?? 1) + 1;
      this.spawnParticles(p.x, p.y - 18, col, 10, 90);
      this.pendingSounds.push('pickup');
      return true;
    }
    return false;
  }

  public orderPyArenaFood(playerId: string, itemId: string): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA') return false;
    const p = this.playerById.get(playerId);
    if (!p || !p.alive) return false;
    const item = PYARENA_FAN_MENU_ITEMS.find((m) => m.id === itemId);
    if (!item) return false;
    p.speedBoostTimer = Math.max(p.speedBoostTimer, item.boostSeconds);
    p.sprintStamina = 100;
    this.spawnParticles(p.x, p.y - 16, item.accentColor, 14, 110);
    this.pendingSounds.push('pickup');
    return true;
  }

  public equipPyArenaRefKit(playerId: string, colorId: PyRefKitColorId | null): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA' || !this.pyArena) return false;
    const p = this.playerById.get(playerId);
    if (!p) return false;
    if (colorId === null) {
      p.pyRefKit = null;
      p.refCardKind = null;
      p.refCardTimer = 0;
      p.color = p.baseColor || '#22c55e';
      p.team = this.pickBalancedTeam(this.mode, p.id);
      p.pv = (p.pv ?? 1) + 1;
      this.pendingSounds.push('pickup');
      return true;
    }
    const def = PY_REF_KIT_BY_ID[colorId];
    if (!def) return false;
    p.pyRefKit = colorId;
    p.pyKitSide = null;
    p.team = 'ffa';
    p.color = def.body;
    p.pv = (p.pv ?? 1) + 1;
    this.pendingSounds.push('pickup');
    return true;
  }

  public triggerRefAction(playerId: string, action: 'yellow' | 'red' | 'whistle'): boolean {
    if (this.mode !== 'POTATOLIGA_PYARENA') return false;
    const p = this.playerById.get(playerId);
    if (!p || !p.alive || !p.pyRefKit) return false;
    if (action === 'yellow') {
      p.refCardKind = 'yellow';
      p.refCardTimer = 2.4;
      this.spawnParticles(p.x, p.y - 26, '#facc15', 10, 85);
      this.pendingSounds.push('pickup');
      return true;
    }
    if (action === 'red') {
      p.refCardKind = 'red';
      p.refCardTimer = 2.4;
      this.spawnParticles(p.x, p.y - 26, '#ef4444', 12, 95);
      this.pendingSounds.push('pickup');
      return true;
    }
    if (action === 'whistle') {
      this.spawnParticles(p.x, p.y - 18, '#f8fafc', 12, 110);
      this.pendingSounds.push('whistle');
      return true;
    }
    return false;
  }

  public applyPyArenaControl(action: PyArenaControlAction): { ok: boolean; error?: string } {
    if (this.mode !== 'POTATOLIGA_PYARENA' || !this.pyArena) {
      return { ok: false };
    }
    const st = this.pyArena;
    const bump = () => {
      st.version += 1;
    };

    switch (action.kind) {
      case 'toggle_lights':
        st.lightsOn = !st.lightsOn;
        this.pendingSounds.push('click' in this.pendingSounds ? 'pickup' : 'pickup');
        bump();
        return { ok: true };

      case 'set_music': {
        const videoId = extractYouTubeVideoId(action.youtubeUrl || '');
        if (!videoId) {
          return { ok: false, error: 'رابط يوتيوب غير صالح — أدخل رابط YouTube صحيح.' };
        }
        st.youtubeVideoId = videoId;
        st.youtubeUrl = `https://youtu.be/${videoId}`;
        this.pendingSounds.push('pickup');
        bump();
        return { ok: true };
      }

      case 'stop_music':
        st.youtubeVideoId = null;
        st.youtubeUrl = '';
        bump();
        return { ok: true };

      case 'toggle_scoreboard':
        st.scoreboardVisible = !st.scoreboardVisible;
        bump();
        return { ok: true };

      case 'set_half_duration':
        st.halfDurationSec = action.seconds === 300 ? 300 : 600;
        st.clockRemaining = st.halfDurationSec;
        st.clockRunning = false;
        bump();
        return { ok: true };

      case 'clock_toggle':
        if (st.clockRemaining <= 0) {
          st.clockRemaining = st.halfDurationSec;
        }
        st.clockRunning = !st.clockRunning;
        this.pendingSounds.push('whistle');
        bump();
        return { ok: true };

      case 'clock_reset':
        st.clockRemaining = st.halfDurationSec;
        st.clockRunning = false;
        bump();
        return { ok: true };

      case 'set_half':
        st.half = action.half === 2 ? 2 : 1;
        bump();
        return { ok: true };

      case 'update_team': {
        const target = action.side === 'B' ? st.teamB : st.teamA;
        if (typeof action.name === 'string') {
          const clean = action.name.replace(/[\r\n<>]+/g, ' ').trim().slice(0, 14);
          if (clean) target.name = clean;
        }
        let appearanceChanged = false;
        if (typeof action.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(action.color)) {
          target.color = action.color;
          appearanceChanged = true;
        }
        if (typeof action.secondaryColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(action.secondaryColor)) {
          target.secondaryColor = action.secondaryColor;
          appearanceChanged = true;
        }
        if (action.pattern && VALID_PYARENA_KIT_PATTERNS.has(action.pattern)) {
          target.pattern = action.pattern;
          appearanceChanged = true;
        }
        if (appearanceChanged) {
          for (let i = 0; i < this.players.length; i++) {
            const pl = this.players[i];
            if (pl.pyKitSide === action.side || pl.pyScarfSide === action.side || pl.pyFanHatSide === action.side) {
              if (pl.pyKitSide === action.side) {
                pl.color = target.color;
              }
              pl.pv = (pl.pv ?? 1) + 1;
            }
          }
        }
        if (typeof action.score === 'number' && Number.isFinite(action.score)) {
          target.score = Math.max(0, Math.min(99, Math.round(action.score)));
        }
        bump();
        return { ok: true };
      }

      case 'set_lineup': {
        if (action.formation && PYARENA_FORMATIONS[action.formation]) {
          st.lineupFormation = action.formation;
        }
        if (Array.isArray(action.players)) {
          st.lineupPlayers = action.players.slice(0, 11).map((entry, idx) => ({
            slotIndex: idx,
            roleLabel: String(entry.roleLabel || 'PL').slice(0, 5),
            playerId: typeof entry.playerId === 'string' ? entry.playerId : null,
            name: String(entry.name || `PY #${idx + 1}`).replace(/[\r\n<>]+/g, ' ').trim().slice(0, 16) || `PY #${idx + 1}`,
            number: Math.max(1, Math.min(99, Math.round(Number(entry.number) || idx + 1))),
            color: /^#[0-9a-fA-F]{6}$/.test(String(entry.color || '')) ? String(entry.color) : '#22c55e',
            kit: entry.kit,
            hat: entry.hat,
            skinColor: entry.skinColor,
            hairStyle: entry.hairStyle,
            hairColor: entry.hairColor,
          }));
        }
        if (typeof action.visible === 'boolean') {
          st.lineupVisible = action.visible;
        }
        bump();
        return { ok: true };
      }

      case 'trigger_lineup_anim':
        st.lineupVisible = true;
        st.lineupSeq += 1;
        this.pendingSounds.push('cheer');
        bump();
        return { ok: true };

      case 'hide_lineup':
        st.lineupVisible = false;
        bump();
        return { ok: true };

      case 'trigger_flare':
        st.flareActiveUntil = Date.now() + 8000;
        this.pendingSounds.push('flare');
        this.shakeIntensity = 6;
        if (this.world.ultrasBounds) {
          const ub = this.world.ultrasBounds;
          for (let i = 0; i < 6; i++) {
            this.spawnParticles(
              ub.x + ub.w * 0.75,
              ub.y + 80 + i * 110,
              i % 2 === 0 ? '#22c55e' : '#facc15',
              12,
              140
            );
          }
        }
        bump();
        return { ok: true };

      case 'trigger_sfx':
        if (action.sfx === 'horn' || action.sfx === 'cheer' || action.sfx === 'whistle') {
          this.pendingSounds.push(action.sfx);
        }
        return { ok: true };

      case 'reset_ball':
        if (this.balls[0] && this.world.pitchBounds) {
          const p = this.world.pitchBounds;
          this.balls[0].x = p.x + p.w / 2;
          this.balls[0].y = p.y + p.h / 2;
          this.balls[0].vx = 0;
          this.balls[0].vy = 0;
          this.balls[0].lastTouchId = null;
          this.pendingSounds.push('whistle');
        }
        return { ok: true };

      case 'set_cam_zoom':
        st.camZoom = Math.max(0.7, Math.min(1.25, Number(action.zoom) || 1));
        bump();
        return { ok: true };

      case 'toggle_gate': {
        if (!st.gatesLocked) {
          st.gatesLocked = createDefaultGatesLocked();
        }
        const gateId = action.gateId as PyArenaGateId;
        if (!PYARENA_GATES.some((g) => g.id === gateId)) {
          return { ok: false };
        }
        st.gatesLocked[gateId] =
          typeof action.locked === 'boolean' ? action.locked : !st.gatesLocked[gateId];
        this.pendingSounds.push('pickup');
        bump();
        return { ok: true };
      }

      case 'set_all_gates': {
        if (!st.gatesLocked) {
          st.gatesLocked = createDefaultGatesLocked();
        }
        const lockVal = Boolean(action.locked);
        for (const g of PYARENA_GATES) {
          if (action.fanOnly && !g.isFanGate) continue;
          st.gatesLocked[g.id] = lockVal;
        }
        this.pendingSounds.push('pickup');
        bump();
        return { ok: true };
      }

      case 'set_corner_screen': {
        if (!st.cornerScreen) {
          st.cornerScreen = createDefaultPyArenaState().cornerScreen!;
        }
        const cs = st.cornerScreen;
        if (action.mode !== 'score' && action.mode !== 'youtube' && action.mode !== 'text') {
          return { ok: false };
        }
        cs.mode = action.mode;
        if (action.mode === 'youtube') {
          const vid = extractYouTubeVideoId(action.youtubeUrl || '');
          if (!vid) {
            return { ok: false, error: 'رابط يوتيوب غير صالح لشاشة الزاوية — أدخل رابط YouTube صحيح.' };
          }
          cs.youtubeVideoId = vid;
          cs.youtubeUrl = `https://youtu.be/${vid}`;
        }
        if (typeof action.text === 'string') {
          const clean = action.text.replace(/[\r\n<>]+/g, ' ').trim().slice(0, 64);
          cs.text = clean || 'PyArena';
        }
        this.pendingSounds.push('pickup');
        bump();
        return { ok: true };
      }

      case 'trigger_goal_screen_anim': {
        if (!st.cornerScreen) {
          st.cornerScreen = createDefaultPyArenaState().cornerScreen!;
        }
        st.cornerScreen.goalAnimUntil = Date.now() + 5500;
        st.cornerScreen.lastGoalTeamName = st.teamA.name;
        st.cornerScreen.lastGoalTeamColor = st.teamA.color;
        st.cornerScreen.lastGoalScorer = '';
        this.pendingSounds.push('goal');
        bump();
        return { ok: true };
      }

      case 'set_exterior_screen': {
        if (!st.exteriorScreen) {
          st.exteriorScreen = createDefaultPyArenaState().exteriorScreen!;
        }
        const es = st.exteriorScreen;
        if (
          action.mode !== 'date' &&
          action.mode !== 'youtube' &&
          action.mode !== 'image' &&
          action.mode !== 'score' &&
          action.mode !== 'text'
        ) {
          return { ok: false };
        }
        es.mode = action.mode;
        if (typeof action.dateText === 'string') {
          const cleanDate = action.dateText.replace(/[\r\n<>]+/g, ' ').trim().slice(0, 48);
          es.dateText = cleanDate || 'TBD';
        }
        if (action.mode === 'youtube') {
          const vid = extractYouTubeVideoId(action.youtubeUrl || '');
          if (!vid) {
            return { ok: false, error: 'رابط يوتيوب غير صالح للشاشة الخارجية — أدخل رابط YouTube صحيح.' };
          }
          es.youtubeVideoId = vid;
          es.youtubeUrl = `https://youtu.be/${vid}`;
        }
        if (action.imageDataUrl !== undefined) {
          const check = sanitizePyArenaImageInput(action.imageDataUrl);
          if (!check.ok) {
            return { ok: false, error: 'صيغة أو حجم الصورة غير مدعوم — اختر صورة PNG/JPG أصغر.' };
          }
          if (check.value !== es.imageDataUrl) {
            es.imageDataUrl = check.value;
            es.imageRev = (es.imageRev || 1) + 1;
          }
        }
        if (typeof action.text === 'string') {
          const cleanTxt = action.text.replace(/[\r\n<>]+/g, ' ').trim().slice(0, 72);
          es.text = cleanTxt || 'PyArena';
        }
        this.pendingSounds.push('pickup');
        bump();
        return { ok: true };
      }
    }
    return { ok: false };
  }

  public triggerGoalCelebration(
    teamColor: string,
    goalX: number,
    goalY: number,
    _pitchX = 0,
    _pitchY = 0,
    _pitchW = this.world.width,
    _pitchH = this.world.height
  ): void {
    // Sound-only goal celebration (confetti/fireworks disabled)
    this.goalCelebrationTimer = 3.6;
    this.goalCelebrationColor = teamColor || '#facc15';
    this.goalCelebrationX = goalX;
    this.goalCelebrationY = goalY;
    this.goalSeq += 1;
  }

  private spawnParticles(x: number, y: number, color: string, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 380) {
        this.particles.shift();
      }
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 3 + Math.floor(Math.random() * 3),
        color,
      });
    }
  }

  private updateParticles(dt: number): void {
    const stepMul = dt * 60;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      if (pt.gravity) {
        pt.vy += pt.gravity * dt;
      }
      const dragPow = Math.pow(pt.drag ?? 0.92, stepMul);
      pt.vx *= dragPow;
      pt.vy *= dragPow;
      const wobble =
        pt.wobbleAmp && pt.phase !== undefined
          ? Math.sin(pt.phase + pt.life * 9) * pt.wobbleAmp * dt
          : 0;
      pt.x += pt.vx * dt + wobble;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  // Server exports authoritative snapshot
  public exportSnapshot(roomId: string, population: ServerPopulationInfo): ServerSnapshotPayload {
    const meta = MODE_META[this.mode];
    const snap: ServerSnapshotPayload = {
      roomId,
      mode: this.mode,
      phase: this.phase,
      timeRemaining: this.timeRemaining,
      waitCountdown: this.waitCountdown,
      minPlayers: meta.minPlayers,
      maxPlayers: meta.maxPlayers,
      roomPlayerCount: this.players.length,
      scores: { ...this.scores },
      winnerTeam: this.winnerTeam,
      winnerName: this.winnerName,
      winnerId: this.winnerId,
      bannerText: this.bannerText,
      bannerColor: this.bannerColor,
      shakeIntensity: this.shakeIntensity,
      players: this.players.map((p) => ({ ...p })),
      balls: this.balls.map((b) => ({ ...b })),
      blocks: Array.from(this.blocks.values()),
      blocksVersion: this.blocksVersion,
      beds: this.beds.map((b) => ({ ...b })),
      generators: this.generators.map((g) => ({ ...g })),
      chests: this.chests.map((c) => ({ ...c })),
      stadiums: this.stadiums.map((s) => ({ ...s })),
      ...(this.pyArena ? { pyArena: this.pyArena } : {}),
      ...(this.ballTag ? { ballTag: this.ballTag } : {}),
      ...(this.brainQuiz ? { brainQuiz: this.brainQuiz } : {}),
      ...(this.rocketState ? { rocketState: this.rocketState } : {}),
      ...(this.ahlamState ? { ahlamState: this.ahlamState } : {}),
      ...(this.shroomRushState ? { shroomRushState: this.shroomRushState } : {}),
      ...(this.hotPotatoState ? { hotPotatoState: this.hotPotatoState } : {}),
      ...(this.logoBattleState ? { logoBattleState: this.logoBattleState } : {}),
      soundEvents: this.pendingSounds.splice(0),
      rewards: this.pendingRewards.splice(0),
      population,
      ackSeqByPlayer: { ...this.ackSeqByPlayer },
    };
    return snap;
  }

  // Client reconciles with authoritative snapshot & sets interpolation targets
  public applyServerSnapshot(
    snap: ServerSnapshotPayload,
    localPlayerId: string,
    pendingInputs: { seq: number; input: InputState; dt: number }[] = []
  ): void {
    this.localPlayerId = localPlayerId;
    this.lastPopulation = snap.population;
    if (snap.roomPlayerCount !== undefined) {
      this.roomPlayerCount = snap.roomPlayerCount;
    }

    if (this.mode !== snap.mode) {
      this.loadMode(snap.mode);
    }

    const prevRedScore = this.scores.red || 0;
    const prevBlueScore = this.scores.blue || 0;
    const prevPyA = this.pyArena?.teamA.score ?? 0;
    const prevPyB = this.pyArena?.teamB.score ?? 0;

    this.phase = snap.phase;
    this.timeRemaining = snap.timeRemaining;
    this.waitCountdown = snap.waitCountdown;
    this.scores = snap.scores;
    this.winnerTeam = snap.winnerTeam;
    this.winnerName = snap.winnerName;
    this.winnerId = snap.winnerId ?? null;
    this.bannerText = snap.bannerText;
    this.bannerColor = snap.bannerColor;
    if (snap.pyArena !== undefined) {
      const nextPy = snap.pyArena;
      if (
        nextPy.exteriorScreen &&
        nextPy.exteriorScreen.imageDataUrl === '__KEEP__' &&
        this.pyArena?.exteriorScreen &&
        this.pyArena.exteriorScreen.imageRev === nextPy.exteriorScreen.imageRev
      ) {
        nextPy.exteriorScreen.imageDataUrl = this.pyArena.exteriorScreen.imageDataUrl;
      }
      this.pyArena = nextPy;
    }
    if (snap.ballTag !== undefined) {
      this.ballTag = snap.ballTag;
    }
    if (snap.brainQuiz !== undefined) {
      this.brainQuiz = snap.brainQuiz;
    }
    if (snap.rocketState !== undefined) {
      this.rocketState = snap.rocketState;
    }
    if (snap.ahlamState !== undefined) {
      this.ahlamState = snap.ahlamState;
    }
    if (snap.shroomRushState !== undefined) {
      this.shroomRushState = snap.shroomRushState;
    }
    if (snap.hotPotatoState !== undefined) {
      this.hotPotatoState = snap.hotPotatoState;
    }
    if (snap.logoBattleState !== undefined) {
      this.logoBattleState = snap.logoBattleState;
    }
    if (snap.shakeIntensity > this.shakeIntensity) {
      this.shakeIntensity = snap.shakeIntensity;
    }

    const pyScoreUp = Boolean(
      snap.pyArena && (snap.pyArena.teamA.score > prevPyA || snap.pyArena.teamB.score > prevPyB)
    );
    if (snap.soundEvents?.includes('goal') || pyScoreUp) {
      const p = this.world.pitchBounds;
      const scoredRight =
        (snap.pyArena && snap.pyArena.teamA.score > prevPyA) ||
        (snap.scores.red || 0) > prevRedScore;
      const scoredLeft =
        (snap.pyArena && snap.pyArena.teamB.score > prevPyB) ||
        (snap.scores.blue || 0) > prevBlueScore;
      const teamColor = snap.pyArena
        ? scoredRight
          ? snap.pyArena.teamA.color
          : scoredLeft
            ? snap.pyArena.teamB.color
            : snap.bannerColor
        : snap.bannerColor || (scoredRight ? TEAM_COLORS.red : TEAM_COLORS.blue);
      const gx = p
        ? scoredLeft
          ? p.x
          : scoredRight
            ? p.x + p.w
            : p.x + p.w / 2
        : this.balls[0]?.x ?? this.world.width / 2;
      const gy = p ? p.y + p.h / 2 : this.balls[0]?.y ?? this.world.height / 2;
      this.triggerGoalCelebration(
        teamColor,
        gx,
        gy,
        p?.x ?? 0,
        p?.y ?? 0,
        p?.w ?? this.world.width,
        p?.h ?? this.world.height
      );
    }

    // Reconcile players & hydrate compact cached profiles
    const prevById = this.playerById;
    const nextPlayers: EntityPlayer[] = new Array(snap.players.length);
    const nextMap = new Map<string, EntityPlayer>();

    for (let i = 0; i < snap.players.length; i++) {
      const sp = snap.players[i];
      const prev = prevById.get(sp.id);
      const isHuman = sp.id === localPlayerId;

      // Cache or hydrate cosmetic profile fields
      let cached = this.profileCache.get(sp.id);
      if (sp.name !== undefined) {
        cached = {
          name: sp.name,
          color: sp.color || '#22c55e',
          kit: sp.kit || 'solid',
          hat: sp.hat || 'none',
          skinColor: sp.skinColor || '#dfb48c',
          hairStyle: sp.hairStyle || 'short',
          hairColor: sp.hairColor || '#141418',
          rank: sp.rank || 'player',
          rankLabel: sp.rankLabel || '',
          rankColors: sp.rankColors,
          pyKitSide: sp.pyKitSide ?? null,
          pyRefKit: sp.pyRefKit ?? null,
          pyScarfSide: sp.pyScarfSide ?? null,
          pyFanHatSide: sp.pyFanHatSide ?? null,
          number: sp.number ?? 10,
          pv: sp.pv ?? 1,
        };
        if (this.profileCache.size > 1500) {
          this.profileCache.clear();
        }
        this.profileCache.set(sp.id, cached);
      } else if (!cached && prev) {
        cached = {
          name: prev.name,
          color: prev.color,
          kit: prev.kit || 'solid',
          hat: prev.hat || 'none',
          skinColor: prev.skinColor || '#dfb48c',
          hairStyle: prev.hairStyle || 'short',
          hairColor: prev.hairColor || '#141418',
          rank: prev.rank || 'player',
          rankLabel: prev.rankLabel || '',
          rankColors: prev.rankColors,
          pyKitSide: prev.pyKitSide ?? null,
          pyRefKit: prev.pyRefKit ?? null,
          pyScarfSide: prev.pyScarfSide ?? null,
          pyFanHatSide: prev.pyFanHatSide ?? null,
          number: prev.number,
          pv: prev.pv ?? 1,
        };
      }

      const name = sp.name ?? cached?.name ?? 'Player';
      const color = sp.color ?? cached?.color ?? '#22c55e';
      const kit = sp.kit ?? cached?.kit ?? 'solid';
      const hat = sp.hat ?? cached?.hat ?? 'none';
      const skinColor = sp.skinColor ?? cached?.skinColor ?? '#dfb48c';
      const hairStyle = sp.hairStyle ?? cached?.hairStyle ?? 'short';
      const hairColor = sp.hairColor ?? cached?.hairColor ?? '#141418';
      const rank = sp.rank ?? cached?.rank ?? 'player';
      const rankLabel = sp.rankLabel ?? cached?.rankLabel ?? '';
      const rankColors = sp.rankColors ?? cached?.rankColors;
      const pyKitSide = sp.pyKitSide !== undefined ? sp.pyKitSide : cached?.pyKitSide ?? null;
      const pyRefKit = sp.pyRefKit !== undefined ? sp.pyRefKit : cached?.pyRefKit ?? null;
      const pyScarfSide = sp.pyScarfSide !== undefined ? sp.pyScarfSide : cached?.pyScarfSide ?? null;
      const pyFanHatSide = sp.pyFanHatSide !== undefined ? sp.pyFanHatSide : cached?.pyFanHatSide ?? null;
      const number = sp.number ?? cached?.number ?? 10;
      const hp = sp.hp ?? 20;
      const maxHp = sp.maxHp ?? 20;
      const respawnTimer = sp.respawnTimer ?? 0;
      const invulnTimer = sp.invulnTimer ?? 0;
      const hitFlashTimer = sp.hitFlashTimer ?? 0;
      const speedBoostTimer = sp.speedBoostTimer ?? 0;
      const swordTier = sp.swordTier ?? 0;
      const hasKbStick = sp.hasKbStick ?? false;
      const blocks = sp.blocks ?? 0;
      const apples = sp.apples ?? 0;
      const iron = sp.iron ?? 0;
      const gold = sp.gold ?? 0;
      const diamond = sp.diamond ?? 0;
      const kills = sp.kills ?? 0;
      const goals = sp.goals ?? 0;
      let refCardKind = sp.refCardKind ?? null;
      let refCardTimer = sp.refCardTimer ?? 0;
      if (isHuman && prev?.refCardTimer && prev.refCardTimer > 1.8 && refCardTimer <= 0) {
        refCardKind = prev.refCardKind ?? null;
        refCardTimer = prev.refCardTimer;
      }
      let emoteId = sp.emoteId;
      let emoteTimer = sp.emoteTimer ?? 0;
      let emoteFlagId = sp.emoteFlagId;
      if (isHuman && Date.now() < this.localEmoteStopUntil) {
        emoteId = undefined;
        emoteTimer = 0;
        emoteFlagId = undefined;
      } else if (
        isHuman &&
        Date.now() < this.localEmoteStartUntil &&
        prev?.emoteId &&
        (!emoteId || emoteTimer <= 0)
      ) {
        emoteId = prev.emoteId;
        emoteTimer = prev.emoteTimer ?? 100000;
        emoteFlagId = prev.emoteFlagId;
      } else if (
        !isHuman &&
        emoteId &&
        emoteTimer > 0 &&
        (prev?.emoteId !== emoteId || emoteTimer > (prev?.emoteTimer ?? 0) + 0.5)
      ) {
        this.spawnEmoteParticles(sp.x, sp.y, emoteId);
      }

      const isKeeper = Boolean(sp.isKeeper);
      const attackSwingTimer = prev?.attackSwingTimer ?? 0;

      let resolved: EntityPlayer;
      if (!prev) {
        resolved = {
          ...sp,
          name,
          color,
          kit,
          hat,
          skinColor,
          hairStyle,
          hairColor,
          rank,
          rankLabel,
          rankColors,
          pyKitSide,
          pyRefKit,
          pyScarfSide,
          pyFanHatSide,
          refCardKind,
          refCardTimer,
          number,
          isKeeper,
          hp,
          maxHp,
          respawnTimer,
          invulnTimer,
          attackCooldown: sp.attackCooldown ?? 0,
          attackSwingTimer: 0,
          kickCooldown: sp.kickCooldown ?? 0,
          sprintStamina: sp.sprintStamina ?? 100,
          speedBoostTimer,
          hitFlashTimer,
          swordTier,
          hasKbStick,
          blocks,
          apples,
          iron,
          gold,
          diamond,
          kills,
          goals,
          emoteId,
          emoteTimer,
          emoteFlagId,
          isHuman,
          targetX: sp.x,
          targetY: sp.y,
          targetFacing: sp.facing,
        };
      } else if (isHuman) {
        const simClone: EntityPlayer = {
          ...prev,
          ...sp,
          name,
          color,
          kit,
          hat,
          skinColor,
          hairStyle,
          hairColor,
          rank,
          rankLabel,
          rankColors,
          pyKitSide,
          pyRefKit,
          pyScarfSide,
          pyFanHatSide,
          refCardKind,
          refCardTimer,
          number,
          isKeeper,
          hp,
          maxHp,
          respawnTimer,
          invulnTimer,
          attackSwingTimer,
          speedBoostTimer,
          hitFlashTimer,
          swordTier,
          hasKbStick,
          blocks,
          apples,
          iron,
          gold,
          diamond,
          kills,
          goals,
          emoteId,
          emoteTimer,
          emoteFlagId,
          isHuman: true,
        };
        for (let k = 0; k < pendingInputs.length; k++) {
          this.movePlayer(simClone, pendingInputs[k].input, pendingInputs[k].dt);
        }
        const err = Math.hypot(simClone.x - prev.x, simClone.y - prev.y);
        const snapPos = err > 115;
        const deadband = err < 18;
        resolved = {
          ...simClone,
          x: snapPos ? sp.x : deadband ? prev.x : prev.x + (simClone.x - prev.x) * 0.12,
          y: snapPos ? sp.y : deadband ? prev.y : prev.y + (simClone.y - prev.y) * 0.12,
          vx: prev.vx,
          vy: prev.vy,
          facing: prev.facing,
          targetX: simClone.x,
          targetY: simClone.y,
          targetFacing: prev.facing,
        };
      } else {
        resolved = {
          ...prev,
          ...sp,
          name,
          color,
          kit,
          hat,
          skinColor,
          hairStyle,
          hairColor,
          rank,
          rankLabel,
          rankColors,
          pyKitSide,
          pyRefKit,
          pyScarfSide,
          pyFanHatSide,
          refCardKind,
          refCardTimer,
          number,
          isKeeper,
          hp,
          maxHp,
          respawnTimer,
          invulnTimer,
          attackSwingTimer,
          speedBoostTimer,
          hitFlashTimer,
          swordTier,
          hasKbStick,
          blocks,
          apples,
          iron,
          gold,
          diamond,
          kills,
          goals,
          emoteId,
          emoteTimer,
          emoteFlagId,
          isHuman: false,
          x: prev.x,
          y: prev.y,
          facing: prev.facing,
          targetX: sp.x,
          targetY: sp.y,
          targetFacing: sp.facing,
        };
      }
      nextPlayers[i] = resolved;
      nextMap.set(resolved.id, resolved);
    }

    this.players = nextPlayers;
    this.playerById = nextMap;

    // Reconcile server-authoritative balls with smooth interpolation targets
    const prevBalls = new Map(this.balls.map((b) => [b.id, b]));
    this.balls = snap.balls.map((sb) => {
      const prev = prevBalls.get(sb.id);
      if (!prev) {
        return { ...sb, targetX: sb.x, targetY: sb.y };
      }
      const err = Math.hypot(sb.x - prev.x, sb.y - prev.y);
      return {
        ...sb,
        x: err > 120 ? sb.x : prev.x,
        y: err > 120 ? sb.y : prev.y,
        targetX: sb.x,
        targetY: sb.y,
      };
    });

    if (snap.blocks !== undefined) {
      this.blocks.clear();
      for (const blk of snap.blocks) {
        this.blocks.set(blockKey(blk.gx, blk.gy), blk);
      }
      this.blocksVersion = snap.blocksVersion ?? this.blocksVersion + 1;
    }
    this.beds = snap.beds;
    this.generators = snap.generators;
    this.chests = snap.chests;
    this.stadiums = snap.stadiums;

    // Update active Open World stadium index for local player
    if (this.mode === 'OPEN_WORLD') {
      const human = this.getHuman();
      if (human && this.stadiums.length > 0) {
        let bestIdx = 0;
        let bestDist = Infinity;
        for (const st of this.stadiums) {
          const d = Math.hypot(human.x - (st.x + st.width / 2), human.y - (st.y + st.height / 2));
          if (d < bestDist) {
            bestDist = d;
            bestIdx = st.index;
          }
        }
        this.activeStadiumIndex = bestIdx;
      }
    }
  }

  // Smooth 60Hz client visual interpolation + local prediction step between server snapshots
  public clientPredictAndInterpolate(dt: number, localInput: InputState): void {
    const shakeDecay = this.goalCelebrationTimer > 0 ? 14 : 26;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * shakeDecay);
    if (this.goalCelebrationTimer > 0) {
      this.goalCelebrationTimer = Math.max(0, this.goalCelebrationTimer - dt);
    }
    if (this.mode === 'ROCKET_GHALABA' && this.rocketState?.explosion) {
      this.rocketState.explosion.timer = Math.max(0, this.rocketState.explosion.timer - dt);
      if (this.rocketState.explosion.timer <= 0) {
        this.rocketState.explosion = null;
      }
    }
    if (this.mode === 'HOT_POTATO_SPORE' && this.hotPotatoState?.explosion) {
      this.hotPotatoState.explosion.timer = Math.max(0, this.hotPotatoState.explosion.timer - dt);
      if (this.hotPotatoState.explosion.timer <= 0) {
        this.hotPotatoState.explosion = null;
      }
    }
    this.updateParticles(dt);

    for (const p of this.players) {
      if (p.attackSwingTimer && p.attackSwingTimer > 0) {
        p.attackSwingTimer = Math.max(0, p.attackSwingTimer - dt);
      }
      if (p.emoteTimer && p.emoteTimer > 0) {
        p.emoteTimer = Math.max(0, p.emoteTimer - dt);
        if (p.emoteTimer <= 0) {
          p.emoteId = undefined;
          p.emoteFlagId = undefined;
        }
      }
      if (!p.alive) continue;
      if (p.id === this.localPlayerId) {
        if (this.phase === 'HUB' || this.phase === 'WAITING' || this.phase === 'PLAYING') {
          this.movePlayer(p, localInput, dt);
          if (localInput.actionJustPressed && this.world.isVoidWorld && !p.attackSwingTimer) {
            p.attackSwingTimer = 0.22;
          }
          if (this.phase === 'WAITING') {
            if (this.world.waitBox) {
              this.clampToWaitingDiamond(p);
            } else if (this.world.isVoidWorld) {
              this.clampToIslandWaitBounds(p);
            }
          }
        }
      } else if (p.targetX !== undefined && p.targetY !== undefined) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = Math.min(1, dt * 15);
        p.x += (p.targetX - p.x) * alpha;
        p.y += (p.targetY - p.y) * alpha;
        if (p.targetFacing !== undefined) {
          p.facing = p.targetFacing;
        }
      }
    }

    for (const b of this.balls) {
      if (b.targetX !== undefined && b.targetY !== undefined) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const alpha = Math.min(1, dt * 18);
        b.x += (b.targetX - b.x) * alpha;
        b.y += (b.targetY - b.y) * alpha;
        b.spin += Math.hypot(b.vx, b.vy) * dt * 0.04;
      }
    }
  }

  public buildHudSnapshot(hotbarSlot: number, profile: PlayerProfile): HudSnapshot {
    const human = this.getHuman();
    const meta = MODE_META[this.mode];
    const nearbyNpc = human ? this.getNearbyNpc(human) : null;
    const nearbyShop = human ? this.isNearbyShop(human) : false;
    const nearbyChest = Boolean(
      human && this.chests.some((c) => !c.opened && Math.hypot(human.x - c.x, human.y - c.y) < 60)
    );
    const nearbyControlBooth = human ? this.isNearbyControlBooth(human) : false;
    const nearbyBoothItem = human ? this.getNearbyCommentaryBoothItem(human) : null;
    const nearbyKitRack = human ? this.getNearbyKitRack(human) : null;
    const nearbyRefRack = human ? this.isNearbyRefRack(human) : false;
    const nearbyFanStore = human ? this.isNearbyFanStore(human) : false;
    const nearbyRestaurant = human ? this.isNearbyRestaurant(human) : false;
    const nearbyPyScreen = human ? this.getNearbyPyScreen(human) : null;
    const humanEmoteId = human?.emoteTimer && human.emoteTimer > 0 ? (human.emoteId ?? null) : null;
    const inVipZone = human ? this.isInVipZone(human) : false;

    const bedsAlive: Record<string, boolean> = {};
    for (const b of this.beds) bedsAlive[b.team] = b.alive;

    const aliveTeams: Record<string, boolean> = {};
    for (const p of this.players) {
      if (p.alive) aliveTeams[p.team] = true;
    }

    const scoreboardRows: ScoreboardRow[] = [];
    if (this.mode === 'LOBBY') {
      scoreboardRows.push({ label: 'Name', value: profile.displayName });
      if (profile.rankLabel) {
        scoreboardRows.push({
          label: 'Rank',
          value: `[${profile.rankLabel}]`,
          color: profile.rankColors?.[0] || '#94a3b8',
        });
      }
      scoreboardRows.push({ label: 'Coins', value: String(profile.coins), color: '#facc15' });
      scoreboardRows.push({ label: 'Wins', value: String(profile.wins), color: '#4ade80' });
      scoreboardRows.push({
        label: 'Online',
        value: String(this.lastPopulation.totalOnline),
        color: '#38bdf8',
      });
    } else if (this.mode === 'POTATOLIGA_PYARENA') {
      const pa = this.pyArena;
      scoreboardRows.push({ label: 'Stadium', value: 'PyArena', color: '#22c55e' });
      if (pa) {
        scoreboardRows.push({ label: pa.teamA.name, value: String(pa.teamA.score), color: pa.teamA.color });
        scoreboardRows.push({ label: pa.teamB.name, value: String(pa.teamB.score), color: pa.teamB.color });
      }
      scoreboardRows.push({ label: 'Players', value: String(this.roomPlayerCount ?? this.players.length), color: '#38bdf8' });
    } else if (this.mode === 'OPEN_WORLD') {
      const st = this.stadiums[this.activeStadiumIndex];
      scoreboardRows.push({
        label: st?.formatLabel ? `${st.nameAr || `#${st.index + 1}`} (${st.formatLabel})` : `#${this.activeStadiumIndex + 1}`,
        value: `${this.stadiums.length} ملاعب`,
        color: '#38bdf8',
      });
      if (st) {
        scoreboardRows.push({ label: 'Red', value: `${st.redScore} / 5`, color: '#ef4444' });
        scoreboardRows.push({ label: 'Blue', value: `${st.blueScore} / 5`, color: '#3b82f6' });
      }
      scoreboardRows.push({ label: 'Goals', value: String(human?.goals ?? 0), color: '#facc15' });
    } else if (this.mode.startsWith('ONE_NET')) {
      const keeper = this.players.find((p) => p.isKeeper);
      scoreboardRows.push({
        label: 'Keeper',
        value: keeper ? keeper.name.slice(0, 10) : '-',
        color: '#f59e0b',
      });
      if (this.mode === 'ONE_NET_SOLO') {
        const top = [...this.players]
          .filter((p) => !p.isKeeper)
          .sort((a, b) => b.goals - a.goals)
          .slice(0, 4);
        for (const t of top) {
          scoreboardRows.push({ label: t.name.slice(0, 10), value: `${t.goals}/5`, color: t.color });
        }
      } else {
        scoreboardRows.push({ label: 'Red', value: `${this.scores.red || 0}/5`, color: '#ef4444' });
        scoreboardRows.push({ label: 'Blue', value: `${this.scores.blue || 0}/5`, color: '#3b82f6' });
        if (this.mode === 'ONE_NET_TRIPLE') {
          scoreboardRows.push({ label: 'Green', value: `${this.scores.green || 0}/5`, color: '#22c55e' });
        }
      }
    } else if (this.mode.startsWith('BEDWARS') || this.mode === 'DUEL_BEDWARS_1V1') {
      for (const b of this.beds) {
        const hasTeamPlayers = this.players.some((p) => p.team === b.team);
        const teamAliveCount = this.players.filter((p) => p.team === b.team && p.alive).length;
        let bedStatus: 'alive' | 'broken' | 'eliminated';
        if (this.phase === 'WAITING') {
          bedStatus = b.alive ? 'alive' : 'broken';
        } else if (!hasTeamPlayers || (!b.alive && teamAliveCount === 0)) {
          bedStatus = 'eliminated';
        } else if (b.alive) {
          bedStatus = 'alive';
        } else {
          bedStatus = 'broken';
        }
        const activeColor = bedStatus === 'eliminated' ? '#64748b' : b.color;
        scoreboardRows.push({
          label: b.team.toUpperCase(),
          value: bedStatus === 'alive' ? '✓' : '✗',
          color: activeColor,
          teamColor: activeColor,
          bedStatus,
        });
      }
      scoreboardRows.push({ label: 'Kills', value: String(human?.kills ?? 0), color: '#facc15' });
    } else if (this.mode.startsWith('SKYWARS') || this.mode === 'DUEL_SKYWARS_1V1') {
      const teams = Array.from(new Set(this.players.map((p) => p.team)));
      for (const t of teams) {
        const count = this.players.filter((p) => p.team === t && p.alive).length;
        scoreboardRows.push({
          label: t.toUpperCase(),
          value: count > 0 ? `${count} Alive` : 'OUT',
          color: count > 0 ? TEAM_COLORS[t] : '#64748b',
        });
      }
      scoreboardRows.push({ label: 'Kills', value: String(human?.kills ?? 0), color: '#facc15' });
    } else if (this.mode === 'BALL_TAG' && this.ballTag) {
      scoreboardRows.push({ label: 'Round', value: `#${this.ballTag.round}`, color: '#38bdf8' });
      scoreboardRows.push({
        label: 'Alive',
        value: String(this.ballTag.aliveRunnerIds.length),
        color: '#22c55e',
      });
      if (this.ballTag.finalShowdown) {
        scoreboardRows.push({
          label: 'Shots Left',
          value: `${this.ballTag.attemptsRemaining}/20`,
          color: '#ef4444',
        });
      }
    } else if (this.mode === 'BRAIN_QUIZ' && this.brainQuiz) {
      scoreboardRows.push({
        label: 'Round',
        value: `${this.brainQuiz.roundIndex + 1}/30`,
        color: '#facc15',
      });
      const ranked = [...this.players]
        .sort((a, b) => (this.brainQuiz!.playerScores[b.id] ?? 0) - (this.brainQuiz!.playerScores[a.id] ?? 0))
        .slice(0, 4);
      for (const pl of ranked) {
        scoreboardRows.push({
          label: pl.name.slice(0, 10),
          value: String(this.brainQuiz.playerScores[pl.id] ?? 0),
          color: pl.color,
        });
      }
    } else if (this.mode === 'AHLAM_ALASR') {
      const ranked = [...this.players].sort((a, b) => b.kills - a.kills).slice(0, 4);
      for (const pl of ranked) {
        scoreboardRows.push({
          label: pl.name.slice(0, 10),
          value: `${pl.kills}/${this.ahlamState?.targetKills ?? 15}`,
          color: pl.color,
        });
      }
    } else if (this.mode === 'SHROOM_RUSH') {
      const sc = this.shroomRushState?.scores || {};
      const ranked = [...this.players]
        .sort((a, b) => (sc[b.id] || 0) - (sc[a.id] || 0))
        .slice(0, 4);
      for (const pl of ranked) {
        scoreboardRows.push({
          label: pl.name.slice(0, 10),
          value: String(sc[pl.id] || 0),
          color: pl.color,
        });
      }
    } else if (this.mode === 'HOT_POTATO_SPORE') {
      const aliveCount = this.players.filter((pl) => pl.alive).length;
      scoreboardRows.push({
        label: 'Alive',
        value: `${aliveCount}/${this.players.length}`,
        color: '#f97316',
      });
      scoreboardRows.push({
        label: 'Round',
        value: String(this.hotPotatoState?.round ?? 1),
        color: '#facc15',
      });
    } else if (this.mode === 'LOGO_BATTLE' && this.logoBattleState) {
      const lb = this.logoBattleState;
      scoreboardRows.push({
        label: lb.phase === 'drawing' ? 'Draw' : 'Vote',
        value: `${Math.max(0, Math.ceil(lb.timeLeft))}s`,
        color: '#ec4899',
      });
      const sorted = [...this.players]
        .sort((a, b) => (lb.scores[b.id] ?? 0) - (lb.scores[a.id] ?? 0))
        .slice(0, 5);
      for (const pl of sorted) {
        scoreboardRows.push({
          label: pl.name.slice(0, 10),
          value: String(lb.scores[pl.id] ?? 0),
          color: pl.color,
        });
      }
    } else {
      scoreboardRows.push({ label: 'Red', value: String(this.scores.red || 0), color: '#ef4444' });
      scoreboardRows.push({ label: 'Blue', value: String(this.scores.blue || 0), color: '#3b82f6' });
      scoreboardRows.push({ label: 'Goals', value: String(human?.goals ?? 0), color: '#facc15' });
    }

    const didHumanWin = Boolean(
      human &&
        (this.mode === 'ONE_NET_SOLO' ||
        this.mode === 'BRAIN_QUIZ' ||
        this.mode === 'BALL_TAG' ||
        this.mode === 'AHLAM_ALASR' ||
        this.mode === 'SHROOM_RUSH' ||
        this.mode === 'HOT_POTATO_SPORE' ||
        this.mode === 'LOGO_BATTLE'
          ? human.id === this.winnerId || human.name === this.winnerName
          : this.winnerTeam && human.team === this.winnerTeam)
    );

    return {
      mode: this.mode,
      phase: this.phase,
      timeRemaining: Math.max(0, Math.ceil(this.timeRemaining)),
      waitCountdown: Math.max(0, Math.ceil(this.waitCountdown)),
      playerCount: this.roomPlayerCount ?? this.players.length,
      maxPlayers: meta.maxPlayers,
      minPlayers: meta.minPlayers,
      scores: { ...this.scores },
      bedsAlive,
      aliveTeams,
      humanAlive: human?.alive ?? true,
      humanRespawnTimer: Math.max(0, Math.ceil(human?.respawnTimer ?? 0)),
      humanHp: human?.hp ?? 20,
      humanMaxHp: human?.maxHp ?? 20,
      humanIsKeeper: Boolean(human?.isKeeper),
      humanResources: {
        iron: human?.iron ?? 0,
        gold: human?.gold ?? 0,
        diamond: human?.diamond ?? 0,
        blocks: human?.blocks ?? 0,
        apples: human?.apples ?? 0,
        swordTier: human?.swordTier ?? 0,
        hasKbStick: Boolean(human?.hasKbStick),
        speedBoost: Math.max(0, Math.ceil(human?.speedBoostTimer ?? 0)),
      },
      hotbarSlot,
      nearbyNpc,
      nearbyShop,
      nearbyChest,
      nearbyControlBooth,
      nearbyBoothItem,
      nearbyKitRack,
      nearbyRefRack,
      nearbyFanStore,
      nearbyRestaurant,
      nearbyPyScreen,
      nearbyCityNpcId: human ? this.getNearbyCityNpc(human) : null,
      humanTeam: human?.team,
      humanEmoteId,
      inVipZone,
      activeStadiumIndex: this.activeStadiumIndex,
      bannerText: this.bannerText,
      bannerColor: this.bannerColor,
      winnerTeam: this.winnerTeam,
      winnerName: this.winnerName,
      winnerId: this.winnerId,
      didHumanWin,
      keeperPickCandidates:
        this.phase === 'PICK_KEEPER'
          ? this.players.map((p) => ({
              id: p.id,
              name: p.name,
              number: p.number,
              color: p.color,
            }))
          : [],
      ...(this.pyArena ? { pyArena: this.pyArena } : {}),
      ...(this.ballTag ? { ballTag: this.ballTag } : {}),
      ...(this.brainQuiz ? { brainQuiz: this.brainQuiz } : {}),
      ...(this.rocketState ? { rocketState: this.rocketState } : {}),
      ...(this.ahlamState ? { ahlamState: this.ahlamState } : {}),
      ...(this.shroomRushState ? { shroomRushState: this.shroomRushState } : {}),
      ...(this.hotPotatoState ? { hotPotatoState: this.hotPotatoState } : {}),
      ...(this.logoBattleState ? { logoBattleState: this.logoBattleState } : {}),
      ...(this.mode === 'ROCKET_GHALABA' ? { humanBoost: Math.round(human?.boost ?? 100) } : {}),
      ...(this.mode === 'AHLAM_ALASR'
        ? { humanWeapon: human?.ahlamWeapon ?? 'pistol', humanKills: human?.kills ?? 0 }
        : {}),
      ...(this.mode === 'SHROOM_RUSH'
        ? { humanMushrooms: this.shroomRushState?.scores[human?.id ?? ''] ?? 0 }
        : {}),
      scoreboardRows,
      onlineCount: this.lastPopulation.totalOnline,
      population: this.lastPopulation,
    };
  }

  /** Fast string digest so React UI only re-renders when displayed HUD values change */
  public buildHudDigest(hotbarSlot: number, profile: PlayerProfile): string {
    const human = this.getHuman();
    const nearbyNpcId = human ? this.getNearbyNpc(human)?.id ?? '' : '';
    const nearbyShop = human ? (this.isNearbyShop(human) ? 1 : 0) : 0;
    const nearbyCtrl = human ? (this.isNearbyControlBooth(human) ? 1 : 0) : 0;
    const nearbyBooth = human ? this.getNearbyCommentaryBoothItem(human) ?? '' : '';
    const nearbyKit = human ? this.getNearbyKitRack(human) ?? '' : '';
    const nearbyRef = human ? (this.isNearbyRefRack(human) ? 1 : 0) : 0;
    const nearbyStore = human ? (this.isNearbyFanStore(human) ? 1 : 0) : 0;
    const nearbyRest = human ? (this.isNearbyRestaurant(human) ? 1 : 0) : 0;
    const nearbyScreen = human ? this.getNearbyPyScreen(human) ?? '' : '';
    const humanEmoteSig = human?.emoteTimer && human.emoteTimer > 0 ? human.emoteId ?? '' : '';
    const humanGearSig = human ? `${human.pyKitSide ?? ''}:${human.pyScarfSide ?? ''}:${human.pyFanHatSide ?? ''}` : '';
    const inVip = human ? (this.isInVipZone(human) ? 1 : 0) : 0;
    const pCount = this.roomPlayerCount ?? this.players.length;
    const tRem = Math.max(0, Math.ceil(this.timeRemaining));
    const wCd = Math.max(0, Math.ceil(this.waitCountdown));
    const st = this.mode === 'OPEN_WORLD' ? this.stadiums[this.activeStadiumIndex] : undefined;
    const bedMask = this.beds.map((b) => (b.alive ? '1' : '0')).join('');
    const teamAliveMask = ['red', 'blue', 'green', 'yellow']
      .map((t) => {
        let cnt = 0;
        let has = 0;
        for (let i = 0; i < this.players.length; i++) {
          const pl = this.players[i];
          if (pl.team === t) {
            has = 1;
            if (pl.alive) cnt++;
          }
        }
        return `${has}:${cnt}`;
      })
      .join(',');
    const scoresStr =
      this.mode === 'ONE_NET_SOLO'
        ? this.players
            .filter((pl) => !pl.isKeeper)
            .map((pl) => `${pl.id.slice(0, 6)}:${pl.goals}`)
            .join(',')
        : `${this.scores.red || 0}:${this.scores.blue || 0}:${this.scores.green || 0}`;
    const popSig = Object.entries(this.lastPopulation.modeCounts)
      .filter(([, v]) => v > 0)
      .map(([k, v]) => `${k}:${v}`)
      .join(',') +
      ';' +
      Object.entries(this.lastPopulation.queueCounts)
        .filter(([, v]) => v > 0)
        .map(([k, v]) => `${k}:${v}`)
        .join(',');
    const pySig = this.pyArena
      ? `${this.pyArena.version}:${Math.ceil(this.pyArena.clockRemaining)}:${this.pyArena.clockRunning ? 1 : 0}`
      : '';
    const btSig = this.ballTag
      ? `${this.ballTag.round}:${this.ballTag.shooterIds.join(',')}:${this.ballTag.aliveRunnerIds.length}:${this.ballTag.finalShowdown ? 1 : 0}:${this.ballTag.attemptsRemaining}:${this.ballTag.roundWinnerId ?? ''}`
      : '';
    const bqSig = this.brainQuiz
      ? `${this.brainQuiz.roundIndex}:${this.brainQuiz.status}:${Math.ceil(this.brainQuiz.timeLeft)}:${Object.keys(this.brainQuiz.submittedAnswers).length}:${Object.values(this.brainQuiz.playerScores).join(',')}`
      : '';
    const rkSig = this.rocketState
      ? `${this.rocketState.isOvertime ? 1 : 0}:${Math.floor(this.rocketState.overtimeElapsed)}:${Math.round((human?.boost ?? 100) / 4)}:${this.rocketState.explosion ? 1 : 0}`
      : '';
    const ahSig = this.ahlamState
      ? `${human?.ahlamWeapon ?? ''}:${human?.kills ?? 0}:${this.ahlamState.killFeed.map((k) => k.id).join(',')}`
      : '';
    const lbSig = this.logoBattleState
      ? `${this.logoBattleState.phase}:${this.logoBattleState.promptId}:${Math.ceil(this.logoBattleState.timeLeft)}:${this.logoBattleState.voteIndex}:${this.logoBattleState.readyIds.length}:${Object.values(this.logoBattleState.votes).reduce((n, v) => n + Object.keys(v).length, 0)}:${Object.values(this.logoBattleState.scores).join(',')}`
      : '';
    return [
      this.mode,
      this.phase,
      tRem,
      wCd,
      pCount,
      this.lastPopulation.totalOnline,
      popSig,
      profile.displayName,
      profile.rank || 'player',
      profile.rankLabel || '',
      (profile.rankColors || []).join(','),
      profile.coins,
      profile.wins,
      hotbarSlot,
      nearbyNpcId,
      nearbyShop,
      nearbyCtrl,
      nearbyBooth,
      nearbyKit,
      nearbyRef,
      nearbyStore,
      nearbyRest,
      nearbyScreen,
      human ? this.getNearbyCityNpc(human) ?? '' : '',
      human?.team ?? '',
      humanEmoteSig,
      humanGearSig,
      inVip,
      human?.pyRefKit ?? '',
      this.activeStadiumIndex,
      st ? `${st.redScore}:${st.blueScore}` : '',
      scoresStr,
      bedMask,
      teamAliveMask,
      human?.alive ? 1 : 0,
      Math.max(0, Math.ceil(human?.respawnTimer ?? 0)),
      Math.round(human?.hp ?? 20),
      human?.isKeeper ? 1 : 0,
      human?.goals ?? 0,
      human?.kills ?? 0,
      human?.iron ?? 0,
      human?.gold ?? 0,
      human?.diamond ?? 0,
      human?.blocks ?? 0,
      human?.apples ?? 0,
      human?.swordTier ?? 0,
      human?.hasKbStick ? 1 : 0,
      this.bannerText ?? '',
      this.winnerTeam ?? '',
      this.winnerId ?? '',
      pySig,
      btSig,
      bqSig,
      rkSig,
      ahSig,
      lbSig,
    ].join('|');
  }

  // ==================== MINI-GAMES ENGINE LOGIC ====================

  private onParticipantJoined(p: EntityPlayer): void {
    if (this.phase === 'WAITING') return;
    if (this.mode === 'BALL_TAG' && this.ballTag) {
      this.ballTag.aliveRunnerIds.push(p.id);
      p.team = 'blue';
      const sp = getTeamSpawn('BALL_TAG', p.team, this.world);
      p.x = sp.x;
      p.y = sp.y;
    } else if (this.mode === 'BRAIN_QUIZ' && this.brainQuiz) {
      if (this.brainQuiz.playerScores[p.id] === undefined) {
        this.brainQuiz.playerScores[p.id] = 0;
        this.brainQuiz.playerStreaks[p.id] = 0;
      }
    } else if (this.mode === 'LOGO_BATTLE' && this.logoBattleState) {
      if (this.logoBattleState.submissions[p.id] === undefined) {
        this.logoBattleState.submissions[p.id] = EMPTY_LOGO_GRID;
      }
      if (this.logoBattleState.scores[p.id] === undefined) {
        this.logoBattleState.scores[p.id] = 0;
      }
      this.logoBattleState.artistNames[p.id] = p.name;
    }
  }

  // ---------- 1. BALL TAG / سمكة ----------
  private initBallTagMode(): void {
    this.ballTag = null;
    for (const pl of this.players) {
      pl.alive = true;
      pl.goals = 0;
      pl.kills = 0;
    }
    this.startBallTagRound();
  }

  private startBallTagRound(forcedShooterId?: string): void {
    const cx = this.world.width / 2;
    const cy = this.world.height / 2;
    const arenaRadius = 215;

    // Shuffle participants for random shooter picking
    const pool = [...this.players].sort(() => Math.random() - 0.5);
    const shooters: EntityPlayer[] = [];
    if (forcedShooterId) {
      const forced = this.playerById.get(forcedShooterId);
      if (forced) shooters.push(forced);
    }
    for (const pl of pool) {
      if (shooters.length >= 2) break;
      if (!shooters.some((s) => s.id === pl.id)) shooters.push(pl);
    }
    const shooterIds = shooters.map((s) => s.id);
    const runnerIds: string[] = [];

    for (let i = 0; i < this.players.length; i++) {
      const pl = this.players[i];
      pl.alive = true;
      pl.vx = 0;
      pl.vy = 0;
      if (shooterIds.includes(pl.id)) {
        const sIdx = shooterIds.indexOf(pl.id);
        pl.team = 'red';
        pl.x = sIdx === 0 ? cx - (arenaRadius + 95) : cx + (arenaRadius + 95);
        pl.y = cy;
        pl.facing = sIdx === 0 ? 0 : Math.PI;
      } else {
        pl.team = 'blue';
        runnerIds.push(pl.id);
        const ang = (runnerIds.length / Math.max(1, this.players.length - 2)) * Math.PI * 2;
        pl.x = cx + Math.cos(ang) * 95;
        pl.y = cy + Math.sin(ang) * 95;
      }
    }

    if (this.balls[0]) {
      this.balls[0].x = cx - (arenaRadius + 65);
      this.balls[0].y = cy;
      this.balls[0].vx = 0;
      this.balls[0].vy = 0;
      this.balls[0].isTagShot = false;
      this.balls[0].lastTouchId = null;
    }
    if (this.balls[1]) {
      this.balls[1].x = cx + (arenaRadius + 65);
      this.balls[1].y = cy;
      this.balls[1].vx = 0;
      this.balls[1].vy = 0;
      this.balls[1].isTagShot = false;
      this.balls[1].lastTouchId = null;
    }

    const prevRound = this.ballTag?.round ?? 0;
    this.ballTag = {
      round: prevRound + 1,
      shooterIds,
      aliveRunnerIds: runnerIds,
      eliminatedIds: [],
      arenaCenter: { x: cx, y: cy },
      arenaRadius,
      finalShowdown: runnerIds.length === 1,
      attemptsRemaining: 20,
      maxAttempts: 20,
      roundWinnerId: null,
      roundEndReason: null,
      resetTimer: 0,
    };
    this.ballTagGraceTimer = 0;
    this.ballTagIdleTimer = 0;
    const sNames = shooters.map((s) => s.name).join(' و ');
    this.bannerText = `جولة ${this.ballTag.round}: المسددان ${sNames}!`;
    this.bannerColor = '#06b6d4';
    this.bannerTimer = 2.4;
    this.pendingSounds.push('whistle');
  }

  private onBallTagShooterAttempt(shooterId: string): void {
    if (!this.ballTag || this.ballTag.roundWinnerId) return;
    if (!this.ballTag.shooterIds.includes(shooterId)) return;
    if (this.ballTag.finalShowdown && this.ballTag.attemptsRemaining > 0) {
      this.ballTag.attemptsRemaining -= 1;
      if (this.ballTag.attemptsRemaining === 0) {
        this.ballTagGraceTimer = 1.6;
      }
    }
  }

  private eliminateBallTagRunner(runner: EntityPlayer, ball: BallEntity): void {
    if (!this.ballTag || !runner.alive) return;
    runner.alive = false;
    ball.isTagShot = false;
    ball.ballTrailColor = undefined;
    ball.vx *= -0.45;
    ball.vy *= -0.45;

    this.ballTag.aliveRunnerIds = this.ballTag.aliveRunnerIds.filter((id) => id !== runner.id);
    this.ballTag.eliminatedIds.push(runner.id);
    this.spawnParticles(runner.x, runner.y, '#ef4444', 22, 160);
    this.shakeIntensity = Math.max(this.shakeIntensity, 6);
    this.pendingSounds.push('tagOut');

    const shooter = ball.lastTouchId ? this.playerById.get(ball.lastTouchId) : undefined;
    if (shooter) shooter.kills += 1;

    if (this.ballTag.aliveRunnerIds.length === 0) {
      this.ballTag.roundEndReason = 'shooters_win';
      this.ballTag.roundWinnerId = shooter?.id ?? this.ballTag.shooterIds[0] ?? null;
      this.ballTag.resetTimer = 3.2;
      this.bannerText = 'المسددون أصابوا الجميع! جولة جديدة قريباً!';
      this.bannerColor = '#ef4444';
      this.bannerTimer = 3.0;
      this.pendingSounds.push('whistle');
    } else if (this.ballTag.aliveRunnerIds.length === 1 && !this.ballTag.finalShowdown) {
      this.ballTag.finalShowdown = true;
      this.ballTag.attemptsRemaining = 20;
      const lastOne = this.playerById.get(this.ballTag.aliveRunnerIds[0]);
      this.bannerText = `آخر صامد: ${lastOne?.name ?? ''}! باقي 20 محاولة!`;
      this.bannerColor = '#facc15';
      this.bannerTimer = 3.0;
      this.pendingSounds.push('horn');
    } else {
      this.bannerText = `خرج ${runner.name}! المتبقي: ${this.ballTag.aliveRunnerIds.length}`;
      this.bannerColor = '#f97316';
      this.bannerTimer = 1.6;
    }
  }

  private stepBallTagLogic(dt: number): void {
    if (!this.ballTag) return;
    const bt = this.ballTag;

    if (bt.resetTimer > 0) {
      bt.resetTimer -= dt;
      if (bt.resetTimer <= 0) {
        const nextForcedShooter =
          bt.roundEndReason === 'survivor_win' && bt.roundWinnerId ? bt.roundWinnerId : undefined;
        this.startBallTagRound(nextForcedShooter);
      }
      return;
    }

    // Check 20-attempt final showdown survival victory
    if (bt.finalShowdown && bt.attemptsRemaining === 0 && bt.aliveRunnerIds.length === 1) {
      this.ballTagGraceTimer -= dt;
      const anyFast = this.balls.some((b) => Math.hypot(b.vx, b.vy) > 95 && b.isTagShot);
      if (this.ballTagGraceTimer <= 0 || !anyFast) {
        const survivorId = bt.aliveRunnerIds[0];
        const survivor = this.playerById.get(survivorId);
        bt.roundEndReason = 'survivor_win';
        bt.roundWinnerId = survivorId;
        bt.resetTimer = 3.6;
        if (survivor && !survivor.id.startsWith('bot_')) {
          this.pendingRewards.push({
            playerId: survivor.id,
            coins: 55,
            win: true,
            goals: 0,
            kills: survivor.kills,
          });
        }
        this.triggerGoalCelebration(
          '#22c55e',
          bt.arenaCenter.x,
          bt.arenaCenter.y,
          44,
          44,
          this.world.width - 88,
          this.world.height - 88
        );
        this.pendingSounds.push('goal');
        this.bannerText = `${survivor?.name ?? 'البطل'} نجا من 20 محاولة وأخذ مكان المسدد!`;
        this.bannerColor = '#22c55e';
        this.bannerTimer = 3.5;
        return;
      }
    }

    // Nudge idle balls stranded inside the center circle gently out toward the outer perimeter
    let insideIdle = false;
    for (const b of this.balls) {
      const dist = Math.hypot(b.x - bt.arenaCenter.x, b.y - bt.arenaCenter.y);
      if (dist < bt.arenaRadius - 25 && Math.hypot(b.vx, b.vy) < 42) {
        insideIdle = true;
        break;
      }
    }
    if (insideIdle) {
      this.ballTagIdleTimer += dt;
      if (this.ballTagIdleTimer >= 1.5) {
        this.ballTagIdleTimer = 0;
        for (const b of this.balls) {
          const dx = b.x - bt.arenaCenter.x;
          const dy = b.y - bt.arenaCenter.y;
          const dist = Math.hypot(dx, dy);
          if (dist < bt.arenaRadius - 10 && Math.hypot(b.vx, b.vy) < 45) {
            const ang = dist > 1 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2;
            b.vx = Math.cos(ang) * 260;
            b.vy = Math.sin(ang) * 260;
            b.isTagShot = false;
          }
        }
      }
    } else {
      this.ballTagIdleTimer = 0;
    }
  }

  // ---------- 3. BRAIN QUIZ / مخ ----------
  private initBrainQuizMode(): void {
    this.quizDeck = buildBrainQuizDeck();
    const playerScores: Record<string, number> = {};
    const playerStreaks: Record<string, number> = {};
    for (const p of this.players) {
      p.alive = true;
      p.goals = 0;
      p.kills = 0;
      p.vx = 0;
      p.vy = 0;
      const sp = getTeamSpawn('BRAIN_QUIZ', 'ffa', this.world);
      p.x = sp.x;
      p.y = sp.y;
      playerScores[p.id] = 0;
      playerStreaks[p.id] = 0;
    }
    this.loadBrainQuizRound(0, playerScores, playerStreaks);
  }

  private loadBrainQuizRound(
    roundIndex: number,
    playerScores: Record<string, number>,
    playerStreaks: Record<string, number>
  ): void {
    const q = this.quizDeck[roundIndex] || this.quizDeck[0];
    this.brainQuiz = {
      roundIndex,
      totalRounds: 30,
      difficulty: q.difficulty,
      isFun: Boolean(q.isFun),
      status: 'question',
      timeLeft: 12,
      promptAr: q.promptAr,
      promptEn: q.promptEn,
      categoryAr: q.categoryAr,
      categoryEn: q.categoryEn,
      choicesAr: q.choicesAr,
      choicesEn: q.choicesEn,
      correctIndex: q.correctIndex,
      factAr: q.factAr,
      factEn: q.factEn,
      playerScores,
      playerStreaks,
      submittedAnswers: {},
    };
  }

  public submitQuizAnswer(playerId: string, choiceIndex: number): boolean {
    if (this.mode !== 'BRAIN_QUIZ' || this.phase !== 'PLAYING' || !this.brainQuiz || this.brainQuiz.status !== 'question') {
      return false;
    }
    if (this.brainQuiz.submittedAnswers[playerId] !== undefined) return false;
    if (choiceIndex < 0 || choiceIndex > 3) return false;

    this.brainQuiz.submittedAnswers[playerId] = choiceIndex;
    const isRight = choiceIndex === this.brainQuiz.correctIndex;
    if (isRight) {
      const bonus = Math.round(this.brainQuiz.timeLeft * 8);
      this.brainQuiz.playerScores[playerId] =
        (this.brainQuiz.playerScores[playerId] ?? 0) + 100 + bonus;
      this.brainQuiz.playerStreaks[playerId] =
        (this.brainQuiz.playerStreaks[playerId] ?? 0) + 1;
      this.pendingSounds.push('quizCorrect');
    } else {
      this.brainQuiz.playerStreaks[playerId] = 0;
      this.pendingSounds.push('quizWrong');
    }

    const allAnswered =
      this.players.length > 0 &&
      this.players.every((p) => this.brainQuiz!.submittedAnswers[p.id] !== undefined);
    if (allAnswered) {
      this.enterBrainQuizReveal();
    }
    return true;
  }

  private enterBrainQuizReveal(): void {
    if (!this.brainQuiz || this.brainQuiz.status !== 'question') return;
    this.brainQuiz.status = 'reveal';
    this.brainQuiz.timeLeft = 2.8;
  }

  private stepBrainQuizLogic(dt: number): void {
    if (!this.brainQuiz) return;
    const bq = this.brainQuiz;

    if (bq.status === 'question') {
      bq.timeLeft = Math.max(0, bq.timeLeft - dt);
      if (bq.timeLeft <= 0) {
        this.enterBrainQuizReveal();
      }
    } else if (bq.status === 'reveal') {
      bq.timeLeft = Math.max(0, bq.timeLeft - dt);
      if (bq.timeLeft <= 0) {
        if (bq.roundIndex + 1 >= 30) {
          bq.status = 'finished';
          this.phase = 'ENDED';
          const ranked = [...this.players].sort(
            (a, b) => (bq.playerScores[b.id] ?? 0) - (bq.playerScores[a.id] ?? 0)
          );
          const champ = ranked[0];
          this.winnerId = champ?.id ?? null;
          this.winnerName = champ?.name ?? null;
          this.winnerTeam = champ?.team ?? 'ffa';
          this.pendingSounds.push('whistle');
          if (!this.rewardsGranted) {
            this.rewardsGranted = true;
            for (const pl of this.players) {
              const won = pl.id === this.winnerId;
              this.pendingRewards.push({
                playerId: pl.id,
                coins: won ? 75 : 30,
                win: won,
                goals: 0,
                kills: 0,
              });
            }
          }
        } else {
          this.loadBrainQuizRound(bq.roundIndex + 1, bq.playerScores, bq.playerStreaks);
        }
      }
    }
  }

  // ---------- 4. ROCKET GHALABA (روكت ليج الغلابه) ----------
  private createInitialRocketState(): RocketGhalabaState {
    return {
      isOvertime: false,
      overtimeElapsed: 0,
      boostPads: ROCKET_BOOST_PADS.map((bp) => ({
        id: bp.id,
        x: bp.x,
        y: bp.y,
        active: true,
        respawnTimer: 0,
      })),
      explosion: null,
    };
  }

  private stepRocketGhalabaLogic(dt: number): void {
    if (!this.rocketState) {
      this.rocketState = this.createInitialRocketState();
    }
    const rs = this.rocketState;
    if (rs.explosion) {
      rs.explosion.timer = Math.max(0, rs.explosion.timer - dt);
      if (rs.explosion.timer <= 0) rs.explosion = null;
    }
    for (const pad of rs.boostPads) {
      if (!pad.active) {
        pad.respawnTimer -= dt;
        if (pad.respawnTimer <= 0) {
          pad.active = true;
          pad.respawnTimer = 0;
        }
        continue;
      }
      for (const p of this.players) {
        if (!p.alive) continue;
        if ((p.boost ?? 100) < 98 && Math.hypot(p.x - pad.x, p.y - pad.y) < 34) {
          p.boost = Math.min(100, (p.boost ?? 0) + 65);
          pad.active = false;
          pad.respawnTimer = 8.0;
          this.spawnParticles(pad.x, pad.y, '#facc15', 10, 130);
          this.pendingSounds.push('boostPad');
          break;
        }
      }
    }
  }

  // ---------- 5. AHLAM AL-ASR (احلام العصر) ----------
  private fireAhlamWeapon(p: EntityPlayer, aimAngle?: number): void {
    if (!this.ahlamState) {
      this.ahlamState = { targetKills: 15, projectiles: [], killFeed: [] };
    }
    const weaponId: AhlamWeaponId = p.ahlamWeapon ?? pickRandomAhlamWeapon().id;
    p.ahlamWeapon = weaponId;
    const def = AHLAM_WEAPON_BY_ID[weaponId];
    p.attackCooldown = def.cooldown;
    p.attackSwingTimer = 0.18;

    let baseAngle =
      typeof aimAngle === 'number' && Number.isFinite(aimAngle) ? aimAngle : p.facing;
    // Slight auto-assist if no explicit mouse aim (e.g., mobile touch)
    if (aimAngle === undefined) {
      let bestDist = 420;
      let bestAng: number | null = null;
      for (const other of this.players) {
        if (other.id === p.id || !other.alive) continue;
        const d = Math.hypot(other.x - p.x, other.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          bestAng = Math.atan2(other.y - p.y, other.x - p.x);
        }
      }
      if (bestAng !== null) baseAngle = bestAng;
    }
    p.facing = baseAngle;

    for (let i = 0; i < def.pellets; i++) {
      const spreadOffset =
        def.pellets === 1
          ? (Math.random() - 0.5) * def.spread
          : ((i / Math.max(1, def.pellets - 1)) - 0.5) * def.spread +
            (Math.random() - 0.5) * 0.04;
      const ang = baseAngle + spreadOffset;
      this.projCounter += 1;
      const proj: AhlamProjectile = {
        id: `ah_${this.projCounter}`,
        ownerId: p.id,
        weaponId: def.id,
        x: p.x + Math.cos(ang) * 20,
        y: p.y + Math.sin(ang) * 20,
        vx: Math.cos(ang) * def.speed,
        vy: Math.sin(ang) * def.speed,
        radius: def.radius,
        damage: def.damage,
        knockback: def.knockback,
        life: def.range,
        maxLife: def.range,
        angle: ang,
        spinSpeed: def.spinSpeed ?? 0,
        color: def.color,
        accent: def.accent,
      };
      this.ahlamState.projectiles.push(proj);
      if (this.ahlamState.projectiles.length > 140) {
        this.ahlamState.projectiles.shift();
      }
    }
    this.pendingSounds.push(def.sound);
  }

  private damageAhlamPlayer(
    victim: EntityPlayer,
    killer: EntityPlayer | undefined,
    weaponId: AhlamWeaponId,
    damage: number,
    hitVx: number,
    hitVy: number,
    knockback: number
  ): void {
    if (!victim.alive || victim.invulnTimer > 0) return;
    const def = AHLAM_WEAPON_BY_ID[weaponId];
    victim.hp -= damage;
    victim.hitFlashTimer = 0.16;
    if (killer) victim.lastHitById = killer.id;

    const spd = Math.max(1, Math.hypot(hitVx, hitVy));
    const nx = hitVx / spd;
    const ny = hitVy / spd;
    if (def.effect === 'yank') {
      victim.vx -= nx * knockback * 1.15;
      victim.vy -= ny * knockback * 1.15;
    } else {
      victim.vx += nx * knockback;
      victim.vy += ny * knockback;
    }
    if (def.effect === 'slow') {
      victim.slowTimer = 2.1;
      this.spawnParticles(victim.x, victim.y, '#bae6fd', 8, 95);
    } else if (def.effect === 'slip') {
      victim.slipTimer = 1.8;
      // Sideways cartoon banana slip spin
      victim.vx += -ny * 260;
      victim.vy += nx * 260;
      this.spawnParticles(victim.x, victim.y, '#facc15', 7, 90);
    } else {
      this.spawnParticles(victim.x, victim.y, def.accent, 6, 100);
    }

    if (victim.hp <= 0) {
      victim.hp = 0;
      victim.alive = false;
      victim.respawnTimer = 2.2;
      this.spawnParticles(victim.x, victim.y, def.color, 18, 175);
      this.spawnParticles(victim.x, victim.y, def.accent, 10, 140);
      this.shakeIntensity = Math.max(this.shakeIntensity, 5);

      const attacker =
        killer || (victim.lastHitById ? this.playerById.get(victim.lastHitById) : undefined);
      if (attacker && attacker.id !== victim.id) {
        attacker.kills += 1;
        // Swap weapon immediately on every kill — fever-dream Gun Game!
        const nextWep = pickRandomAhlamWeapon(attacker.ahlamWeapon);
        attacker.ahlamWeapon = nextWep.id;
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + 20);
        if (this.ahlamState) {
          this.ahlamState.killFeed.unshift({
            id: `kf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            killerName: attacker.name,
            victimName: victim.name,
            weaponId,
            timer: 4.5,
          });
          if (this.ahlamState.killFeed.length > 4) {
            this.ahlamState.killFeed.length = 4;
          }
        }
        this.bannerText = `${attacker.name} ← ${nextWep.nameAr}!`;
        this.bannerColor = nextWep.isWeird ? '#f43f5e' : '#38bdf8';
        this.bannerTimer = 1.65;

        if (attacker.kills >= (this.ahlamState?.targetKills ?? 15)) {
          this.phase = 'ENDED';
          this.winnerId = attacker.id;
          this.winnerName = attacker.name;
          this.winnerTeam = 'ffa';
          this.pendingSounds.push('whistle');
          if (!this.rewardsGranted) {
            this.rewardsGranted = true;
            for (const pl of this.players) {
              const won = pl.id === attacker.id;
              this.pendingRewards.push({
                playerId: pl.id,
                coins: won ? 85 : 25,
                win: won,
                goals: 0,
                kills: pl.kills,
              });
            }
          }
        }
      }
    }
  }

  private stepAhlamAlAsrLogic(dt: number): void {
    if (!this.ahlamState) {
      this.ahlamState = { targetKills: 15, projectiles: [], killFeed: [] };
    }
    const st = this.ahlamState;
    for (let i = st.killFeed.length - 1; i >= 0; i--) {
      st.killFeed[i].timer -= dt;
      if (st.killFeed[i].timer <= 0) st.killFeed.splice(i, 1);
    }

    const solids = this.world.solidRects || [];
    for (let i = st.projectiles.length - 1; i >= 0; i--) {
      const pr = st.projectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.angle += pr.spinSpeed * dt;

      let expired =
        pr.life <= 0 ||
        pr.x < 16 ||
        pr.y < 16 ||
        pr.x > this.world.width - 16 ||
        pr.y > this.world.height - 16;

      if (!expired) {
        for (let rIdx = 0; rIdx < solids.length; rIdx++) {
          const r = solids[rIdx];
          if (
            pr.x + pr.radius > r.x &&
            pr.x - pr.radius < r.x + r.w &&
            pr.y + pr.radius > r.y &&
            pr.y - pr.radius < r.y + r.h
          ) {
            expired = true;
            this.spawnParticles(pr.x, pr.y, pr.color, 5, 85);
            break;
          }
        }
      }

      if (!expired) {
        for (const target of this.players) {
          if (!target.alive || target.id === pr.ownerId || target.invulnTimer > 0) continue;
          if (Math.hypot(target.x - pr.x, target.y - pr.y) < target.radius + pr.radius + 3) {
            const owner = this.playerById.get(pr.ownerId);
            this.damageAhlamPlayer(target, owner, pr.weaponId, pr.damage, pr.vx, pr.vy, pr.knockback);
            expired = true;
            break;
          }
        }
      }

      if (expired) {
        const def = AHLAM_WEAPON_BY_ID[pr.weaponId];
        if ((def.effect === 'splash' || def.effect === 'thorn') && def.splashRadius) {
          const owner = this.playerById.get(pr.ownerId);
          this.spawnParticles(pr.x, pr.y, def.accent, 14, 150);
          for (const target of this.players) {
            if (!target.alive || target.id === pr.ownerId || target.invulnTimer > 0) continue;
            const d = Math.hypot(target.x - pr.x, target.y - pr.y);
            if (d < def.splashRadius) {
              this.damageAhlamPlayer(
                target,
                owner,
                pr.weaponId,
                Math.round(pr.damage * 0.6),
                target.x - pr.x,
                target.y - pr.y,
                pr.knockback * 0.7
              );
            }
          }
        }
        st.projectiles.splice(i, 1);
      }
    }
  }

  // =========================================================================
  // SHROOM RUSH («سباق الفطر») — Magic Mushroom Collectible & Steal Arena
  // =========================================================================
  private createInitialShroomRushState(): ShroomRushState {
    return {
      targetScore: 50,
      items: [],
      scores: {},
    };
  }

  private createInitialHotPotatoState(): HotPotatoState {
    return {
      round: 1,
      carrierId: null,
      fuseLeft: 12,
      fuseMax: 12,
      passCooldown: 0,
      resetTimer: 0,
      explosion: null,
      lastVictimName: null,
    };
  }

  private finishFfaWinner(winnerId: string | null, winnerName: string | null): void {
    this.phase = 'ENDED';
    this.winnerId = winnerId;
    this.winnerName = winnerName;
    this.winnerTeam = 'ffa';
    this.pendingSounds.push('whistle');
    if (!this.rewardsGranted) {
      this.rewardsGranted = true;
      for (const p of this.players) {
        const won = p.id === this.winnerId;
        this.pendingRewards.push({
          playerId: p.id,
          coins: won ? 75 : 25,
          win: won,
          goals: 0,
          kills: p.kills,
        });
      }
    }
  }

  private spawnRandomMushroomItem(): MushroomItem {
    const roll = Math.random();
    const kind: MushroomItemKind =
      roll < 0.11 ? 'gold' : roll < 0.24 ? 'poison' : roll < 0.48 ? 'blue' : 'red';
    const margin = 90;
    const solids = this.world.solidRects || [];
    let x = this.world.width / 2;
    let y = this.world.height / 2;
    for (let attempt = 0; attempt < 12; attempt++) {
      const tx = margin + Math.random() * (this.world.width - margin * 2);
      const ty = margin + Math.random() * (this.world.height - margin * 2);
      const hitsSolid = solids.some(
        (r) => tx > r.x - 22 && tx < r.x + r.w + 22 && ty > r.y - 22 && ty < r.y + r.h + 22
      );
      if (!hitsSolid) {
        x = tx;
        y = ty;
        break;
      }
    }
    this.shroomCounter += 1;
    return {
      id: `sh_${this.shroomCounter}`,
      x,
      y,
      kind,
      bobPhase: Math.random() * Math.PI * 2,
    };
  }

  private seedShroomRushItems(): void {
    if (!this.shroomRushState) return;
    this.shroomRushState.items = [];
    for (let i = 0; i < 18; i++) {
      this.shroomRushState.items.push(this.spawnRandomMushroomItem());
    }
  }

  private performShroomBumpDash(p: EntityPlayer): void {
    const st = this.shroomRushState;
    if (!st) return;
    p.kickCooldown = 0.85;
    p.vx += Math.cos(p.facing) * 340;
    p.vy += Math.sin(p.facing) * 340;
    this.spawnParticles(p.x, p.y, '#fde047', 6, 120);
    this.pendingSounds.push('boostPad');

    for (const other of this.players) {
      if (other.id === p.id || !other.alive || other.invulnTimer > 0) continue;
      const dx = other.x - p.x;
      const dy = other.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 62) {
        const nx = d > 0.01 ? dx / d : Math.cos(p.facing);
        const ny = d > 0.01 ? dy / d : Math.sin(p.facing);
        other.vx += nx * 380;
        other.vy += ny * 380;
        other.hitFlashTimer = 0.18;
        other.invulnTimer = 0.65;
        this.pendingSounds.push('bonk');
        this.spawnParticles(other.x, other.y, '#fb7185', 10, 160);
        const otherScore = st.scores[other.id] || 0;
        if (otherScore > 0) {
          const stolen = Math.min(2, otherScore);
          st.scores[other.id] = otherScore - stolen;
          st.scores[p.id] = (st.scores[p.id] || 0) + stolen;
          p.kills += 1;
          this.bannerText = `${p.name} +${stolen}!`;
          this.bannerColor = '#facc15';
          this.bannerTimer = 0.9;
        }
      }
    }
  }

  private stepShroomRushLogic(dt: number): void {
    const st = this.shroomRushState;
    if (!st || this.phase !== 'PLAYING') return;

    while (st.items.length < 18) {
      st.items.push(this.spawnRandomMushroomItem());
    }

    // Collect items
    for (let i = st.items.length - 1; i >= 0; i--) {
      const it = st.items[i];
      it.bobPhase += dt * 3.8;
      let taken = false;
      for (const p of this.players) {
        if (!p.alive) continue;
        if (Math.hypot(p.x - it.x, p.y - it.y) < p.radius + 17) {
          if (it.kind === 'red') {
            st.scores[p.id] = (st.scores[p.id] || 0) + 1;
            this.spawnParticles(it.x, it.y, '#ef4444', 6, 95);
            this.pendingSounds.push('pickup');
          } else if (it.kind === 'blue') {
            st.scores[p.id] = (st.scores[p.id] || 0) + 2;
            p.speedBoostTimer = Math.max(p.speedBoostTimer, 2.2);
            this.spawnParticles(it.x, it.y, '#38bdf8', 9, 130);
            this.pendingSounds.push('boostPad');
          } else if (it.kind === 'gold') {
            st.scores[p.id] = (st.scores[p.id] || 0) + 5;
            p.speedBoostTimer = Math.max(p.speedBoostTimer, 2.8);
            this.spawnParticles(it.x, it.y, '#facc15', 14, 175);
            this.pendingSounds.push('quizCorrect');
          } else {
            st.scores[p.id] = Math.max(0, (st.scores[p.id] || 0) - 2);
            p.slowTimer = 1.6;
            p.hitFlashTimer = 0.2;
            this.spawnParticles(it.x, it.y, '#a855f7', 10, 130);
            this.pendingSounds.push('splat');
          }
          taken = true;
          if ((st.scores[p.id] || 0) >= st.targetScore) {
            this.finishFfaWinner(p.id, p.name);
            return;
          }
          break;
        }
      }
      if (taken) {
        st.items.splice(i, 1);
      }
    }

    // Smart bot AI: chase golden/blue/red shrooms, dodge poison, bump rich rivals
    for (const bot of this.players) {
      if (!bot.id.startsWith('bot_') || !bot.alive) continue;
      let bestItem: MushroomItem | null = null;
      let bestVal = -Infinity;
      for (const it of st.items) {
        if (it.kind === 'poison') continue;
        const dist = Math.hypot(it.x - bot.x, it.y - bot.y) + 1;
        const weight = it.kind === 'gold' ? 5.5 : it.kind === 'blue' ? 2.4 : 1.0;
        const val = (weight * 220) / dist;
        if (val > bestVal) {
          bestVal = val;
          bestItem = it;
        }
      }
      let moveX = 0;
      let moveY = 0;
      if (bestItem) {
        const dx = bestItem.x - bot.x;
        const dy = bestItem.y - bot.y;
        const d = Math.hypot(dx, dy) || 1;
        moveX = dx / d;
        moveY = dy / d;
      }
      let dash = false;
      for (const other of this.players) {
        if (other.id === bot.id || !other.alive) continue;
        if (Math.hypot(other.x - bot.x, other.y - bot.y) < 56 && (st.scores[other.id] || 0) >= 2 && bot.kickCooldown <= 0) {
          dash = true;
          break;
        }
      }
      this.setPlayerInput(bot.id, {
        moveX,
        moveY,
        sprint: Boolean(bestItem && bestItem.kind === 'gold'),
        actionJustPressed: dash,
        placeJustPressed: false,
        interactJustPressed: false,
        hotbarSlot: 1,
      });
    }
  }

  // =========================================================================
  // HOT POTATO («البطاطا الحارة») — Explosive Tag Elimination Arena
  // =========================================================================
  private assignRandomHotPotato(): void {
    const st = this.hotPotatoState;
    if (!st) return;
    const alive = this.players.filter((p) => p.alive);
    if (alive.length <= 1) {
      this.finishFfaWinner(alive[0]?.id ?? null, alive[0]?.name ?? null);
      return;
    }
    const pick = alive[Math.floor(Math.random() * alive.length)];
    const fuse = Math.max(7.5, 13 - Math.min(4.5, (st.round - 1) * 0.8));
    st.carrierId = pick.id;
    st.fuseMax = fuse;
    st.fuseLeft = fuse;
    st.passCooldown = 0.65;
    this.bannerText = `${pick.name}!`;
    this.bannerColor = '#f97316';
    this.bannerTimer = 1.4;
    this.pendingSounds.push('countdownTick');
  }

  private performHotPotatoLunge(p: EntityPlayer): void {
    p.kickCooldown = 0.9;
    p.vx += Math.cos(p.facing) * 370;
    p.vy += Math.sin(p.facing) * 370;
    this.spawnParticles(p.x, p.y, '#fb923c', 6, 120);
    this.pendingSounds.push('kick');
  }

  private stepHotPotatoLogic(dt: number): void {
    const st = this.hotPotatoState;
    if (!st || this.phase !== 'PLAYING') return;

    if (st.explosion) {
      st.explosion.timer = Math.max(0, st.explosion.timer - dt);
      if (st.explosion.timer <= 0) st.explosion = null;
    }
    if (st.passCooldown > 0) st.passCooldown = Math.max(0, st.passCooldown - dt);

    const alive = this.players.filter((p) => p.alive);
    if (alive.length <= 1) {
      this.finishFfaWinner(alive[0]?.id ?? null, alive[0]?.name ?? null);
      return;
    }

    if (st.resetTimer > 0) {
      st.resetTimer = Math.max(0, st.resetTimer - dt);
      if (st.resetTimer <= 0) {
        st.round += 1;
        this.assignRandomHotPotato();
      }
      return;
    }

    let carrier = st.carrierId ? this.playerById.get(st.carrierId) : undefined;
    if (!carrier || !carrier.alive) {
      this.assignRandomHotPotato();
      carrier = st.carrierId ? this.playerById.get(st.carrierId) : undefined;
      if (!carrier) return;
    }

    const prevSec = Math.ceil(st.fuseLeft);
    st.fuseLeft = Math.max(0, st.fuseLeft - dt);
    const curSec = Math.ceil(st.fuseLeft);
    if (curSec < prevSec && curSec <= 3 && curSec >= 1) {
      this.pendingSounds.push('countdownTick');
    }

    // Contact pass!
    if (st.passCooldown <= 0) {
      for (const other of alive) {
        if (other.id === carrier.id) continue;
        const d = Math.hypot(other.x - carrier.x, other.y - carrier.y);
        if (d < carrier.radius + other.radius + 10) {
          st.carrierId = other.id;
          st.passCooldown = 0.65;
          const nx = d > 0.01 ? (other.x - carrier.x) / d : 1;
          const ny = d > 0.01 ? (other.y - carrier.y) / d : 0;
          carrier.vx -= nx * 240;
          carrier.vy -= ny * 240;
          other.vx += nx * 180;
          other.vy += ny * 180;
          other.hitFlashTimer = 0.2;
          this.pendingSounds.push('slap');
          this.spawnParticles(other.x, other.y, '#facc15', 10, 145);
          carrier = other;
          break;
        }
      }
    }

    // BOOM!
    if (st.fuseLeft <= 0) {
      st.explosion = {
        x: carrier.x,
        y: carrier.y,
        timer: 1.0,
        maxTimer: 1.0,
      };
      st.lastVictimName = carrier.name;
      this.shakeIntensity = Math.max(this.shakeIntensity, 16);
      this.spawnParticles(carrier.x, carrier.y, '#f97316', 26, 260);
      this.spawnParticles(carrier.x, carrier.y, '#facc15', 16, 190);
      this.pendingSounds.push('potatoBoom');
      carrier.alive = false;
      carrier.respawnTimer = 999;
      st.carrierId = null;
      this.bannerText = `BOOM! ${carrier.name}`;
      this.bannerColor = '#ef4444';
      this.bannerTimer = 2.0;

      const remaining = this.players.filter((p) => p.alive);
      if (remaining.length <= 1) {
        this.finishFfaWinner(remaining[0]?.id ?? null, remaining[0]?.name ?? null);
      } else {
        st.resetTimer = 1.6;
      }
      return;
    }

    // Bot AI: carrier chases nearest victim; runners flee carrier!
    for (const bot of alive) {
      if (!bot.id.startsWith('bot_')) continue;
      let moveX = 0;
      let moveY = 0;
      let lunge = false;
      if (bot.id === carrier.id) {
        let nearest: EntityPlayer | null = null;
        let bestD = Infinity;
        for (const t of alive) {
          if (t.id === bot.id) continue;
          const d = Math.hypot(t.x - bot.x, t.y - bot.y);
          if (d < bestD) {
            bestD = d;
            nearest = t;
          }
        }
        if (nearest) {
          const dx = nearest.x - bot.x;
          const dy = nearest.y - bot.y;
          const d = Math.hypot(dx, dy) || 1;
          moveX = dx / d;
          moveY = dy / d;
          if (d < 130 && bot.kickCooldown <= 0) lunge = true;
        }
      } else {
        const dx = bot.x - carrier.x;
        const dy = bot.y - carrier.y;
        const d = Math.hypot(dx, dy) || 1;
        moveX = dx / d;
        moveY = dy / d;
        // Gently steer away from corners/walls so bots don't get trapped
        if (bot.x < 120) moveX += 0.9;
        if (bot.x > this.world.width - 120) moveX -= 0.9;
        if (bot.y < 120) moveY += 0.9;
        if (bot.y > this.world.height - 120) moveY -= 0.9;
        const len = Math.hypot(moveX, moveY) || 1;
        moveX /= len;
        moveY /= len;
      }
      this.setPlayerInput(bot.id, {
        moveX,
        moveY,
        sprint: bot.id === carrier.id || Math.hypot(bot.x - carrier.x, bot.y - carrier.y) < 180,
        actionJustPressed: lunge,
        placeJustPressed: false,
        interactJustPressed: false,
        hotbarSlot: 1,
      });
    }
  }

  // ---------- 8. LOGO BATTLE / تحدّي الشعارات ----------
  private initLogoBattleMode(): void {
    const prompt = pickRandomLogoPrompt();
    const submissions: Record<string, string> = {};
    const scores: Record<string, number> = {};
    const artistNames: Record<string, string> = {};
    for (const p of this.players) {
      p.alive = true;
      p.team = 'ffa';
      const sp = getTeamSpawn('LOGO_BATTLE', 'ffa', this.world);
      p.x = sp.x;
      p.y = sp.y;
      p.vx = 0;
      p.vy = 0;
      submissions[p.id] = EMPTY_LOGO_GRID;
      scores[p.id] = 0;
      artistNames[p.id] = p.name;
    }
    this.logoBattleState = {
      phase: 'drawing',
      promptId: prompt.id,
      promptNameAr: prompt.nameAr,
      promptNameEn: prompt.nameEn,
      promptCategory: prompt.category,
      promptGrid: prompt.grid,
      timeLeft: 180, // Exact 3 minutes drawing time
      voteOrder: [],
      voteIndex: 0,
      submissions,
      readyIds: [],
      votes: {},
      scores,
      artistNames,
    };
    this.bannerText = prompt.nameAr;
    this.bannerColor = '#ec4899';
    this.bannerTimer = 2.6;
  }

  public submitLogoDrawing(playerId: string, rawGrid: string, markReady = false): boolean {
    const lb = this.logoBattleState;
    if (this.mode !== 'LOGO_BATTLE' || this.phase !== 'PLAYING' || !lb || lb.phase !== 'drawing') {
      return false;
    }
    const clean = sanitizeLogoGrid(rawGrid);
    lb.submissions[playerId] = clean;
    const p = this.players.find((pl) => pl.id === playerId);
    if (p) lb.artistNames[playerId] = p.name;
    if (markReady && !lb.readyIds.includes(playerId)) {
      lb.readyIds.push(playerId);
      this.pendingSounds.push('pickup');
    }
    if (
      this.players.length >= 2 &&
      this.players.every((pl) => lb.readyIds.includes(pl.id))
    ) {
      this.enterLogoBattleVoting();
    }
    return true;
  }

  public submitLogoVote(voterId: string, targetId: string, rating: LogoVoteRating): boolean {
    const lb = this.logoBattleState;
    if (this.mode !== 'LOGO_BATTLE' || this.phase !== 'PLAYING' || !lb || lb.phase !== 'voting') {
      return false;
    }
    if (!isValidLogoVoteRating(rating)) return false;
    const activeArtistId = lb.voteOrder[lb.voteIndex];
    if (!activeArtistId || activeArtistId !== targetId) return false;
    // Prevent self-voting
    if (voterId === targetId) return false;
    if (!lb.votes[targetId]) lb.votes[targetId] = {};
    lb.votes[targetId][voterId] = rating;
    this.pendingSounds.push('hit');
    this.recomputeLogoBattleScores();

    // Speed up reveal once every eligible voter has rated the current drawing
    const eligibleVoters = this.players.filter((p) => p.id !== activeArtistId);
    const allVoted =
      eligibleVoters.length > 0 &&
      eligibleVoters.every((p) => lb.votes[activeArtistId]?.[p.id] !== undefined);
    if (allVoted && lb.timeLeft > 1.8) {
      lb.timeLeft = 1.8;
    }
    return true;
  }

  private recomputeLogoBattleScores(): void {
    const lb = this.logoBattleState;
    if (!lb) return;
    const nextScores: Record<string, number> = {};
    for (const artistId of lb.voteOrder) {
      let sum = 0;
      const artistVotes = lb.votes[artistId] || {};
      for (const rating of Object.values(artistVotes)) {
        sum += LOGO_VOTE_POINTS[rating] ?? 0;
      }
      nextScores[artistId] = sum;
    }
    lb.scores = nextScores;
  }

  private enterLogoBattleVoting(): void {
    const lb = this.logoBattleState;
    if (!lb || lb.phase !== 'drawing') return;
    const order = this.players.map((p) => p.id);
    if (order.length === 0) return;
    for (const p of this.players) {
      lb.artistNames[p.id] = p.name;
      if (!lb.submissions[p.id]) lb.submissions[p.id] = EMPTY_LOGO_GRID;
      if (!lb.votes[p.id]) lb.votes[p.id] = {};
      if (lb.scores[p.id] === undefined) lb.scores[p.id] = 0;
    }
    // Shuffle showcase order fairly
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    lb.phase = 'voting';
    lb.voteOrder = order;
    lb.voteIndex = 0;
    lb.timeLeft = 15;
    this.pendingSounds.push('whistle');
    const firstName = lb.artistNames[order[0]] || '';
    this.bannerText = `تصويت · ${firstName}`;
    this.bannerColor = '#f59e0b';
    this.bannerTimer = 2.0;
  }

  private finishLogoBattleMatch(): void {
    const lb = this.logoBattleState;
    if (!lb) return;
    this.recomputeLogoBattleScores();
    lb.phase = 'results';
    lb.timeLeft = 0;
    const candidates = lb.voteOrder.length > 0 ? lb.voteOrder : this.players.map((p) => p.id);
    let topId: string | null = null;
    let topScore = -1;
    for (const id of candidates) {
      const sc = lb.scores[id] ?? 0;
      if (sc > topScore) {
        topScore = sc;
        topId = id;
      }
    }
    const topName =
      (topId && (lb.artistNames[topId] || this.players.find((p) => p.id === topId)?.name)) || null;
    this.finishFfaWinner(topId, topName);
  }

  private stepLogoBattleLogic(dt: number): void {
    const lb = this.logoBattleState;
    if (!lb || this.phase !== 'PLAYING') return;
    lb.timeLeft = Math.max(0, lb.timeLeft - dt);
    if (lb.phase === 'drawing') {
      if (lb.timeLeft <= 0) {
        this.enterLogoBattleVoting();
      }
      return;
    }
    if (lb.phase === 'voting') {
      if (lb.timeLeft <= 0) {
        lb.voteIndex += 1;
        if (lb.voteIndex >= lb.voteOrder.length) {
          this.finishLogoBattleMatch();
        } else {
          lb.timeLeft = 15;
          const nextId = lb.voteOrder[lb.voteIndex];
          const nextName = lb.artistNames[nextId] || '';
          this.pendingSounds.push('countdownTick');
          this.bannerText = `تصويت · ${nextName}`;
          this.bannerColor = '#f59e0b';
          this.bannerTimer = 1.8;
        }
      }
    }
  }
}
