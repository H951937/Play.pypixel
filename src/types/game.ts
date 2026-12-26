export type Language = 'en' | 'ar';

export type GameScreen = 'LOGIN' | 'CUSTOMIZE' | 'PLAYING';

export type EmoteId =
  | 'GG'
  | 'GOAL'
  | 'NICE'
  | 'SIUUU'
  | 'LOL'
  | 'OOPS'
  | 'PASS'
  | 'GLHF'
  | 'CHEER_FLAG'
  | 'CHEER_SCARF'
  | 'CHEER_SCARF_TWIRL'
  | 'CHEER_BOCA'
  | 'CHEER_CLAP';

export type CheerFlagId =
  | 'club_ahli_ksa'
  | 'club_hilal'
  | 'club_ittihad'
  | 'club_nassr'
  | 'club_shabab'
  | 'club_taawoun'
  | 'club_ettifaq'
  | 'club_fateh'
  | 'club_qadsiah'
  | 'club_ain'
  | 'club_sadd'
  | 'club_rayyan'
  | 'club_ahly_egy'
  | 'club_zamalek'
  | 'club_raja'
  | 'club_wydad'
  | 'club_esperance'
  | 'club_farrabat'
  | 'club_sundowns'
  | 'club_boca'
  | 'club_river'
  | 'club_flamengo'
  | 'club_palmeiras'
  | 'club_corinthians'
  | 'club_inter_miami'
  | 'club_madrid'
  | 'club_barca'
  | 'club_atletico'
  | 'club_liverpool'
  | 'club_city'
  | 'club_manutd'
  | 'club_arsenal'
  | 'club_chelsea'
  | 'club_tottenham'
  | 'club_newcastle'
  | 'club_villa'
  | 'club_milan'
  | 'club_inter'
  | 'club_juve'
  | 'club_napoli'
  | 'club_roma'
  | 'club_bayern'
  | 'club_dortmund'
  | 'club_leverkusen'
  | 'club_leipzig'
  | 'club_psg'
  | 'club_marseille'
  | 'club_lyon'
  | 'club_benfica'
  | 'club_porto'
  | 'club_sporting'
  | 'club_ajax'
  | 'club_galatasaray'
  | 'club_fenerbahce'
  | 'nt_ksa'
  | 'nt_egy'
  | 'nt_mar'
  | 'nt_dza'
  | 'nt_tun'
  | 'nt_irq'
  | 'nt_jor'
  | 'nt_qat'
  | 'nt_uae'
  | 'nt_kwt'
  | 'nt_omn'
  | 'nt_bhr'
  | 'nt_ps'
  | 'nt_ye'
  | 'nt_syr'
  | 'nt_lbn'
  | 'nt_lby'
  | 'nt_sdn'
  | 'nt_arg'
  | 'nt_bra'
  | 'nt_fra'
  | 'nt_esp'
  | 'nt_por'
  | 'nt_ger'
  | 'nt_eng'
  | 'nt_ita'
  | 'nt_ned'
  | 'nt_bel'
  | 'nt_cro'
  | 'nt_sui'
  | 'nt_tur'
  | 'nt_col'
  | 'nt_uru'
  | 'nt_mex'
  | 'nt_usa'
  | 'nt_can'
  | 'nt_jpn'
  | 'nt_kor'
  | 'nt_irn'
  | 'nt_sen'
  | 'nt_nga'
  | 'nt_civ'
  | 'nt_cmr'
  | 'nt_gha'
  | 'nt_aus';

