import type {
  BallEntity,
  BedObject,
  ChestObject,
  EntityPlayer,
  GameModeId,
  GeneratorObject,
  LobbyNpc,
  StadiumInfo,
  TeamId,
  WorldBlock,
} from '../types/game.ts';
import {
  CITY_BUILDINGS,
  CITY_HEIGHT,
  CITY_PITCHES,
  CITY_WIDTH,
} from './sportsCityData.ts';

export const TILE_SIZE = 32;

export const TEAM_COLORS: Record<TeamId, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#eab308',
  keeper: '#f59e0b',
  ffa: '#a855f7',
};

export interface SolidRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WorldConfig {
  width: number;
  height: number;
  isVoidWorld: boolean;
  pitchBounds?: { x: number; y: number; w: number; h: number; goalH: number };
  trainingPitchBounds?: { x: number; y: number; w: number; h: number; goalH: number };
  futsalPitchBounds?: { x: number; y: number; w: number; h: number; goalH: number };
  basketballCourtBounds?: { x: number; y: number; w: number; h: number };
  tennisCourtBounds?: { x: number; y: number; w: number; h: number };
  solidRects?: SolidRect[];
  oneNetGoal?: { x: number; y: number; w: number; h: number };
  bridgePortals?: {
    red: { x: number; y: number; r: number };
    blue: { x: number; y: number; r: number };
  };
  shopPositions?: { team: TeamId; x: number; y: number }[];
  waitBox?: { x: number; y: number; w: number; h: number };
  controlBoothPos?: { x: number; y: number; r: number };
  commentaryBoothBounds?: { x: number; y: number; w: number; h: number };
  commentaryMicPos?: { x: number; y: number; r: number };
  commentaryScreenPos?: { x: number; y: number; r: number };
  commentaryNotebookPos?: { x: number; y: number; r: number };
  vipZoneBounds?: { x: number; y: number; w: number; h: number };
  ultrasBounds?: { x: number; y: number; w: number; h: number };
  kitRackHomePos?: { x: number; y: number; r: number };
  kitRackAwayPos?: { x: number; y: number; r: number };
  refRackPos?: { x: number; y: number; r: number };
  fanStorePos?: { x: number; y: number; r: number };
  fanStoreKioskPos?: { x: number; y: number; r: number };
  restaurantPos?: { x: number; y: number; r: number };
  cornerScreenPos?: { x: number; y: number; r: number };
  exteriorScreenPos?: { x: number; y: number; r: number };
}

export const LOBBY_NPCS: LobbyNpc[] = [
  // Evenly spaced 15-NPC circle around spawn/mini-pitch (cx=1200, cy=886, rx=345, ry=226)
  {
    id: 'POTATOLIGA',
    x: 1200,
    y: 660,
    color: '#16a34a',
    number: 1,
    labelKey: 'npcPotatoliga',
    subKey: 'npcPotatoligaSub',
  },
  {
    id: 'SOCCER',
    x: 1340,
    y: 680,
    color: '#22c55e',
    number: 10,
    labelKey: 'npcSoccer',
    subKey: 'npcSoccerSub',
  },
  {
    id: 'DUELS',
    x: 1456,
    y: 735,
    color: '#ef4444',
    number: 7,
    labelKey: 'npcDuels',
    subKey: 'npcDuelsSub',
  },
  {
    id: 'ONE_NET',
    x: 1528,
    y: 816,
    color: '#f59e0b',
    number: 1,
    labelKey: 'npcOneNet',
    subKey: 'npcOneNetSub',
  },
  {
    id: 'PY_BASKET',
    x: 1543,
    y: 910,
    color: '#f97316',
    number: 23,
    labelKey: 'npcPyBasket',
    subKey: 'npcPyBasketSub',
  },
  {
    id: 'ROCKET_GHALABA',
    x: 1499,
    y: 999,
    color: '#0ea5e9',
    number: 66,
    labelKey: 'npcRocketGhalaba',
    subKey: 'npcRocketGhalabaSub',
  },
  {
    id: 'OPEN_WORLD',
    x: 1403,
    y: 1069,
    color: '#38bdf8',
    number: 20,
    labelKey: 'npcOpenWorld',
    subKey: 'npcOpenWorldSub',
  },
  {
    id: 'HOT_POTATO_SPORE',
    x: 1272,
    y: 1107,
    color: '#f97316',
    number: 77,
    labelKey: 'npcHotPotato',
    subKey: 'npcHotPotatoSub',
  },
  {
    id: 'LOGO_BATTLE',
    x: 1128,
    y: 1107,
    color: '#ec4899',
    number: 10,
    labelKey: 'npcLogoBattle',
    subKey: 'npcLogoBattleSub',
  },
  {
    id: 'SHROOM_RUSH',
    x: 997,
    y: 1069,
    color: '#f59e0b',
    number: 55,
    labelKey: 'npcShroomRush',
    subKey: 'npcShroomRushSub',
  },
  {
    id: 'BRAIN_QUIZ',
    x: 901,
    y: 999,
    color: '#eab308',
    number: 30,
    labelKey: 'npcBrainQuiz',
    subKey: 'npcBrainQuizSub',
  },
  {
    id: 'BALL_TAG',
    x: 857,
    y: 910,
    color: '#06b6d4',
    number: 20,
    labelKey: 'npcBallTag',
    subKey: 'npcBallTagSub',
  },
  {
    id: 'AHLAM_ALASR',
    x: 872,
    y: 816,
    color: '#f43f5e',
    number: 44,
    labelKey: 'npcAhlamAlAsr',
    subKey: 'npcAhlamAlAsrSub',
  },
  {
    id: 'SKYWARS',
    x: 944,
    y: 735,
    color: '#a855f7',
    number: 88,
    labelKey: 'npcSkyWars',
    subKey: 'npcSkyWarsSub',
  },
  {
    id: 'BEDWARS',
    x: 1060,
    y: 680,
    color: '#fb7185',
    number: 99,
    labelKey: 'npcBedWars',
    subKey: 'npcBedWarsSub',
  },
];