export type GameModeId =
  | 'LOBBY'
  | 'SOCCER'
  | 'DUEL_SOCCER_1V1'
  | 'DUEL_SOCCER_2V2'
  | 'DUEL_SOCCER_3V3'
  | 'DUEL_BEDWARS_1V1'
  | 'DUEL_SKYWARS_1V1'
  | 'DUEL_BRIDGE_1V1'
  | 'ONE_NET_SOLO'
  | 'ONE_NET_DUO'
  | 'ONE_NET_TRIPLE'
  | 'OPEN_WORLD'
  | 'POTATOLIGA_PYARENA'
  | 'BEDWARS_SOLO'
  | 'BEDWARS_DUO'
  | 'BEDWARS_TRIPLE'
  | 'BEDWARS_SQUAD'
  | 'SKYWARS_SOLO'
  | 'SKYWARS_DUO'
  | 'SKYWARS_TRIPLE'
  | 'SKYWARS_SQUAD'
  | 'BALL_TAG'
  | 'BRAIN_QUIZ'
  | 'PY_BASKET'
  | 'ROCKET_GHALABA'
  | 'AHLAM_ALASR'
  | 'SHROOM_RUSH'
  | 'HOT_POTATO_SPORE'
  | 'LOGO_BATTLE';

export type NpcType =
  | 'SOCCER'
  | 'DUELS'
  | 'ONE_NET'
  | 'OPEN_WORLD'
  | 'POTATOLIGA'
  | 'BEDWARS'
  | 'SKYWARS'
  | 'BALL_TAG'
  | 'BRAIN_QUIZ'
  | 'PY_BASKET'
  | 'ROCKET_GHALABA'
  | 'AHLAM_ALASR'
  | 'SHROOM_RUSH'
  | 'HOT_POTATO_SPORE'
  | 'LOGO_BATTLE';

export type TeamId = 'red' | 'blue' | 'green' | 'yellow' | 'keeper' | 'ffa';

export type HairStyleId =
  | 'none'
  | 'short'
  | 'spiky'
  | 'curly'
  | 'side'
  | 'long'
  | 'afro'
  | 'mohawk'
  | 'buzz'
  | 'fade'
  | 'mullet'
  | 'ponytail'
  | 'twintails'
  | 'dreads'
  | 'wavy'
  | 'bun';

export type KitId =
  | 'solid'
  | 'club_hilal'
  | 'club_nassr'
  | 'club_ittihad'
  | 'club_ahli_ksa'
  | 'club_madrid'
  | 'club_barca'
  | 'club_city'
  | 'club_liverpool'
  | 'club_milan'
  | 'club_psg'
  | 'club_juve'
  | 'club_bayern'
  | 'club_arsenal'
  | 'club_chelsea'
  | 'club_manutd'
  | 'club_inter'
  | 'club_dortmund'
  | 'club_atletico'
  | 'club_tottenham'
  | 'club_napoli'
  | 'club_shabab'
  | 'club_ahly_egy'
  | 'club_hilal_away'
  | 'club_madrid_away'
  | 'nt_ksa'
  | 'nt_arg'
  | 'nt_bra'
  | 'nt_fra'
  | 'nt_por'
  | 'nt_esp'
  | 'nt_mar'
  | 'nt_egy'
  | 'nt_ger'
  | 'nt_jpn'
  | 'nt_eng'
  | 'nt_ned'
  | 'nt_ita'
  | 'nt_bel'
  | 'nt_col'
  | 'nt_uru'
  | 'nt_mex'
  | 'nt_usa'
  | 'nt_kor'
  | 'nt_dza'
  | 'nt_tun'
  | 'nt_irq'
  | 'nt_jor'
  | 'nt_qat';

export type HatId =
  | 'none'
  | 'cap'
  | 'beanie'
  | 'taqiyah'
  | 'shemagh'
  | 'bucket'
  | 'headband'
  | 'crown';

export interface PlayerProfile {
  id: string;
  username: string;
  isGuest: boolean;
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
  isOp?: boolean;
  number: number; // 1..99
  coins: number;
  wins: number;
  goals: number;
  kills: number;
  matchesPlayed: number;
}

export interface InputState {
  seq?: number;
  moveX: number; // -1..1
  moveY: number; // -1..1
  sprint: boolean;
  actionJustPressed: boolean; // Kick / Attack / Shoot
  shotPower?: number; // 0..1 FIFA-style charged kick power
  placeJustPressed: boolean; // Place block / secondary
  interactJustPressed: boolean; // E / NPC / Chest
  hotbarSlot: number; // 0..3
  aimAngle?: number; // optional mouse aim angle for Ahlam Al-Asr shooter
}

export interface EntityPlayer {
  id: string;
  name: string;
  number: number;
  color: string; // chosen kit color
  kit?: KitId;
  hat?: HatId;
  skinColor?: string;
  hairStyle?: HairStyleId;
  hairColor?: string;
  rank?: string;
  rankLabel?: string;
  rankColors?: string[];
  team: TeamId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number; // radians
  radius: number;
  isHuman: boolean;
  isKeeper?: boolean;
  // Combat & mini-game state
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  invulnTimer: number;
  attackCooldown: number;
  attackSwingTimer?: number;
  kickCooldown: number;
  sprintStamina: number;
  speedBoostTimer: number;
  hitFlashTimer: number;
  // Resources & gear
  swordTier: number; // 0=fist/kick, 1=stone, 2=iron, 3=diamond
  hasKbStick: boolean;
  blocks: number;
  apples: number;
  iron: number;
  gold: number;
  diamond: number;
  kills: number;
  goals: number;
  lastHitById?: string;
  pv?: number;
  pyKitSide?: 'A' | 'B' | null;
  baseColor?: string;
  pyRefKit?: PyRefKitColorId | null;
  pyScarfSide?: 'A' | 'B' | null;
  pyFanHatSide?: 'A' | 'B' | null;
  refCardKind?: 'yellow' | 'red' | null;
  refCardTimer?: number;
  emoteId?: EmoteId;
  emoteTimer?: number;
  emoteFlagId?: CheerFlagId;
  // Rocket Ghalaba car fields
  boost?: number; // 0..100
  flipTimer?: number;
  // Ahlam Al-Asr shooter fields
  ahlamWeapon?: AhlamWeaponId;
  slowTimer?: number;
  slipTimer?: number;
  // Smooth interpolation targets for remote entities
  targetX?: number;
  targetY?: number;
  targetFacing?: number;
}

export interface BallEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  spin: number;
  lastTouchId: string | null;
  lastTouchTeam: TeamId | null;
  squash: number;
  stadiumIndex?: number;
  targetX?: number;
  targetY?: number;
  trickDamage?: number;
  ballTrailColor?: string;
  trickLabel?: string;
  trickTimer?: number;
  isTagShot?: boolean;
  shotFromX?: number;
  shotFromY?: number;
}

export interface WorldBlock {
  gx: number;
  gy: number;
  kind: 'oak' | 'stone' | 'wool_red' | 'wool_blue' | 'wool_green' | 'wool_yellow' | 'grass' | 'void_bridge';
  team?: TeamId;
  breakable: boolean;
  hp: number;
}

export interface BedObject {
  team: TeamId;
  gx: number;
  gy: number;
  alive: boolean;
  color: string;
}

export interface GeneratorObject {
  id: string;
  x: number;
  y: number;
  kind: 'iron' | 'gold' | 'diamond';
  timer: number;
  interval: number;
  stored: number;
  maxStored: number;
}

export interface ChestObject {
  id: string;
  x: number;
  y: number;
  opened: boolean;
  isMid: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind?: 'dot' | 'confetti' | 'spark';
  gravity?: number;
  drag?: number;
  phase?: number;
  wobbleAmp?: number;
  spinSpeed?: number;
}

export interface LobbyNpc {
  id: NpcType;
  x: number;
  y: number;
  color: string;
  number: number;
  labelKey:
    | 'npcSoccer'
    | 'npcDuels'
    | 'npcOneNet'
    | 'npcOpenWorld'
    | 'npcPotatoliga'
    | 'npcBedWars'
    | 'npcSkyWars'
    | 'npcBallTag'
    | 'npcBrainQuiz'
    | 'npcPyBasket'
    | 'npcRocketGhalaba'
    | 'npcAhlamAlAsr'
    | 'npcShroomRush'
    | 'npcHotPotato'
    | 'npcLogoBattle'
    | 'npcUltras';
  subKey:
    | 'npcSoccerSub'
    | 'npcDuelsSub'
    | 'npcOneNetSub'
    | 'npcOpenWorldSub'
    | 'npcPotatoligaSub'
    | 'npcBedWarsSub'
    | 'npcSkyWarsSub'
    | 'npcBallTagSub'
    | 'npcBrainQuizSub'
    | 'npcPyBasketSub'
    | 'npcRocketGhalabaSub'
    | 'npcAhlamAlAsrSub'
    | 'npcShroomRushSub'
    | 'npcHotPotatoSub'
    | 'npcLogoBattleSub'
    | 'npcUltrasSub';
}