export const ROCKET_BOOST_PADS: { id: string; x: number; y: number }[] = [
  { id: 'pad_nw', x: 250, y: 200 },
  { id: 'pad_ne', x: 1270, y: 200 },
  { id: 'pad_sw', x: 250, y: 720 },
  { id: 'pad_se', x: 1270, y: 720 },
  { id: 'pad_mid_n', x: 760, y: 210 },
  { id: 'pad_mid_s', x: 760, y: 710 },
];

export const AHLAM_SPAWN_POINTS: { x: number; y: number }[] = [
  { x: 180, y: 180 },
  { x: 1260, y: 180 },
  { x: 180, y: 780 },
  { x: 1260, y: 780 },
  { x: 720, y: 160 },
  { x: 720, y: 800 },
  { x: 220, y: 480 },
  { x: 1220, y: 480 },
  { x: 520, y: 310 },
  { x: 920, y: 650 },
];

export const BOT_NAMES = [
  'PixelMessi',
  'Steve_10',
  'AlexKick',
  'NetherStriker',
  'CreeperGK',
  'Enderman_7',
  'DiamondFoot',
  'RedstonePro',
  'Zizo_9',
  'Tariq_11',
  'Sami_Play',
  'Kareem_22',
  'HypixelBot',
  'CraftRonaldo',
  'BedBreaker',
  'SkyJumper',
  'GoalMachine',
  'OakPlank',
  'GoldIngot',
  'Lapis_5',
];

export function blockKey(gx: number, gy: number): string {
  return `${gx},${gy}`;
}

export function getTeamSpawn(mode: GameModeId, team: TeamId, world: WorldConfig): { x: number; y: number } {
  if (mode === 'LOBBY') {
    return { x: 1200, y: 880 };
  }
  if (mode === 'POTATOLIGA_PYARENA') {
    // Players arrive OUTSIDE on the South Main Gate Promenade looking straight at the 2.5D green & glass PyArena front facade
    return {
      x: 1920 + (Math.random() - 0.5) * 140,
      y: 2235 + (Math.random() - 0.5) * 36,
    };
  }
  if (mode === 'DUEL_BRIDGE_1V1') {
    return team === 'red' ? { x: 180, y: 360 } : { x: 1100, y: 360 };
  }
  if (mode === 'AHLAM_ALASR') {
    const sp = AHLAM_SPAWN_POINTS[Math.floor(Math.random() * AHLAM_SPAWN_POINTS.length)];
    return { x: sp.x + (Math.random() - 0.5) * 40, y: sp.y + (Math.random() - 0.5) * 40 };
  }
  if (mode === 'SHROOM_RUSH' || mode === 'HOT_POTATO_SPORE') {
    const ang = Math.random() * Math.PI * 2;
    const rad = mode === 'SHROOM_RUSH' ? 160 + Math.random() * 140 : 120 + Math.random() * 130;
    return {
      x: world.width / 2 + Math.cos(ang) * rad,
      y: world.height / 2 + Math.sin(ang) * rad,
    };
  }
  if (world.pitchBounds) {
    const p = world.pitchBounds;
    if (team === 'red') {
      return {
        x: p.x + p.w * 0.25 + (Math.random() - 0.5) * 80,
        y: p.y + p.h * 0.5 + (Math.random() - 0.5) * 180,
      };
    }
    if (team === 'blue') {
      return {
        x: p.x + p.w * 0.75 + (Math.random() - 0.5) * 80,
        y: p.y + p.h * 0.5 + (Math.random() - 0.5) * 180,
      };
    }
  }
  if (mode === 'BALL_TAG') {
    const angle = Math.random() * Math.PI * 2;
    const dist = 35 + Math.random() * 95;
    return {
      x: world.width / 2 + Math.cos(angle) * dist,
      y: world.height / 2 + Math.sin(angle) * dist,
    };
  }
  if (mode === 'BRAIN_QUIZ' || mode === 'LOGO_BATTLE') {
    return {
      x: world.width / 2 + (Math.random() - 0.5) * 240,
      y: world.height / 2 + (Math.random() - 0.5) * 140,
    };
  }
  if (mode === 'PY_BASKET' && world.basketballCourtBounds) {
    const bc = world.basketballCourtBounds;
    if (team === 'blue') {
      return {
        x: bc.x + bc.w * 0.72 + (Math.random() - 0.5) * 70,
        y: bc.y + bc.h * 0.5 + (Math.random() - 0.5) * 180,
      };
    }
    return {
      x: bc.x + bc.w * 0.28 + (Math.random() - 0.5) * 70,
      y: bc.y + bc.h * 0.5 + (Math.random() - 0.5) * 180,
    };
  }
  if (mode.startsWith('ONE_NET')) {
    if (team === 'keeper') {
      return { x: world.width / 2, y: 145 };
    }
    const offsets: Record<TeamId, number> = {
      red: -220,
      blue: 220,
      green: 0,
      yellow: 0,
      keeper: 0,
      ffa: (Math.random() - 0.5) * 380,
    };
    return {
      x: world.width / 2 + (offsets[team] ?? 0) + (Math.random() - 0.5) * 60,
      y: 520 + (Math.random() - 0.5) * 90,
    };
  }
  if (mode.startsWith('BEDWARS') || mode === 'DUEL_BEDWARS_1V1') {
    const cxT = 20;
    const cyT = 20;
    const offset = 13;
    if (team === 'red') return { x: (cxT - offset) * TILE_SIZE + 16, y: cyT * TILE_SIZE + 16 };
    if (team === 'blue') return { x: (cxT + offset) * TILE_SIZE + 16, y: cyT * TILE_SIZE + 16 };
    if (team === 'green') return { x: cxT * TILE_SIZE + 16, y: (cyT - offset) * TILE_SIZE + 16 };
    if (team === 'yellow') return { x: cxT * TILE_SIZE + 16, y: (cyT + offset) * TILE_SIZE + 16 };
  }
  if (mode.startsWith('SKYWARS') || mode === 'DUEL_SKYWARS_1V1') {
    const cxT = 20;
    const cyT = 20;
    const is1v1 = mode === 'DUEL_SKYWARS_1V1';
    if (is1v1) {
      if (team === 'red') return { x: (cxT - 12) * TILE_SIZE + 16, y: cyT * TILE_SIZE + 16 };
      if (team === 'blue') return { x: (cxT + 12) * TILE_SIZE + 16, y: cyT * TILE_SIZE + 16 };
    } else {
      if (team === 'red') return { x: (cxT - 12) * TILE_SIZE + 16, y: (cyT - 3) * TILE_SIZE + 16 };
      if (team === 'blue') return { x: (cxT + 12) * TILE_SIZE + 16, y: (cyT + 3) * TILE_SIZE + 16 };
      if (team === 'green') return { x: (cxT + 3) * TILE_SIZE + 16, y: (cyT - 12) * TILE_SIZE + 16 };
      if (team === 'yellow') return { x: (cxT - 3) * TILE_SIZE + 16, y: (cyT + 12) * TILE_SIZE + 16 };
    }
  }
  return { x: world.width / 2, y: world.height / 2 };
}