export type PitchSurface = 'grass' | 'street' | 'hara' | 'walled';

export interface StadiumInfo {
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  redScore: number;
  blueScore: number;
  winner: TeamId | null;
  resetTimer: number;
  surface?: PitchSurface;
  formatLabel?: string;
  walled?: boolean;
  goalH?: number;
  nameAr?: string;
  nameEn?: string;
}

export interface ScoreboardRow {
  label: string;
  value: string;
  color?: string;
  bedStatus?: 'alive' | 'broken' | 'eliminated';
  teamColor?: string;
}

export type SoundEventKind =
  | 'kick'
  | 'hit'
  | 'whistle'
  | 'goal'
  | 'blockPlace'
  | 'blockBreak'
  | 'bedBreak'
  | 'pickup'
  | 'countdownTick'
  | 'chestOpen'
  | 'horn'
  | 'cheer'
  | 'flare'
  | 'trickKick'
  | 'tagOut'
  | 'quizCorrect'
  | 'quizWrong'
  | 'goalHorn'
  | 'gunShot'
  | 'slap'
  | 'bonk'
  | 'splat'
  | 'squeak'
  | 'frost'
  | 'boostPad'
  | 'potatoBoom';

export type PyArenaKitPattern =
  | 'solid'
  | 'vstripes'
  | 'hoops'
  | 'sash'
  | 'center_band'
  | 'checkers'
  | 'halves'
  | 'sleeves'
  | 'chevron';

export interface PyArenaTeamInfo {
  name: string;
  color: string;
  secondaryColor?: string;
  pattern?: PyArenaKitPattern;
  score: number;
}

export interface PyArenaLineupEntry {
  slotIndex: number;
  roleLabel: string;
  playerId: string | null;
  name: string;
  number: number;
  color: string;
  kit?: KitId;
  hat?: HatId;
  skinColor?: string;
  hairStyle?: HairStyleId;
  hairColor?: string;
}

export type PyRefKitColorId =
  | 'black'
  | 'volt'
  | 'orange'
  | 'sky'
  | 'lavender'
  | 'mint'
  | 'pink'
  | 'coralred';

export type PyArenaGateId =
  | 'main'
  | 'fan_sw'
  | 'fan_se'
  | 'south_pitch'
  | 'north_w'
  | 'north_e'
  | 'ultras_w'
  | 'ultras_pitch'
  | 'east_pitch'
  | 'reserve_e'
  | 'tunnel';

export type PyArenaCornerScreenMode = 'score' | 'youtube' | 'text';
export type PyArenaExteriorScreenMode = 'date' | 'youtube' | 'image' | 'score' | 'text';

export interface PyArenaCornerScreenState {
  mode: PyArenaCornerScreenMode;
  youtubeVideoId: string | null;
  youtubeUrl: string;
  text: string;
  goalAnimUntil: number;
  lastGoalScorer?: string;
  lastGoalTeamName?: string;
  lastGoalTeamColor?: string;
}

export interface PyArenaExteriorScreenState {
  mode: PyArenaExteriorScreenMode;
  dateText: string;
  youtubeVideoId: string | null;
  youtubeUrl: string;
  imageDataUrl: string | null;
  imageRev: number;
  text: string;
}

export interface PyArenaState {
  lightsOn: boolean;
  youtubeVideoId: string | null;
  youtubeUrl: string;
  scoreboardVisible: boolean;
  teamA: PyArenaTeamInfo;
  teamB: PyArenaTeamInfo;
  halfDurationSec: 300 | 600;
  clockRemaining: number;
  clockRunning: boolean;
  half: 1 | 2;
  lineupVisible: boolean;
  lineupFormation: '4-3-3' | '4-4-2' | '3-5-2' | '1-2-1';
  lineupPlayers: PyArenaLineupEntry[];
  lineupSeq: number;
  flareActiveUntil: number;
  camZoom: number;
  gatesLocked?: Record<PyArenaGateId, boolean>;
  commentatorId?: string | null;
  commentatorName?: string | null;
  cornerScreen?: PyArenaCornerScreenState;
  exteriorScreen?: PyArenaExteriorScreenState;
  version: number;
}

export type PyArenaControlAction =
  | { kind: 'toggle_lights' }
  | { kind: 'set_music'; youtubeUrl: string }
  | { kind: 'stop_music' }
  | { kind: 'toggle_scoreboard' }
  | { kind: 'set_half_duration'; seconds: 300 | 600 }
  | { kind: 'clock_toggle' }
  | { kind: 'clock_reset' }
  | { kind: 'set_half'; half: 1 | 2 }
  | {
      kind: 'update_team';
      side: 'A' | 'B';
      name?: string;
      color?: string;
      secondaryColor?: string;
      pattern?: PyArenaKitPattern;
      score?: number;
    }
  | {
      kind: 'set_lineup';
      formation?: PyArenaState['lineupFormation'];
      players?: PyArenaLineupEntry[];
      visible?: boolean;
    }
  | { kind: 'trigger_lineup_anim' }
  | { kind: 'hide_lineup' }
  | { kind: 'trigger_flare' }
  | { kind: 'trigger_sfx'; sfx: 'horn' | 'cheer' | 'whistle' }
  | { kind: 'reset_ball' }
  | { kind: 'set_cam_zoom'; zoom: number }
  | { kind: 'toggle_gate'; gateId: PyArenaGateId; locked?: boolean }
  | { kind: 'set_all_gates'; locked: boolean; fanOnly?: boolean }
  | {
      kind: 'set_corner_screen';
      mode: PyArenaCornerScreenMode;
      youtubeUrl?: string;
      text?: string;
    }
  | { kind: 'trigger_goal_screen_anim' }
  | {
      kind: 'set_exterior_screen';
      mode: PyArenaExteriorScreenMode;
      dateText?: string;
      youtubeUrl?: string;
      imageDataUrl?: string | null;
      text?: string;
    };

export interface ServerPopulationInfo {
  totalOnline: number;
  modeCounts: Record<string, number>;
  queueCounts: Record<string, number>;
}

export interface MatchRewardEvent {
  playerId: string;
  coins: number;
  win: boolean;
  goals: number;
  kills: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderNumber: number;
  senderColor: string;
  senderRankId?: string;
  senderRankLabel?: string;
  senderRankColors?: string[];
  text: string;
  channel: 'room' | 'system';
  timestamp: number;
}

export interface ServerSnapshotPayload {
  roomId: string;
  mode: GameModeId;
  phase: 'HUB' | 'WAITING' | 'PLAYING' | 'GOAL_FREEZE' | 'PICK_KEEPER' | 'ENDED';
  timeRemaining: number;
  waitCountdown: number;
  minPlayers: number;
  maxPlayers: number;
  roomPlayerCount?: number;
  scores: Record<string, number>;
  winnerTeam: TeamId | null;
  winnerName: string | null;
  winnerId?: string | null;
  bannerText: string | null;
  bannerColor: string;
  shakeIntensity: number;
  players: EntityPlayer[];
  balls: BallEntity[];
  blocks?: WorldBlock[];
  blocksVersion?: number;
  beds: BedObject[];
  generators: GeneratorObject[];
  chests: ChestObject[];
  stadiums: StadiumInfo[];
  pyArena?: PyArenaState;
  ballTag?: BallTagState;
  brainQuiz?: BrainQuizState;
  rocketState?: RocketGhalabaState;
  ahlamState?: AhlamAlAsrState;
  shroomRushState?: ShroomRushState;
  hotPotatoState?: HotPotatoState;
  logoBattleState?: LogoBattleState;
  soundEvents: SoundEventKind[];
  rewards: MatchRewardEvent[];
  population: ServerPopulationInfo;
  ackSeq?: number;
  ackSeqByPlayer?: Record<string, number>;
}