export function buildWorldForMode(mode: GameModeId): {
  world: WorldConfig;
  blocks: Map<string, WorldBlock>;
  beds: BedObject[];
  generators: GeneratorObject[];
  chests: ChestObject[];
  stadiums: StadiumInfo[];
  balls: BallEntity[];
} {
  const blocks = new Map<string, WorldBlock>();
  const beds: BedObject[] = [];
  const generators: GeneratorObject[] = [];
  const chests: ChestObject[] = [];
  const stadiums: StadiumInfo[] = [];
  const balls: BallEntity[] = [];

  const addIslandRect = (
    cxTile: number,
    cyTile: number,
    halfW: number,
    halfH: number,
    kind: WorldBlock['kind']
  ) => {
    for (let gx = cxTile - halfW; gx <= cxTile + halfW; gx++) {
      for (let gy = cyTile - halfH; gy <= cyTile + halfH; gy++) {
        blocks.set(blockKey(gx, gy), {
          gx,
          gy,
          kind,
          breakable: false,
          hp: 999,
        });
      }
    }
  };

  if (mode === 'LOBBY') {
    return {
      world: {
        width: 2400,
        height: 1760,
        isVoidWorld: false,
      },
      blocks,
      beds,
      generators,
      chests,
      stadiums,
      balls: [
        {
          id: 'lobby_ball',
          x: 1200,
          y: 880,
          vx: 0,
          vy: 0,
          radius: 13,
          spin: 0,
          lastTouchId: null,
          lastTouchTeam: null,
          squash: 0,
        },
      ],
    };
  }

  if (mode === 'POTATOLIGA_PYARENA') {
    const w = 3920;
    const h = 3240;
    const pitchBounds = { x: 1280, y: 880, w: 1280, h: 760, goalH: 192 };
    const trainingPitchBounds = { x: 3150, y: 1060, w: 560, h: 380, goalH: 116 };
    const futsalPitchBounds = { x: 3200, y: 160, w: 540, h: 320, goalH: 104 };
    const tennisCourtBounds = { x: 3210, y: 620, w: 520, h: 300 };
    const basketballCourtBounds = { x: 920, y: 2510, w: 560, h: 360 };

    // Architectural walls, spacious UEFA locker complex partitions & glass balustrades with wide gates/doorways
    const solidRects: SolidRect[] = [
      // North Competition & Locker Wing Outer Perimeter (x: 840..3000, y: 20..460 — 440px deep!)
      { x: 840, y: 20, w: 2160, h: 16 },
      // West Competition Wall (Team Coach Arrival Gate open at y: 356..444)
      { x: 840, y: 36, w: 32, h: 320 },
      // East Competition Wall (Emergency Ambulance Gate open at y: 356..444)
      { x: 2968, y: 36, w: 32, h: 320 },
      // South Wall separating Competition Wing from Main Stand (Grand Players' Tunnel open at x: 1814..2026)
      { x: 840, y: 444, w: 974, h: 16 },
      { x: 2026, y: 444, w: 974, h: 16 },

      // Internal Vertical Room Partitions across the Competition Wing (y: 36..336 -> 290px tall rooms!)
      { x: 1106, y: 36, w: 8, h: 300 }, // Referees | Warm-up & Physio
      { x: 1366, y: 36, w: 8, h: 300 }, // Warm-up & Physio | Home Locker Room
      { x: 1806, y: 36, w: 8, h: 300 }, // Home Locker Room | Mixed Zone
      { x: 2026, y: 36, w: 8, h: 300 }, // Mixed Zone | Away Locker Room
      { x: 2466, y: 36, w: 8, h: 300 }, // Away Locker Room | Medical Clinic
      { x: 2714, y: 36, w: 8, h: 300 }, // Medical Clinic | Doping Control

      // Room Front Walls along Grand Competition Concourse (y: 326..336) with wide open doorways (82px..110px)
      { x: 872, y: 326, w: 72, h: 10 }, // Referees (door 944..1026)
      { x: 1026, y: 326, w: 80, h: 10 },
      { x: 1114, y: 326, w: 80, h: 10 }, // Warm-up & Physio (door 1194..1286)
      { x: 1286, y: 326, w: 80, h: 10 },
      { x: 1374, y: 326, w: 210, h: 10 }, // Home Locker double door (1584..1694)
      { x: 1694, y: 326, w: 112, h: 10 },
      { x: 1838, y: 44, w: 164, h: 26 }, // Mixed Zone Flash Interview Backdrop Wall
      { x: 2034, y: 326, w: 112, h: 10 }, // Away Locker double door (2146..2256)
      { x: 2256, y: 326, w: 210, h: 10 },
      { x: 2474, y: 326, w: 74, h: 10 }, // Medical Clinic (door 2548..2640)
      { x: 2640, y: 326, w: 74, h: 10 },
      { x: 2722, y: 326, w: 74, h: 10 }, // Doping Control (door 2796..2888)
      { x: 2888, y: 326, w: 80, h: 10 },

      // Locker Room Hydrotherapy, Ice-Bath & Sauna Frosted Glass Dividers (130px walk-in gap at y: 196..326)
      { x: 1486, y: 36, w: 8, h: 160 },
      { x: 2346, y: 36, w: 8, h: 160 },

      // Central Players' Tunnel Walls leading straight between Dugouts onto the Pitch (x: 1828..2012 clear!)
      { x: 1814, y: 444, w: 14, h: 380 },
      { x: 2012, y: 444, w: 14, h: 380 },

      // Outer Stadium Shell (x: 840..3000, y: 460..2060)
      // South 2.5D exterior facade base wall (SW Fan Entrance 1100..1240, Main Gate 1770..2070, SE Fan Entrance 2600..2740)
      { x: 840, y: 2012, w: 260, h: 48 },
      { x: 1240, y: 2012, w: 530, h: 48 },
      { x: 2070, y: 2012, w: 530, h: 48 },
      { x: 2740, y: 2012, w: 260, h: 48 },
      // West outer wall (Ultras Gate gap at y: 1150..1370)
      { x: 840, y: 460, w: 32, h: 690 },
      { x: 840, y: 1370, w: 32, h: 642 },
      // East outer wall (Reserve Pitch Gate gap at y: 1150..1370)
      { x: 2968, y: 460, w: 32, h: 690 },
      { x: 2968, y: 1370, w: 32, h: 642 },

      // Pitchside Fan Stand Guardrails sealing all 4 stands around the pitch (West, East, South Front & North Front)
      { x: 1214, y: 786, w: 10, h: 394 },
      { x: 1214, y: 1340, w: 10, h: 352 },
      { x: 2616, y: 786, w: 10, h: 394 },
      { x: 2616, y: 1340, w: 10, h: 352 },
      // South Front Stand pitchside rails (central lockable gate south_pitch at 1840..2000)
      { x: 1214, y: 1682, w: 626, h: 10 },
      { x: 2000, y: 1682, w: 626, h: 10 },
      // North Front Stand pitchside rails (lockable gates north_w at 1254..1370 & north_e at 2474..2590; tunnel at 1814..2026)
      { x: 1214, y: 786, w: 40, h: 10 },
      { x: 1370, y: 786, w: 444, h: 10 },
      { x: 2026, y: 786, w: 448, h: 10 },
      { x: 2590, y: 786, w: 36, h: 10 },

      // North VIP Lounge front glass balustrades overlooking pitch (stairways open at 1240..1380 & 2460..2600; tunnel gap 1814..2026)
      { x: 1380, y: 676, w: 434, h: 14 },
      { x: 2026, y: 676, w: 434, h: 14 },

      // Exterior Annexes (Press/Media Center NW & Academy Clubhouse SE)
      { x: 150, y: 480, w: 540, h: 190 },
      { x: 3150, y: 1620, w: 560, h: 240 },
      // Ticket Pavilion & Fan Shop flanking South Forecourt Promenade
      { x: 1280, y: 2105, w: 210, h: 112 },
      { x: 2350, y: 2105, w: 210, h: 112 },
      // Exterior Forecourt Giant LED Screen Plinth (between Ticket Office & Main Gate)
      { x: 1506, y: 2170, w: 228, h: 36 },

      // Real Walkable Commentary Booth Room (NW stadium broadcast suite x: 912..1216, y: 506..746)
      { x: 912, y: 506, w: 304, h: 12 }, // North booth wall
      { x: 912, y: 506, w: 12, h: 240 }, // West booth wall
      { x: 912, y: 734, w: 304, h: 12 }, // South glass observation window facing pitch
      { x: 1204, y: 506, w: 12, h: 34 }, // East wall above doorway
      { x: 1204, y: 636, w: 12, h: 110 }, // East wall below doorway (open doorway y: 540..636)
      { x: 960, y: 656, w: 196, h: 34 }, // Commentator studio desk holding mic, monitor screen & notebook

      // Walled Indoor Futsal Hall (NE Wing x: 3160..3780, y: 120..520) with West & South doorways
      { x: 3160, y: 120, w: 620, h: 24 }, // North indoor wall
      { x: 3160, y: 144, w: 24, h: 126 }, // West wall upper (doorway open at y: 270..370)
      { x: 3160, y: 370, w: 24, h: 150 }, // West wall lower
      { x: 3756, y: 144, w: 24, h: 376 }, // East indoor wall
      { x: 3184, y: 496, w: 236, h: 24 }, // South wall left (doorway open at x: 3420..3520)
      { x: 3520, y: 496, w: 236, h: 24 }, // South wall right

      // Fenced Tennis Court (East-Mid x: 3160..3780, y: 580..960) with West & South entry gates
      { x: 3160, y: 580, w: 620, h: 12 }, // North fence
      { x: 3160, y: 592, w: 12, h: 128 }, // West fence upper (gate open at y: 720..820)
      { x: 3160, y: 820, w: 12, h: 140 }, // West fence lower
      { x: 3768, y: 592, w: 12, h: 368 }, // East fence
      { x: 3172, y: 948, w: 248, h: 12 }, // South fence left (gate open at x: 3420..3520)
      { x: 3520, y: 948, w: 248, h: 12 }, // South fence right

      // Basketball Court Backboard Stanchions (SW Village)
      { x: 896, y: 2678, w: 22, h: 24 },
      { x: 1482, y: 2678, w: 22, h: 24 },

      // Fan Zone Plaza Giant Watch-Party LED Screen & Merch Kiosk (South-Center Village)
      { x: 1796, y: 2492, w: 248, h: 32 },
      { x: 1620, y: 2600, w: 120, h: 52 },

      // Stadium Restaurant & Bistro (SE Village x: 2350..2900, y: 2495..2723) + Patio Umbrella Tables
      { x: 2350, y: 2495, w: 550, h: 18 },
      { x: 2350, y: 2513, w: 18, h: 210 },
      { x: 2882, y: 2513, w: 18, h: 210 },
      { x: 2440, y: 2560, w: 320, h: 28 },
      { x: 2420, y: 2790, w: 56, h: 42 },
      { x: 2580, y: 2790, w: 56, h: 42 },
      { x: 2740, y: 2790, w: 56, h: 42 },
    ];

    const world: WorldConfig = {
      width: w,
      height: h,
      isVoidWorld: false,
      pitchBounds,
      trainingPitchBounds,
      futsalPitchBounds,
      tennisCourtBounds,
      basketballCourtBounds,
      solidRects,
      vipZoneBounds: { x: 1240, y: 500, w: 1360, h: 184 },
      controlBoothPos: { x: 1742, y: 554, r: 95 },
      commentaryBoothBounds: { x: 912, y: 506, w: 304, h: 240 },
      commentaryMicPos: { x: 996, y: 672, r: 64 },
      commentaryScreenPos: { x: 1060, y: 672, r: 60 },
      commentaryNotebookPos: { x: 1126, y: 672, r: 64 },
      ultrasBounds: { x: 920, y: 840, w: 300, h: 840 },
      kitRackHomePos: { x: 1718, y: 128, r: 95 },
      kitRackAwayPos: { x: 2122, y: 128, r: 95 },
      refRackPos: { x: 950, y: 125, r: 95 },
      fanStorePos: { x: 2455, y: 2248, r: 115 },
      fanStoreKioskPos: { x: 1680, y: 2676, r: 95 },
      restaurantPos: { x: 2600, y: 2622, r: 125 },
      cornerScreenPos: { x: 2770, y: 748, r: 195 },
      exteriorScreenPos: { x: 1620, y: 2216, r: 135 },
    };
    balls.push(
      {
        id: 'pyarena_ball',
        x: pitchBounds.x + pitchBounds.w / 2,
        y: pitchBounds.y + pitchBounds.h / 2,
        vx: 0,
        vy: 0,
        radius: 14,
        spin: 0,
        lastTouchId: null,
        lastTouchTeam: null,
        squash: 0,
      },
      {
        id: 'pyarena_reserve_ball',
        x: trainingPitchBounds.x + trainingPitchBounds.w / 2,
        y: trainingPitchBounds.y + trainingPitchBounds.h / 2,
        vx: 0,
        vy: 0,
        radius: 13,
        spin: 0,
        lastTouchId: null,
        lastTouchTeam: null,
        squash: 0,
      },
      {
        id: 'pyarena_futsal_ball',
        x: futsalPitchBounds.x + futsalPitchBounds.w / 2,
        y: futsalPitchBounds.y + futsalPitchBounds.h / 2,
        vx: 0,
        vy: 0,
        radius: 13,
        spin: 0,
        lastTouchId: null,
        lastTouchTeam: null,
        squash: 0,
      },
      {
        id: 'pyarena_tennis_ball',
        x: tennisCourtBounds.x + tennisCourtBounds.w / 2 - 80,
        y: tennisCourtBounds.y + tennisCourtBounds.h / 2,
        vx: 0,
        vy: 0,
        radius: 10,
        spin: 0,
        lastTouchId: null,
        lastTouchTeam: null,
        squash: 0,
      },
      {
        id: 'pyarena_basket_ball',
        x: basketballCourtBounds.x + basketballCourtBounds.w / 2,
        y: basketballCourtBounds.y + basketballCourtBounds.h / 2,
        vx: 0,
        vy: 0,
        radius: 14,
        spin: 0,
        lastTouchId: null,
        lastTouchTeam: null,
        squash: 0,
      }
    );
    return { world, blocks, beds, generators, chests, stadiums, balls };
  }

  if (mode === 'OPEN_WORLD') {
    const solidRects: SolidRect[] = [];

    // All 8 City Buildings (shops, bank, tower, sports centers, souq)
    for (const b of CITY_BUILDINGS) {
      solidRects.push({ x: b.x, y: b.y, w: b.w, h: b.h });
    }

    // 9 Varied Sports City Pitches (grass, street, hara, walled — 1v1 to 5v5)
    for (const cp of CITY_PITCHES) {
      stadiums.push({
        index: cp.index,
        x: cp.x,
        y: cp.y,
        width: cp.width,
        height: cp.height,
        redScore: 0,
        blueScore: 0,
        winner: null,
        resetTimer: 0,
        surface: cp.surface,
        formatLabel: cp.formatLabel,
        walled: cp.walled,
        goalH: cp.goalH,
        nameAr: cp.nameAr,
        nameEn: cp.nameEn,
      });
      balls.push({
        id: `stadium_ball_${cp.index}`,
        x: cp.x + cp.width / 2,
        y: cp.y + cp.height / 2,
        vx: 0,
        vy: 0,
        radius: 13,
        spin: 0,
        lastTouchId: null,
        lastTouchTeam: null,
        squash: 0,
        stadiumIndex: cp.index,
      });
      // For walled/cage pitches, add sturdy perimeter walls with wide top/bottom entry gates
      if (cp.walled) {
        const t = 10;
        const gateW = 76;
        const sideW = Math.max(24, (cp.width - gateW) / 2);
        // Top wall split by entry gate
        solidRects.push({ x: cp.x - t, y: cp.y - t, w: sideW + t, h: t });
        solidRects.push({ x: cp.x + sideW + gateW, y: cp.y - t, w: sideW + t, h: t });
        // Bottom wall split by entry gate
        solidRects.push({ x: cp.x - t, y: cp.y + cp.height, w: sideW + t, h: t });
        solidRects.push({ x: cp.x + sideW + gateW, y: cp.y + cp.height, w: sideW + t, h: t });
      }
    }

    return {
      world: {
        width: CITY_WIDTH,
        height: CITY_HEIGHT,
        isVoidWorld: false,
        solidRects,
      },
      blocks,
      beds,
      generators,
      chests,
      stadiums,
      balls,
    };
  }

  if (mode === 'BALL_TAG') {
    const world: WorldConfig = {
      width: 1120,
      height: 860,
      isVoidWorld: false,
      waitBox: { x: 1120 / 2 - 240, y: 860 / 2 - 240, w: 480, h: 480 },
    };
    balls.push(
      {
        id: 'tag_ball_1',
        x: 255,
        y: 430,
        vx: 0,
        vy: 0,
        radius: 14,
        spin: 0,
        lastTouchId: null,
        lastTouchTeam: null,
        squash: 0,
      },
      {
        id: 'tag_ball_2',
        x: 865,
        y: 430,
        vx: 0,
        vy: 0,
        radius: 14,
        spin: 0,
        lastTouchId: null,
        lastTouchTeam: null,
        squash: 0,
      }
    );
    return { world, blocks, beds, generators, chests, stadiums, balls };
  }

  if (mode === 'BRAIN_QUIZ') {
    return {
      world: {
        width: 960,
        height: 700,
        isVoidWorld: false,
        waitBox: { x: 960 / 2 - 240, y: 700 / 2 - 240, w: 480, h: 480 },
      },
      blocks,
      beds,
      generators,
      chests,
      stadiums,
      balls,
    };
  }

  if (mode === 'PY_BASKET') {
    const world: WorldConfig = {
      width: 1400,
      height: 880,
      isVoidWorld: false,
      basketballCourtBounds: {
        x: 100,
        y: 100,
        w: 1200,
        h: 680,
      },
      waitBox: {
        x: 1400 / 2 - 240,
        y: 880 / 2 - 240,
        w: 480,
        h: 480,
      },
    };
    balls.push({
      id: 'py_basket_ball',
      x: 700,
      y: 440,
      vx: 0,
      vy: 0,
      radius: 14,
      spin: 0,
      lastTouchId: null,
      lastTouchTeam: null,
      squash: 0,
    });
    return { world, blocks, beds, generators, chests, stadiums, balls };
  }

  if (mode === 'ROCKET_GHALABA') {
    const pitchW = 1240;
    const pitchH = 680;
    const padX = 140;
    const padY = 120;
    const world: WorldConfig = {
      width: pitchW + padX * 2,
      height: pitchH + padY * 2,
      isVoidWorld: false,
      pitchBounds: {
        x: padX,
        y: padY,
        w: pitchW,
        h: pitchH,
        goalH: 220,
      },
      waitBox: {
        x: (pitchW + padX * 2) / 2 - 240,
        y: (pitchH + padY * 2) / 2 - 240,
        w: 480,
        h: 480,
      },
    };
    balls.push({
      id: 'rocket_ball',
      x: world.width / 2,
      y: world.height / 2,
      vx: 0,
      vy: 0,
      radius: 26,
      spin: 0,
      lastTouchId: null,
      lastTouchTeam: null,
      squash: 0,
    });
    return { world, blocks, beds, generators, chests, stadiums, balls };
  }

  if (mode === 'AHLAM_ALASR') {
    const w = 1440;
    const h = 960;
    const world: WorldConfig = {
      width: w,
      height: h,
      isVoidWorld: false,
      solidRects: [
        // Central floating couch/block cover
        { x: 650, y: 430, w: 140, h: 100 },
        // Four dream-arena L/wall pillars
        { x: 320, y: 240, w: 110, h: 48 },
        { x: 1010, y: 240, w: 110, h: 48 },
        { x: 320, y: 672, w: 110, h: 48 },
        { x: 1010, y: 672, w: 110, h: 48 },
        // Mid side bunkers
        { x: 340, y: 430, w: 54, h: 100 },
        { x: 1046, y: 430, w: 54, h: 100 },
        // Top/bottom small blocks
        { x: 684, y: 220, w: 72, h: 52 },
        { x: 684, y: 688, w: 72, h: 52 },
      ],
      waitBox: {
        x: w / 2 - 220,
        y: h / 2 - 200,
        w: 440,
        h: 400,
      },
    };
    return { world, blocks, beds, generators, chests, stadiums, balls };
  }

  if (mode === 'SHROOM_RUSH') {
    const w = 1360;
    const h = 900;
    const world: WorldConfig = {
      width: w,
      height: h,
      isVoidWorld: false,
      solidRects: [
        // Four scenic giant mushroom stump pillars providing bounce & weaving cover
        { x: 340, y: 240, w: 64, h: 64 },
        { x: w - 404, y: 240, w: 64, h: 64 },
        { x: 340, y: h - 304, w: 64, h: 64 },
        { x: w - 404, y: h - 304, w: 64, h: 64 },
      ],
      waitBox: { x: w / 2 - 220, y: h / 2 - 200, w: 440, h: 400 },
    };
    return { world, blocks, beds, generators, chests, stadiums, balls };
  }

  if (mode === 'HOT_POTATO_SPORE') {
    const w = 1280;
    const h = 860;
    const world: WorldConfig = {
      width: w,
      height: h,
      isVoidWorld: false,
      solidRects: [
        // Central mossy log & flanking mushroom cap bumpers for juicy chases
        { x: w / 2 - 64, y: h / 2 - 24, w: 128, h: 48 },
        { x: 280, y: 220, w: 56, h: 56 },
        { x: w - 336, y: 220, w: 56, h: 56 },
        { x: 280, y: h - 276, w: 56, h: 56 },
        { x: w - 336, y: h - 276, w: 56, h: 56 },
      ],
      waitBox: { x: w / 2 - 220, y: h / 2 - 200, w: 440, h: 400 },
    };
    return { world, blocks, beds, generators, chests, stadiums, balls };
  }

  if (mode === 'LOGO_BATTLE') {
    const w = 1160;
    const h = 760;
    const world: WorldConfig = {
      width: w,
      height: h,
      isVoidWorld: false,
      waitBox: { x: w / 2 - 220, y: h / 2 - 190, w: 440, h: 380 },
    };
    return { world, blocks, beds, generators, chests, stadiums, balls };
  }

  if (mode.startsWith('ONE_NET')) {
    const world: WorldConfig = {
      width: 1040,
      height: 820,
      isVoidWorld: false,
      oneNetGoal: {
        x: 1040 / 2 - 120,
        y: 64,
        w: 240,
        h: 48,
      },
      waitBox: { x: 1040 / 2 - 240, y: 820 / 2 - 240, w: 480, h: 480 },
    };
    balls.push({
      id: 'main_ball',
      x: 520,
      y: 420,
      vx: 0,
      vy: 0,
      radius: 14,
      spin: 0,
      lastTouchId: null,
      lastTouchTeam: null,
      squash: 0,
    });
    return { world, blocks, beds, generators, chests, stadiums, balls };
  }

  if (mode === 'DUEL_BRIDGE_1V1') {
    const w = 1280;
    const h = 720;
    // Left Red Island (x tiles 2..9, y tiles 7..15)
    addIslandRect(6, 11, 4, 4, 'wool_red');
    // Right Blue Island (x tiles 30..37, y tiles 7..15)
    addIslandRect(33, 11, 4, 4, 'wool_blue');
    // Connecting bridge (x tiles 10..29, y tiles 10..12)
    for (let gx = 10; gx <= 29; gx++) {
      for (let gy = 10; gy <= 12; gy++) {
        blocks.set(blockKey(gx, gy), {
          gx,
          gy,
          kind: 'oak',
          breakable: true,
          hp: 2,
        });
      }
    }
    return {
      world: {
        width: w,
        height: h,
        isVoidWorld: true,
        bridgePortals: {
          red: { x: 140, y: 360, r: 28 },
          blue: { x: 1140, y: 360, r: 28 },
        },
      },
      blocks,
      beds,
      generators,
      chests,
      stadiums,
      balls,
    };
  }

  if (mode.startsWith('BEDWARS') || mode === 'DUEL_BEDWARS_1V1') {
    const w = 1280;
    const h = 1280;
    const cxT = 20;
    const cyT = 20;
    const offset = 13;
    const is1v1 = mode === 'DUEL_BEDWARS_1V1';
    const teams: TeamId[] = is1v1 ? ['red', 'blue'] : ['red', 'blue', 'green', 'yellow'];

    // Center Mid Island with diamond generator
    addIslandRect(cxT, cyT, 4, 4, 'stone');
    generators.push({
      id: 'gen_mid_diamond',
      x: cxT * TILE_SIZE + TILE_SIZE / 2,
      y: cyT * TILE_SIZE + TILE_SIZE / 2,
      kind: 'diamond',
      timer: 0,
      interval: 5.5,
      stored: 1,
      maxStored: 6,
    });

    const shopPositions: { team: TeamId; x: number; y: number }[] = [];

    for (const team of teams) {
      let ix = cxT;
      let iy = cyT;
      if (team === 'red') ix -= offset;
      if (team === 'blue') ix += offset;
      if (team === 'green') iy -= offset;
      if (team === 'yellow') iy += offset;

      addIslandRect(ix, iy, 3, 3, 'oak');

      // Place Team Bed
      const bedGx = ix + (team === 'red' ? -2 : team === 'blue' ? 2 : 0);
      const bedGy = iy + (team === 'green' ? -2 : team === 'yellow' ? 2 : 0);
      beds.push({
        team,
        gx: bedGx,
        gy: bedGy,
        alive: true,
        color: TEAM_COLORS[team],
      });

      // Island Iron/Gold Generator
      const genGx = ix + (team === 'red' ? -1 : team === 'blue' ? 1 : -1);
      const genGy = iy + (team === 'green' ? -1 : team === 'yellow' ? 1 : 1);
      generators.push({
        id: `gen_iron_${team}`,
        x: genGx * TILE_SIZE + TILE_SIZE / 2,
        y: genGy * TILE_SIZE + TILE_SIZE / 2,
        kind: 'iron',
        timer: 0,
        interval: 1.25,
        stored: 6,
        maxStored: 24,
      });
      generators.push({
        id: `gen_gold_${team}`,
        x: (genGx + 1) * TILE_SIZE + TILE_SIZE / 2,
        y: genGy * TILE_SIZE + TILE_SIZE / 2,
        kind: 'gold',
        timer: 0,
        interval: 3.8,
        stored: 2,
        maxStored: 12,
      });

      // Villager Shop spot on island
      const shopGx = ix + (team === 'red' ? 1 : team === 'blue' ? -1 : 1);
      const shopGy = iy + (team === 'green' ? 1 : team === 'yellow' ? -1 : -2);
      shopPositions.push({
        team,
        x: shopGx * TILE_SIZE + TILE_SIZE / 2,
        y: shopGy * TILE_SIZE + TILE_SIZE / 2,
      });
    }

    return {
      world: {
        width: w,
        height: h,
        isVoidWorld: true,
        shopPositions,
      },
      blocks,
      beds,
      generators,
      chests,
      stadiums,
      balls,
    };
  }

  if (mode.startsWith('SKYWARS') || mode === 'DUEL_SKYWARS_1V1') {
    const w = 1280;
    const h = 1280;
    const cxT = 20;
    const cyT = 20;
    const is1v1 = mode === 'DUEL_SKYWARS_1V1';
    const teams: TeamId[] = is1v1 ? ['red', 'blue'] : ['red', 'blue', 'green', 'yellow'];

    // Center Mid Island with 4 rich chests + stepping-stone sub-islands for fast action
    addIslandRect(cxT, cyT, 4, 4, 'stone');
    chests.push(
      { id: 'chest_mid_1', x: (cxT - 2) * TILE_SIZE + 16, y: (cyT - 1) * TILE_SIZE + 16, opened: false, isMid: true },
      { id: 'chest_mid_2', x: (cxT + 2) * TILE_SIZE + 16, y: (cyT + 1) * TILE_SIZE + 16, opened: false, isMid: true },
      { id: 'chest_mid_3', x: (cxT + 1) * TILE_SIZE + 16, y: (cyT - 2) * TILE_SIZE + 16, opened: false, isMid: true },
      { id: 'chest_mid_4', x: (cxT - 1) * TILE_SIZE + 16, y: (cyT + 2) * TILE_SIZE + 16, opened: false, isMid: true }
    );

    // 4 small stone mini-islands between spawn islands and mid
    const stepCoords: [number, number][] = is1v1
      ? [
          [cxT - 6, cyT],
          [cxT + 6, cyT],
        ]
      : [
          [cxT - 7, cyT - 2],
          [cxT + 7, cyT + 2],
          [cxT + 2, cyT - 7],
          [cxT - 2, cyT + 7],
        ];
    for (const [sx, sy] of stepCoords) {
      addIslandRect(sx, sy, 1, 1, 'stone');
    }

    for (const team of teams) {
      let ix = cxT;
      let iy = cyT;
      if (is1v1) {
        ix = team === 'red' ? cxT - 12 : cxT + 12;
      } else {
        if (team === 'red') {
          ix = cxT - 12;
          iy = cyT - 3;
        } else if (team === 'blue') {
          ix = cxT + 12;
          iy = cyT + 3;
        } else if (team === 'green') {
          ix = cxT + 3;
          iy = cyT - 12;
        } else if (team === 'yellow') {
          ix = cxT - 3;
          iy = cyT + 12;
        }
      }
      addIslandRect(ix, iy, 3, 3, 'grass');
      chests.push(
        {
          id: `chest_${team}_1`,
          x: (ix - 1) * TILE_SIZE + 16,
          y: (iy - 2) * TILE_SIZE + 16,
          opened: false,
          isMid: false,
        },
        {
          id: `chest_${team}_2`,
          x: (ix + 2) * TILE_SIZE + 16,
          y: (iy + 1) * TILE_SIZE + 16,
          opened: false,
          isMid: false,
        }
      );
    }

    return {
      world: {
        width: w,
        height: h,
        isVoidWorld: true,
      },
      blocks,
      beds,
      generators,
      chests,
      stadiums,
      balls,
    };
  }

  // Default: Classic Soccer & Soccer Duels (1v1, 2v2, 3v3, 6v6)
  const pitchW = 1120;
  const pitchH = 660;
  const padX = 140;
  const padY = 120;
  const world: WorldConfig = {
    width: pitchW + padX * 2,
    height: pitchH + padY * 2,
    isVoidWorld: false,
    pitchBounds: {
      x: padX,
      y: padY,
      w: pitchW,
      h: pitchH,
      goalH: 180,
    },
    waitBox:
      mode === 'SOCCER'
        ? { x: (pitchW + padX * 2) / 2 - 240, y: (pitchH + padY * 2) / 2 - 240, w: 480, h: 480 }
        : undefined,
  };
  balls.push({
    id: 'main_ball',
    x: world.width / 2,
    y: world.height / 2,
    vx: 0,
    vy: 0,
    radius: 14,
    spin: 0,
    lastTouchId: null,
    lastTouchTeam: null,
    squash: 0,
  });

  return { world, blocks, beds, generators, chests, stadiums, balls };
}