export type AhlamWeaponId =
  | 'pistol'
  | 'shotgun'
  | 'smg'
  | 'sniper'
  | 'snowball'
  | 'watermelon'
  | 'shibshib'
  | 'pan'
  | 'banana'
  | 'chicken'
  | 'shawarma'
  | 'plunger'
  | 'dallah'
  | 'keyboard'
  | 'pizza'
  | 'cactus'
  | 'brick'
  | 'ladle';

export interface BoostPadState {
  id: string;
  x: number;
  y: number;
  active: boolean;
  respawnTimer: number;
}

export interface RocketGoalExplosion {
  x: number;
  y: number;
  color: string;
  timer: number;
  maxTimer: number;
}

export interface RocketGhalabaState {
  isOvertime: boolean;
  overtimeElapsed: number;
  boostPads: BoostPadState[];
  explosion: RocketGoalExplosion | null;
}

export interface AhlamProjectile {
  id: string;
  ownerId: string;
  weaponId: AhlamWeaponId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  knockback: number;
  life: number;
  maxLife: number;
  angle: number;
  spinSpeed: number;
  color: string;
  accent: string;
}

export interface AhlamKillFeedEntry {
  id: string;
  killerName: string;
  victimName: string;
  weaponId: AhlamWeaponId;
  timer: number;
}

export interface AhlamAlAsrState {
  targetKills: number;
  projectiles: AhlamProjectile[];
  killFeed: AhlamKillFeedEntry[];
}

export type MushroomItemKind = 'red' | 'blue' | 'gold' | 'poison';

export interface MushroomItem {
  id: string;
  x: number;
  y: number;
  kind: MushroomItemKind;
  bobPhase: number;
}

export interface ShroomRushState {
  targetScore: number;
  items: MushroomItem[];
  scores: Record<string, number>;
}

export interface HotPotatoExplosion {
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
}

export interface HotPotatoState {
  round: number;
  carrierId: string | null;
  fuseLeft: number;
  fuseMax: number;
  passCooldown: number;
  resetTimer: number;
  explosion: HotPotatoExplosion | null;
  lastVictimName: string | null;
}

export type LogoVoteRating = 'legendary' | 'great' | 'good' | 'meh' | 'bad';

export interface LogoBattlePrompt {
  id: string;
  nameAr: string;
  nameEn: string;
  category: 'club' | 'player' | 'nation' | 'trophy';
  grid: string; // 256 chars (16x16)
}

export interface LogoBattleState {
  phase: 'drawing' | 'voting' | 'results';
  promptId: string;
  promptNameAr: string;
  promptNameEn: string;
  promptCategory: 'club' | 'player' | 'nation' | 'trophy';
  promptGrid: string;
  timeLeft: number;
  voteOrder: string[];
  voteIndex: number;
  submissions: Record<string, string>;
  readyIds: string[];
  /** votes[targetPlayerId][voterPlayerId] = rating */
  votes: Record<string, Record<string, LogoVoteRating>>;
  scores: Record<string, number>;
  artistNames: Record<string, string>;
}

export interface BallTagState {
  round: number;
  shooterIds: string[];
  aliveRunnerIds: string[];
  eliminatedIds: string[];
  arenaCenter: { x: number; y: number };
  arenaRadius: number;
  finalShowdown: boolean;
  attemptsRemaining: number;
  maxAttempts: number;
  roundWinnerId: string | null;
  roundEndReason: 'shooters_win' | 'survivor_win' | null;
  resetTimer: number;
}

export interface BrainQuizQuestion {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard';
  isFun?: boolean;
  categoryAr: string;
  categoryEn: string;
  promptAr: string;
  promptEn: string;
  choicesAr: string[];
  choicesEn: string[];
  correctIndex: number;
  factAr: string;
  factEn: string;
}

export interface BrainQuizState {
  roundIndex: number; // 0..29
  totalRounds: 30;
  difficulty: 'easy' | 'medium' | 'hard';
  isFun: boolean;
  status: 'question' | 'reveal' | 'finished';
  timeLeft: number;
  promptAr: string;
  promptEn: string;
  categoryAr: string;
  categoryEn: string;
  choicesAr: string[];
  choicesEn: string[];
  correctIndex: number | null;
  factAr: string;
  factEn: string;
  playerScores: Record<string, number>;
  playerStreaks: Record<string, number>;
  submittedAnswers: Record<string, number>;
}

export interface HudSnapshot {
  mode: GameModeId;
  phase: 'HUB' | 'WAITING' | 'PLAYING' | 'GOAL_FREEZE' | 'PICK_KEEPER' | 'ENDED';
  timeRemaining: number;
  waitCountdown: number;
  playerCount: number;
  maxPlayers: number;
  minPlayers: number;
  scores: Record<string, number>;
  bedsAlive?: Record<string, boolean>;
  aliveTeams?: Record<string, boolean>;
  humanAlive: boolean;
  humanRespawnTimer: number;
  humanHp: number;
  humanMaxHp: number;
  humanIsKeeper: boolean;
  humanResources: {
    iron: number;
    gold: number;
    diamond: number;
    blocks: number;
    apples: number;
    swordTier: number;
    hasKbStick: boolean;
    speedBoost: number;
  };
  hotbarSlot: number;
  nearbyNpc: LobbyNpc | null;
  nearbyShop: boolean;
  nearbyChest: boolean;
  nearbyControlBooth: boolean;
  nearbyBoothItem?: 'mic' | 'notebook' | 'screen' | null;
  nearbyKitRack?: 'A' | 'B' | null;
  nearbyRefRack?: boolean;
  nearbyFanStore?: boolean;
  nearbyRestaurant?: boolean;
  nearbyPyScreen?: 'corner' | 'exterior' | null;
  nearbyCityNpcId?: string | null;
  humanTeam?: TeamId;
  humanEmoteId?: EmoteId | null;
  inVipZone: boolean;
  activeStadiumIndex: number;
  bannerText: string | null;
  bannerColor: string;
  winnerTeam: TeamId | null;
  winnerName: string | null;
  winnerId: string | null;
  didHumanWin: boolean;
  keeperPickCandidates: { id: string; name: string; number: number; color: string }[];
  pyArena?: PyArenaState;
  ballTag?: BallTagState;
  brainQuiz?: BrainQuizState;
  rocketState?: RocketGhalabaState;
  ahlamState?: AhlamAlAsrState;
  shroomRushState?: ShroomRushState;
  hotPotatoState?: HotPotatoState;
  logoBattleState?: LogoBattleState;
  humanBoost?: number;
  humanWeapon?: AhlamWeaponId;
  humanKills?: number;
  humanMushrooms?: number;
  scoreboardRows: ScoreboardRow[];
  onlineCount: number;
  population: ServerPopulationInfo;
}

export interface ReplayPlayerFrame {
  id: string;
  name: string;
  number: number;
  color: string;
  kit?: KitId;
  hat?: HatId;
  skinColor: string;
  hairStyle: HairStyleId;
  hairColor: string;
  rank?: string;
  rankLabel?: string;
  rankColors?: string[];
  team: TeamId;
  x: number;
  y: number;
  facing: number;
  alive: boolean;
  isKeeper: boolean;
  isHuman: boolean;
  hitFlash: boolean;
  invuln: boolean;
  hpRatio: number;
  emoteId?: EmoteId;
  emoteTimer?: number;
  emoteFlagId?: CheerFlagId;
}

export interface ReplayBallFrame {
  x: number;
  y: number;
  radius: number;
  spin: number;
  squash: number;
}

export interface ReplayParticleFrame {
  x: number;
  y: number;
  color: string;
  size: number;
  alpha: number;
}

export interface ReplayFrame {
  t: number;
  players: ReplayPlayerFrame[];
  balls: ReplayBallFrame[];
  particles: ReplayParticleFrame[];
}

export interface GoalReplayClip {
  id: string;
  goalIndex: number;
  scorerId: string | null;
  scorerName: string;
  teamColor: string;
  scoreLabel: string;
  matchClockLabel: string;
  mode: GameModeId;
  isVoidWorld: boolean;
  duration: number;
  goalMomentTime: number;
  focusBallIndex: number;
  frames: ReplayFrame[];
}

