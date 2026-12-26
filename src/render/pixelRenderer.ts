import {
  CHEER_FLAG_BY_ID,
  DEFAULT_CHEER_FLAG_ID,
  drawCheerFlagToCanvas,
} from '../engine/cheerFlags';
import { EMOTE_BY_ID } from '../engine/emotes';
import { GameSimulation } from '../engine/gameSimulation';
import { KIT_BY_ID, resolveKitPixelColor } from '../engine/kits';
import {
  PYARENA_GATES,
  PY_REF_KITS,
  PY_REF_KIT_BY_ID,
  resolvePyArenaKitPixel,
} from '../engine/pyArenaUtils';
import { sampleReplayFrame } from '../engine/replayRecorder';
import { LOBBY_NPCS, TEAM_COLORS, TILE_SIZE } from '../engine/worldBuilders';
import {
  CITY_BUILDINGS,
  CITY_CARS,
  CITY_NPCS,
  CITY_PITCHES,
  CITY_TREES,
} from '../engine/sportsCityData';
import {
  CheerFlagId,
  EmoteId,
  GoalReplayClip,
  HairStyleId,
  HatId,
  KitId,
  LobbyNpc,
  PyArenaKitPattern,
  PyRefKitColorId,
  ReplayPlayerFrame,
} from '../types/game';

export interface CameraState {
  x: number;
  y: number;
}

/** Deterministic integer hash for crisp non-flickering pixel tile variation */
function tileHash(x: number, y: number, salt = 0): number {
  let n = (x * 374761393 + y * 668265263 + salt * 1442695041) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

const SHIFT_HEX_CACHE = new Map<string, string>();

/** Adjust a #RRGGBB hex color by delta (-255..255) for pixel shading & highlights (memoized) */
function shiftHex(hex: string, delta: number): string {
  const key = `${hex}|${delta}`;
  const hit = SHIFT_HEX_CACHE.get(key);
  if (hit !== undefined) return hit;
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  const r = Math.max(0, Math.min(255, parseInt(hex.slice(1, 3), 16) + delta));
  const g = Math.max(0, Math.min(255, parseInt(hex.slice(3, 5), 16) + delta));
  const b = Math.max(0, Math.min(255, parseInt(hex.slice(5, 7), 16) + delta));
  const out = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b
    .toString(16)
    .padStart(2, '0')}`;
  if (SHIFT_HEX_CACHE.size > 2048) SHIFT_HEX_CACHE.clear();
  SHIFT_HEX_CACHE.set(key, out);
  return out;
}

const CHAR_SPRITE_CACHE = new Map<string, { canvas: HTMLCanvasElement; ax: number; ay: number }>();
const NAMETAG_CACHE = new Map<string, { canvas: HTMLCanvasElement; w: number; h: number }>();
const EMOTE_BUBBLE_CACHE = new Map<EmoteId, { canvas: HTMLCanvasElement; w: number; h: number }>();
const FLAG_SPRITE_CACHE = new Map<string, HTMLCanvasElement>();
const CHEER_FLAG_SPRITE_CACHE = new Map<CheerFlagId, HTMLCanvasElement>();
let FONTS_READY_VERSION = 0;

if (typeof document !== 'undefined' && document.fonts?.load) {
  Promise.allSettled([
    document.fonts.load('400 12px "Unbounded"'),
    document.fonts.load('700 12px "Unbounded"'),
    document.fonts.load('400 12px "Thmanyah Sans"'),
    document.fonts.load('700 12px "Thmanyah Sans"'),
    document.fonts.ready,
  ])
    .then(() => {
      NAMETAG_CACHE.clear();
      EMOTE_BUBBLE_CACHE.clear();
      NPC_COUNT_CACHE.clear();
      FONTS_READY_VERSION += 1;
    })
    .catch(() => {});
}

type ArabFlagId =
  | 'SA'
  | 'AE'
  | 'KW'
  | 'QA'
  | 'BH'
  | 'OM'
  | 'YE'
  | 'EG'
  | 'JO'
  | 'IQ'
  | 'MA'
  | 'PS'
  | 'DZ'
  | 'TN'
  | 'SY'
  | 'LB'
  | 'SD'
  | 'LY'
  | 'MR'
  | 'SO'
  | 'DJ'
  | 'KM';

interface MonumentFlagSlot {
  id: ArabFlagId;
  x: number;
  y: number;
  poleH: number;
  dir: 1 | -1;
  w: number;
  h: number;
  phase: number;
}

const MONUMENT_FLAGS: MonumentFlagSlot[] = [
  // Center Royal Peak — Saudi Arabia
  { id: 'SA', x: 786, y: 174, poleH: 36, dir: 1, w: 28, h: 16, phase: 0.0 },
  // Upper Arch (Left 3 + Right 3)
  { id: 'OM', x: 624, y: 184, poleH: 28, dir: -1, w: 22, h: 14, phase: 0.4 },
  { id: 'QA', x: 674, y: 184, poleH: 29, dir: -1, w: 22, h: 14, phase: 0.9 },
  { id: 'AE', x: 724, y: 182, poleH: 30, dir: -1, w: 22, h: 14, phase: 1.4 },
  { id: 'KW', x: 876, y: 182, poleH: 30, dir: 1, w: 22, h: 14, phase: 1.9 },
  { id: 'BH', x: 926, y: 184, poleH: 29, dir: 1, w: 22, h: 14, phase: 2.4 },
  { id: 'YE', x: 976, y: 184, poleH: 28, dir: 1, w: 22, h: 14, phase: 2.9 },
  // Upper-Side Wings (Left 2 + Right 2)
  { id: 'JO', x: 540, y: 198, poleH: 28, dir: -1, w: 22, h: 14, phase: 0.6 },
  { id: 'EG', x: 574, y: 198, poleH: 28, dir: -1, w: 22, h: 14, phase: 1.2 },
  { id: 'IQ', x: 1026, y: 198, poleH: 28, dir: 1, w: 22, h: 14, phase: 1.7 },
  { id: 'PS', x: 1060, y: 198, poleH: 28, dir: 1, w: 22, h: 14, phase: 2.2 },
  // Mid-Side Wings (Left 3 + Right 3)
  { id: 'SD', x: 486, y: 230, poleH: 28, dir: -1, w: 22, h: 14, phase: 1.0 },
  { id: 'LB', x: 524, y: 230, poleH: 28, dir: -1, w: 22, h: 14, phase: 1.8 },
  { id: 'SY', x: 562, y: 230, poleH: 28, dir: -1, w: 22, h: 14, phase: 2.5 },
  { id: 'MA', x: 1038, y: 230, poleH: 28, dir: 1, w: 22, h: 14, phase: 1.3 },
  { id: 'DZ', x: 1076, y: 230, poleH: 28, dir: 1, w: 22, h: 14, phase: 2.0 },
  { id: 'TN', x: 1114, y: 230, poleH: 28, dir: 1, w: 22, h: 14, phase: 2.7 },
  // Lower Courtyard Wings (Left 3 + Right 2 -> total 22 Arab League nations)
  { id: 'LY', x: 476, y: 264, poleH: 28, dir: -1, w: 22, h: 14, phase: 0.8 },
  { id: 'MR', x: 522, y: 264, poleH: 28, dir: -1, w: 22, h: 14, phase: 1.6 },
  { id: 'KM', x: 568, y: 266, poleH: 28, dir: -1, w: 22, h: 14, phase: 3.1 },
  { id: 'SO', x: 1036, y: 266, poleH: 28, dir: 1, w: 22, h: 14, phase: 2.8 },
  { id: 'DJ', x: 1094, y: 264, poleH: 28, dir: 1, w: 22, h: 14, phase: 3.5 },
];

function getOrBuildArabFlag(id: ArabFlagId, dir: 1 | -1, w: number, h: number): HTMLCanvasElement {
  const key = `${id}|${dir}|${w}|${h}`;
  const cached = FLAG_SPRITE_CACHE.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Outline & inner area helpers (hoist-relative: hx=0 sits right against flagpole)
  const px = (hx: number, y: number, rw: number, rh: number, col: string) => {
    const rx = dir === 1 ? hx : w - hx - rw;
    ctx.fillStyle = col;
    ctx.fillRect(rx, y, rw, rh);
  };

  // Crisp pixel black frame around flag cloth
  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, 0, w, h);

  const iw = w - 2;
  const ih = h - 2; // 12px for standard, 14px for Saudi

  const tri = (col: string, maxDepth: number) => {
    for (let y = 0; y < ih; y++) {
      const dist = Math.min(y, ih - 1 - y);
      const span = Math.max(1, Math.round(((dist + 1) / (ih / 2)) * maxDepth));
      px(1, 1 + y, span, 1, col);
    }
  };

  if (id === 'SA') {
    px(1, 1, iw, ih, '#15803d');
    px(1, 1, iw, 2, '#16a34a');
    px(1, ih - 1, iw, 2, '#14532d');
    // White Arabic Shahada stylized pixel calligraphy + white sword underneath
    px(5, 4, 18, 1, '#ffffff');
    px(6, 5, 2, 2, '#ffffff');
    px(10, 5, 3, 2, '#ffffff');
    px(15, 5, 2, 2, '#ffffff');
    px(19, 5, 3, 2, '#ffffff');
    px(5, 7, 17, 1, '#f8fafc');
    px(6, 11, 16, 1, '#ffffff');
    px(7, 10, 12, 1, '#e2e8f0');
    px(20, 10, 1, 3, '#ffffff');
  } else if (id === 'AE') {
    px(7, 1, iw - 6, 4, '#15803d');
    px(7, 5, iw - 6, 4, '#f8fafc');
    px(7, 9, iw - 6, 4, '#111827');
    px(1, 1, 6, ih, '#dc2626');
  } else if (id === 'KW') {
    px(1, 1, iw, 4, '#15803d');
    px(1, 5, iw, 4, '#f8fafc');
    px(1, 9, iw, 4, '#dc2626');
    for (let y = 0; y < ih; y++) {
      const edge = Math.min(y, ih - 1 - y);
      const span = Math.min(7, 3 + edge);
      px(1, 1 + y, span, 1, '#111827');
    }
  } else if (id === 'QA' || id === 'BH') {
    px(1, 1, iw, ih, id === 'QA' ? '#7f1d1d' : '#dc2626');
    px(1, 1, 6, ih, '#f8fafc');
    for (let y = 1; y < ih; y += 3) {
      px(7, 1 + y, 2, 1, '#f8fafc');
    }
  } else if (id === 'OM') {
    px(7, 1, iw - 6, 4, '#f8fafc');
    px(7, 5, iw - 6, 4, '#dc2626');
    px(7, 9, iw - 6, 4, '#15803d');
    px(1, 1, 6, ih, '#dc2626');
    px(2, 3, 3, 3, '#f8fafc');
    px(3, 4, 1, 1, '#dc2626');
  } else if (id === 'YE') {
    px(1, 1, iw, 4, '#dc2626');
    px(1, 5, iw, 4, '#f8fafc');
    px(1, 9, iw, 4, '#111827');
  } else if (id === 'EG') {
    px(1, 1, iw, 4, '#dc2626');
    px(1, 5, iw, 4, '#f8fafc');
    px(1, 9, iw, 4, '#111827');
    px(9, 5, 4, 4, '#ca8a04');
    px(10, 6, 2, 2, '#fde047');
  } else if (id === 'IQ') {
    px(1, 1, iw, 4, '#dc2626');
    px(1, 5, iw, 4, '#f8fafc');
    px(1, 9, iw, 4, '#111827');
    px(6, 6, 2, 2, '#15803d');
    px(9, 6, 3, 2, '#15803d');
    px(13, 6, 3, 2, '#15803d');
  } else if (id === 'SY') {
    px(1, 1, iw, 4, '#15803d');
    px(1, 5, iw, 4, '#f8fafc');
    px(1, 9, iw, 4, '#111827');
    px(5, 6, 2, 2, '#dc2626');
    px(10, 6, 2, 2, '#dc2626');
    px(15, 6, 2, 2, '#dc2626');
  } else if (id === 'LB') {
    px(1, 1, iw, 3, '#dc2626');
    px(1, 4, iw, 6, '#f8fafc');
    px(1, 10, iw, 3, '#dc2626');
    // Green Cedar Tree in center
    px(10, 4, 2, 1, '#15803d');
    px(9, 5, 4, 2, '#15803d');
    px(8, 7, 6, 2, '#15803d');
    px(10, 9, 2, 1, '#78350f');
  } else if (id === 'SD') {
    px(1, 1, iw, 4, '#dc2626');
    px(1, 5, iw, 4, '#f8fafc');
    px(1, 9, iw, 4, '#111827');
    tri('#15803d', 8);
  } else if (id === 'JO') {
    px(1, 1, iw, 4, '#111827');
    px(1, 5, iw, 4, '#f8fafc');
    px(1, 9, iw, 4, '#15803d');
    tri('#dc2626', 8);
    px(3, 6, 2, 2, '#ffffff');
  } else if (id === 'PS') {
    px(1, 1, iw, 4, '#111827');
    px(1, 5, iw, 4, '#f8fafc');
    px(1, 9, iw, 4, '#15803d');
    tri('#dc2626', 8);
  } else if (id === 'MA') {
    px(1, 1, iw, ih, '#b91c1c');
    px(10, 4, 2, 6, '#15803d');
    px(8, 6, 6, 2, '#15803d');
    px(9, 5, 4, 4, '#22c55e');
    px(10, 6, 2, 2, '#b91c1c');
  } else if (id === 'DZ') {
    px(1, 1, iw / 2, ih, '#15803d');
    px(1 + iw / 2, 1, iw / 2, ih, '#f8fafc');
    px(9, 4, 4, 6, '#dc2626');
    px(11, 5, 3, 4, '#f8fafc');
    px(12, 6, 2, 2, '#dc2626');
  } else if (id === 'TN') {
    px(1, 1, iw, ih, '#dc2626');
    px(8, 4, 6, 6, '#ffffff');
    px(9, 5, 3, 4, '#dc2626');
    px(11, 6, 2, 2, '#ffffff');
    px(12, 6, 1, 2, '#dc2626');
  } else if (id === 'LY') {
    px(1, 1, iw, 3, '#dc2626');
    px(1, 4, iw, 6, '#111827');
    px(1, 10, iw, 3, '#15803d');
    px(9, 5, 3, 4, '#ffffff');
    px(10, 6, 2, 2, '#111827');
    px(12, 6, 2, 2, '#ffffff');
  } else if (id === 'MR') {
    px(1, 1, iw, 2, '#dc2626');
    px(1, 3, iw, 8, '#15803d');
    px(1, 11, iw, 2, '#dc2626');
    px(8, 7, 6, 2, '#facc15');
    px(9, 6, 4, 1, '#facc15');
    px(10, 4, 2, 2, '#facc15');
  } else if (id === 'SO') {
    px(1, 1, iw, ih, '#38bdf8');
    px(10, 4, 2, 6, '#ffffff');
    px(8, 6, 6, 2, '#ffffff');
    px(9, 5, 4, 4, '#ffffff');
  } else if (id === 'DJ') {
    px(1, 1, iw, 6, '#38bdf8');
    px(1, 7, iw, 6, '#15803d');
    tri('#f8fafc', 8);
    px(2, 6, 2, 2, '#dc2626');
  } else if (id === 'KM') {
    px(1, 1, iw, 3, '#facc15');
    px(1, 4, iw, 3, '#f8fafc');
    px(1, 7, iw, 3, '#dc2626');
    px(1, 10, iw, 3, '#2563eb');
    tri('#15803d', 8);
    px(2, 5, 2, 4, '#ffffff');
    px(3, 6, 2, 2, '#15803d');
  }

  FLAG_SPRITE_CACHE.set(key, c);
  return c;
}

function getOrBuildCheerFlagSprite(flagId: CheerFlagId): HTMLCanvasElement {
  const safeId: CheerFlagId = CHEER_FLAG_BY_ID[flagId] ? flagId : DEFAULT_CHEER_FLAG_ID;
  const hit = CHEER_FLAG_SPRITE_CACHE.get(safeId);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = 28;
  canvas.height = 18;
  const c = canvas.getContext('2d');
  if (c) {
    c.imageSmoothingEnabled = false;
    drawCheerFlagToCanvas(c, safeId, 28, 18);
  }
  CHEER_FLAG_SPRITE_CACHE.set(safeId, canvas);
  return canvas;
}

function drawSquarePixelHand(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  p: number,
  handColor: string
): void {
  const outer = 3 * p;
  const inner = 2 * p;
  const rx = Math.round(hx - outer / 2);
  const ry = Math.round(hy - outer / 2);
  const pad = Math.floor((outer - inner) / 2);
  ctx.fillStyle = '#090b10';
  ctx.fillRect(rx, ry, outer, outer);
  ctx.fillStyle = handColor;
  ctx.fillRect(rx + pad, ry + pad, inner, inner);
}

function getOrBuildEmoteBubble(
  emoteId: EmoteId
): { canvas: HTMLCanvasElement; w: number; h: number } | null {
  const hit = EMOTE_BUBBLE_CACHE.get(emoteId);
  if (hit) return hit;
  const def = EMOTE_BY_ID[emoteId];
  if (!def) return null;

  const font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
  const measure = document.createElement('canvas').getContext('2d');
  if (!measure) return null;
  measure.font = font;
  const textW = Math.ceil(measure.measureText(def.shortText).width);

  const iconSize = 16; // 8x8 * 2px
  const padX = 6;
  const gap = 5;
  const boxW = padX * 2 + iconSize + gap + textW;
  const boxH = 22;
  const tailH = 5;

  const canvas = document.createElement('canvas');
  canvas.width = boxW + 4;
  canvas.height = boxH + tailH + 2;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.imageSmoothingEnabled = false;

  // Outer pixel frame
  c.fillStyle = '#090b10';
  c.fillRect(0, 0, boxW + 4, boxH + 4);
  // Colored inner pixel border
  c.fillStyle = def.color;
  c.fillRect(2, 2, boxW, boxH);
  // Dark card background
  c.fillStyle = '#111622';
  c.fillRect(4, 4, boxW - 4, boxH - 4);

  // Downward pixel speech tail
  const tx = Math.round((boxW + 4) / 2);
  c.fillStyle = '#090b10';
  c.fillRect(tx - 4, boxH + 2, 8, 2);
  c.fillRect(tx - 2, boxH + 4, 4, 2);
  c.fillStyle = def.color;
  c.fillRect(tx - 2, boxH + 2, 4, 2);

  // Crisp 8x8 pixel icon (2x2 per cell)
  const ix = 2 + padX;
  const iy = 5;
  for (let row = 0; row < def.bitmap.length; row++) {
    const line = def.bitmap[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === '.') continue;
      c.fillStyle = ch === '1' ? def.color : ch === '2' ? def.accentColor : '#090b10';
      c.fillRect(ix + col * 2, iy + row * 2, 2, 2);
    }
  }

  // Label text
  c.font = font;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillStyle = '#090b10';
  c.fillText(def.shortText, ix + iconSize + gap + 1, 2 + boxH / 2 + 1);
  c.fillStyle = '#ffffff';
  c.fillText(def.shortText, ix + iconSize + gap, 2 + boxH / 2);

  const entry = { canvas, w: canvas.width, h: canvas.height };
  EMOTE_BUBBLE_CACHE.set(emoteId, entry);
  return entry;
}

function getOrBuildNametag(
  s: number,
  name: string,
  number: number,
  isHuman: boolean,
  hideNumber: boolean,
  tagPrefix: string | undefined,
  rankId?: string,
  rankLabel?: string,
  rankColors?: string[]
): { canvas: HTMLCanvasElement; w: number; h: number } {
  const cleanRankLabel = rankLabel ? rankLabel.trim() : '';
  const colorsList = Array.isArray(rankColors) && rankColors.length > 0 ? rankColors : ['#94a3b8'];
  const colorsKey = colorsList.join(',');
  const key = `${s}|${name}|${number}|${isHuman ? 1 : 0}|${hideNumber ? 1 : 0}|${tagPrefix || ''}|${rankId || ''}|${cleanRankLabel}|${colorsKey}`;
  const cached = NAMETAG_CACHE.get(key);
  if (cached) return cached;

  const showNum = !hideNumber && number > 0;
  const hasRank = cleanRankLabel.length > 0;
  const rankText = hasRank ? `[${cleanRankLabel}]` : '';
  const nameText = tagPrefix ? `${tagPrefix} ${name}` : name;
  const numText = showNum ? `#${number}` : '';

  const boxH = Math.round(14 * s);
  const c = document.createElement('canvas');
  const mctx = c.getContext('2d')!;
  const rankFont = `700 ${Math.round(10 * s)}px "Unbounded", "Thmanyah Sans", sans-serif`;
  const nameFont = `700 ${Math.round(11 * s)}px "Unbounded", "Thmanyah Sans", sans-serif`;
  const numFont = `700 ${Math.round(10 * s)}px "Unbounded", "Thmanyah Sans", "JetBrains Mono", sans-serif`;

  mctx.font = rankFont;
  const rankW = hasRank ? Math.ceil(mctx.measureText(rankText).width) : 0;
  mctx.font = nameFont;
  const nameW = Math.ceil(mctx.measureText(nameText).width);
  mctx.font = numFont;
  const numW = showNum ? Math.ceil(mctx.measureText(numText).width) : 0;

  const rankGap = hasRank ? 4 : 0;
  const gap = showNum ? 5 : 0;
  const boxW = rankW + rankGap + nameW + gap + numW + 10;
  c.width = boxW + 2;
  c.height = boxH + 2;

  const octx = c.getContext('2d')!;
  octx.imageSmoothingEnabled = false;
  octx.fillStyle = '#090b10';
  octx.fillRect(0, 0, boxW + 2, boxH + 2);
  octx.fillStyle = '#101520';
  octx.fillRect(1, 1, boxW, boxH);

  const midY = Math.round((boxH + 2) / 2);
  octx.textAlign = 'left';
  octx.textBaseline = 'middle';

  let cursorX = 6;
  if (hasRank) {
    octx.font = rankFont;
    if (rankId === 'youtuber_plus' && cleanRankLabel.endsWith('+')) {
      const leftPart = `[${cleanRankLabel.slice(0, -1)}`;
      const plusPart = '+';
      const rightPart = ']';
      const leftW = Math.ceil(octx.measureText(leftPart).width);
      const plusW = Math.ceil(octx.measureText(plusPart).width);

      const grad = octx.createLinearGradient(cursorX, 0, cursorX + Math.max(1, leftW), 0);
      grad.addColorStop(0, '#ef4444');
      grad.addColorStop(1, '#f8fafc');
      octx.fillStyle = grad;
      octx.fillText(leftPart, cursorX, midY);

      octx.fillStyle = '#facc15';
      octx.fillText(plusPart, cursorX + leftW, midY);

      octx.fillStyle = '#f8fafc';
      octx.fillText(rightPart, cursorX + leftW + plusW, midY);
    } else if (colorsList.length > 1) {
      const grad = octx.createLinearGradient(cursorX, 0, cursorX + Math.max(1, rankW), 0);
      for (let i = 0; i < colorsList.length; i++) {
        grad.addColorStop(i / (colorsList.length - 1), colorsList[i]);
      }
      octx.fillStyle = grad;
      octx.fillText(rankText, cursorX, midY);
    } else {
      octx.fillStyle = colorsList[0] || '#f8fafc';
      octx.fillText(rankText, cursorX, midY);
    }
    cursorX += rankW + rankGap;
  }

  octx.font = nameFont;
  octx.fillStyle = isHuman ? '#fde047' : '#f8fafc';
  octx.fillText(nameText, cursorX, midY);
  cursorX += nameW;

  if (showNum) {
    octx.font = numFont;
    octx.fillStyle = '#22c55e';
    octx.fillText(numText, cursorX + gap, midY);
  }

  if (NAMETAG_CACHE.size > 700) {
    const firstKey = NAMETAG_CACHE.keys().next().value;
    if (firstKey !== undefined) NAMETAG_CACHE.delete(firstKey);
  }
  const entry = { canvas: c, w: boxW + 2, h: boxH + 2 };
  NAMETAG_CACHE.set(key, entry);
  return entry;
}

function getOrBuildCharSprite(
  p: number,
  bodyColor: string,
  faceColor: string,
  kit: KitId,
  hat: HatId,
  hairStyle: HairStyleId,
  hairColor: string,
  hitFlash: boolean,
  shiftX: number,
  shiftY: number,
  refKit?: PyRefKitColorId | null,
  customPattern?: PyArenaKitPattern | null,
  customSecondary?: string | null,
  scarfCols?: [string, string] | null,
  fanHatCols?: [string, string] | null
): { canvas: HTMLCanvasElement; ax: number; ay: number } {
  const scarfKey = scarfCols ? `${scarfCols[0]}-${scarfCols[1]}` : '';
  const fanHatKey = fanHatCols ? `${fanHatCols[0]}-${fanHatCols[1]}` : '';
  const key = `${p}|${bodyColor}|${faceColor}|${kit}|${hat}|${hairStyle}|${hairColor}|${hitFlash ? 1 : 0}|${shiftX}|${shiftY}|${refKit || ''}|${customPattern || ''}|${customSecondary || ''}|${scarfKey}|${fanHatKey}`;
  const cached = CHAR_SPRITE_CACHE.get(key);
  if (cached) return cached;

  const gridW = 16; // -8..+8 comfortably fits brimmed hats, shemagh & hair
  const gridH = 28; // -16..+12 fits crowns/beanies down to ground shadow
  const ax = 8 * p;
  const ay = 16 * p;
  const canvas = document.createElement('canvas');
  canvas.width = gridW * p;
  canvas.height = gridH * p;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const outline = '#090b10';
  const kitDef = KIT_BY_ID[kit] || KIT_BY_ID.solid;
  const activeBody = hitFlash ? '#ffffff' : bodyColor;
  const bodyLight = hitFlash ? '#ffffff' : shiftHex(bodyColor, 26);
  const bodyDark = hitFlash ? '#e2e8f0' : shiftHex(bodyColor, -34);

  const activeFace = hitFlash ? '#ffffff' : faceColor;
  const isPureWhiteSkin = activeFace.toLowerCase() === '#ffffff';
  const faceLight = hitFlash || isPureWhiteSkin ? '#ffffff' : shiftHex(activeFace, 16);
  const faceDark = hitFlash
    ? '#e2e8f0'
    : isPureWhiteSkin
    ? '#ffffff'
    : shiftHex(activeFace, -22);

  let eyeColor = outline;
  if (!hitFlash && /^#[0-9a-fA-F]{6}$/.test(activeFace)) {
    const r = parseInt(activeFace.slice(1, 3), 16);
    const g = parseInt(activeFace.slice(3, 5), 16);
    const b = parseInt(activeFace.slice(5, 7), 16);
    if (r + g + b < 90) {
      eyeColor = '#f8fafc';
    }
  }

  const px = (gx: number, gy: number, gw: number, gh: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(ax + gx * p, ay + gy * p, gw * p, gh * p);
  };

  // 1. Stepped pixel ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.fillRect(ax - 4 * p, ay + 8 * p, 8 * p, 2 * p);
  ctx.fillRect(ax - 5 * p, ay + 9 * p, 10 * p, 1 * p);
  ctx.fillRect(ax - 3 * p, ay + 10 * p, 6 * p, 1 * p);

  // 2. Slimmer Stepped Pixel Trapezoid Body (Solid, PyArena Custom Pattern, or Club/National Kit Pattern)
  const bodyRows: [number, number][] = [
    [-2, 2],
    [-1, 3],
    [0, 3],
    [1, 3],
    [2, 4],
    [3, 4],
    [4, 4],
    [5, 5],
    [6, 5],
    [7, 5],
    [8, 5],
  ];
  const refDef = refKit ? PY_REF_KIT_BY_ID[refKit] : null;
  for (const [gy, hw] of bodyRows) {
    px(-hw, gy, hw * 2, 1, outline);
    if (gy > -2 && gy < 8) {
      const innerW = (hw - 1) * 2;
      if (refDef && !hitFlash) {
        if (gy === 7) {
          px(-(hw - 1), gy, innerW, 1, refDef.shorts);
        } else {
          px(-(hw - 1), gy, innerW, 1, refDef.body);
          if (innerW >= 4) px(-(hw - 1), gy, 1, 1, shiftHex(refDef.body, 14));
          if (innerW >= 3) px(hw - 2, gy, 1, 1, shiftHex(refDef.body, -20));
          // Crewneck collar trim + signature shoulder stripes
          if (gy === -1) {
            px(-1, gy, 2, 1, refDef.trim);
          } else if (gy === 0 || gy === 1) {
            px(-(hw - 1), gy, 1, 1, refDef.trim);
            px(hw - 2, gy, 1, 1, refDef.trim);
          }
          // Twin horizontal chest pockets (no Adidas emblem)
          if (gy === 2 && hw >= 4) {
            px(-3, 2, 1, 1, refDef.trim);
            px(2, 2, 1, 1, refDef.trim);
          } else if (gy === 3 && hw >= 4) {
            px(-3, 3, 1, 1, shiftHex(refDef.body, -24));
            px(2, 3, 1, 1, shiftHex(refDef.body, -24));
          }
        }
      } else if (customPattern && customPattern !== 'solid' && !hitFlash) {
        const secCol = customSecondary || shiftHex(bodyColor, -42);
        if (gy === 7) {
          px(-(hw - 1), gy, innerW, 1, bodyDark);
        } else {
          for (let gx = -(hw - 1); gx <= hw - 2; gx++) {
            let col = resolvePyArenaKitPixel(gx, gy, hw, bodyColor, secCol, customPattern);
            if (gx === -(hw - 1) && customPattern !== 'sleeves') col = shiftHex(col, 14);
            else if (gx === hw - 2 && customPattern !== 'sleeves') col = shiftHex(col, -20);
            px(gx, gy, 1, 1, col);
          }
        }
      } else if (hitFlash || kit === 'solid' || kitDef.pattern === 'solid') {
        px(-(hw - 1), gy, innerW, 1, activeBody);
        if (innerW >= 4) px(-(hw - 1), gy, 1, 1, bodyLight);
        if (innerW >= 3) px(hw - 2, gy, 1, 1, bodyDark);
        if (gy === 7) px(-(hw - 1), gy, innerW, 1, bodyDark);
      } else {
        for (let gx = -(hw - 1); gx <= hw - 2; gx++) {
          let col = resolveKitPixelColor(gx, gy, hw, kitDef, bodyColor);
          if (gx === -(hw - 1)) col = shiftHex(col, 16);
          else if (gx === hw - 2 || gy === 7) col = shiftHex(col, -24);
          px(gx, gy, 1, 1, col);
        }
      }
    }
  }
  // Single crisp "P" chest glyph on Adidas-2026-inspired referee shirt (no Adidas logo)
  if (refDef && !hitFlash) {
    px(-1, 2, 3, 1, refDef.letterColor);
    px(-1, 3, 1, 1, refDef.letterColor);
    px(1, 3, 1, 1, refDef.letterColor);
    px(-1, 4, 3, 1, refDef.letterColor);
    px(-1, 5, 1, 1, refDef.letterColor);
    px(-1, 6, 1, 1, refDef.letterColor);
  }

  // 3. Slimmer Stepped Pixel Circle Head
  const headRows: [number, number][] = [
    [-10, 2],
    [-9, 3],
    [-8, 4],
    [-7, 4],
    [-6, 4],
    [-5, 4],
    [-4, 4],
    [-3, 3],
    [-2, 2],
  ];
  for (const [gy, hw] of headRows) {
    px(-hw, gy, hw * 2, 1, outline);
    if (gy > -10 && gy < -2) {
      const innerW = (hw - 1) * 2;
      px(-(hw - 1), gy, innerW, 1, activeFace);
      if (gy === -9) px(-(hw - 1), gy, innerW, 1, faceLight);
      else if (gy === -3) px(-(hw - 1), gy, innerW, 1, faceDark);
    }
  }

  // 4. Pixel dot eyes
  const eyeY = -6 + shiftY;
  px(-2 + shiftX, eyeY, 1, 1, eyeColor);
  px(1 + shiftX, eyeY, 1, 1, eyeColor);

  // 5. Pixel-Art Hair Layer
  if (hairStyle !== 'none') {
    const hCol = hitFlash ? '#ffffff' : hairColor;
    const hLight = hitFlash ? '#ffffff' : shiftHex(hairColor, 24);
    const hDark = hitFlash ? '#e2e8f0' : shiftHex(hairColor, -28);

    if (hairStyle === 'short') {
      px(-3, -11, 6, 1, outline);
      px(-4, -10, 8, 2, outline);
      px(-2, -10, 4, 1, hLight);
      px(-3, -9, 6, 1, hCol);
      px(-3, -8, 2, 1, hCol);
      px(2, -8, 1, 1, hCol);
    } else if (hairStyle === 'spiky') {
      px(-3, -12, 1, 2, outline);
      px(-1, -13, 2, 1, outline);
      px(2, -12, 1, 2, outline);
      px(-4, -10, 8, 2, outline);
      px(-2, -12, 1, 2, hCol);
      px(-1, -12, 2, 2, hLight);
      px(1, -12, 1, 2, hCol);
      px(-3, -10, 6, 2, hCol);
      px(-2, -8, 1, 1, hDark);
      px(0, -8, 2, 1, hCol);
    } else if (hairStyle === 'curly') {
      px(-3, -12, 6, 1, outline);
      px(-4, -11, 8, 1, outline);
      px(-5, -10, 10, 3, outline);
      px(-3, -11, 6, 1, hCol);
      px(-4, -10, 8, 2, hCol);
      px(-3, -11, 2, 1, hLight);
      px(1, -11, 2, 1, hLight);
      px(-3, -8, 6, 1, hCol);
      px(-4, -9, 1, 1, hDark);
      px(3, -9, 1, 1, hDark);
      px(-2, -7, 1, 1, hDark);
      px(1, -7, 1, 1, hDark);
    } else if (hairStyle === 'side') {
      px(-3, -11, 6, 1, outline);
      px(-4, -10, 8, 2, outline);
      px(-2, -10, 4, 1, hLight);
      px(-3, -9, 6, 1, hCol);
      px(-1, -8, 4, 1, hCol);
      px(1, -7, 2, 1, hDark);
    } else if (hairStyle === 'long') {
      px(-5, -9, 1, 8, outline);
      px(4, -9, 1, 8, outline);
      px(-4, -1, 1, 1, outline);
      px(3, -1, 1, 1, outline);
      px(-3, -11, 6, 1, outline);
      px(-4, -10, 8, 2, outline);
      px(-2, -10, 4, 1, hLight);
      px(-3, -9, 6, 1, hCol);
      px(-4, -9, 1, 8, hCol);
      px(3, -9, 1, 8, hDark);
      px(-3, -8, 2, 1, hCol);
      px(2, -8, 1, 1, hCol);
    } else if (hairStyle === 'afro') {
      px(-4, -14, 8, 1, outline);
      px(-5, -13, 10, 2, outline);
      px(-6, -11, 12, 4, outline);
      px(-5, -7, 2, 2, outline);
      px(3, -7, 2, 2, outline);
      px(-3, -13, 6, 2, hCol);
      px(-4, -12, 2, 1, hLight);
      px(1, -12, 2, 1, hLight);
      px(-5, -11, 10, 3, hCol);
      px(-2, -10, 4, 1, hLight);
      px(-5, -8, 2, 2, hDark);
      px(3, -8, 2, 2, hDark);
    } else if (hairStyle === 'mohawk') {
      px(-3, -10, 2, 1, hDark);
      px(1, -10, 2, 1, hDark);
      px(-2, -15, 4, 1, outline);
      px(-2, -14, 4, 6, outline);
      px(-1, -14, 2, 5, hCol);
      px(-1, -14, 2, 2, hLight);
      px(-1, -9, 2, 1, hDark);
    } else if (hairStyle === 'buzz') {
      px(-2, -10, 4, 1, hDark);
      px(-3, -9, 6, 1, hCol);
      px(-2, -9, 4, 1, hLight);
      px(-3, -8, 1, 1, hDark);
      px(2, -8, 1, 1, hDark);
    } else if (hairStyle === 'fade') {
      px(-3, -12, 6, 1, outline);
      px(-4, -11, 8, 3, outline);
      px(-2, -11, 4, 1, hLight);
      px(-3, -10, 6, 2, hCol);
      px(-3, -8, 1, 1, hDark);
      px(2, -8, 1, 1, hDark);
      px(-1, -8, 2, 1, hCol);
    } else if (hairStyle === 'mullet') {
      px(-5, -8, 2, 9, outline);
      px(3, -8, 2, 9, outline);
      px(-4, -8, 1, 8, hCol);
      px(3, -8, 1, 8, hDark);
      px(-3, -11, 6, 1, outline);
      px(-4, -10, 8, 2, outline);
      px(-2, -10, 4, 1, hLight);
      px(-3, -9, 6, 1, hCol);
      px(-2, -8, 2, 1, hCol);
    } else if (hairStyle === 'ponytail') {
      px(-3, -11, 6, 1, outline);
      px(-4, -10, 8, 2, outline);
      px(-2, -10, 4, 1, hLight);
      px(-3, -9, 6, 1, hCol);
      px(3, -9, 2, 2, outline);
      px(4, -8, 2, 6, outline);
      px(3, -8, 1, 1, hitFlash ? '#ffffff' : '#facc15');
      px(4, -7, 1, 3, hCol);
      px(4, -4, 1, 2, hDark);
    } else if (hairStyle === 'twintails') {
      px(-3, -11, 6, 1, outline);
      px(-4, -10, 8, 2, outline);
      px(-3, -10, 2, 1, hLight);
      px(1, -10, 2, 1, hLight);
      px(-3, -9, 6, 1, hCol);
      px(-6, -9, 2, 7, outline);
      px(4, -9, 2, 7, outline);
      px(-4, -9, 1, 1, hitFlash ? '#ffffff' : '#ef4444');
      px(3, -9, 1, 1, hitFlash ? '#ffffff' : '#ef4444');
      px(-5, -8, 1, 4, hCol);
      px(4, -8, 1, 4, hDark);
      px(-5, -4, 1, 1, hDark);
      px(4, -4, 1, 1, hCol);
    } else if (hairStyle === 'dreads') {
      px(-3, -12, 6, 1, outline);
      px(-4, -11, 8, 2, outline);
      px(-5, -9, 2, 8, outline);
      px(3, -9, 2, 8, outline);
      px(-3, -11, 6, 2, hCol);
      px(-2, -11, 1, 1, hLight);
      px(1, -11, 1, 1, hLight);
      for (let dy = -9; dy <= -2; dy++) {
        const c = (dy & 1) === 0 ? hCol : hDark;
        px(-4, dy, 1, 1, c);
        px(3, dy, 1, 1, c);
      }
      px(-3, -8, 1, 1, hDark);
      px(2, -8, 1, 1, hCol);
    } else if (hairStyle === 'wavy') {
      px(-3, -12, 6, 1, outline);
      px(-4, -11, 8, 1, outline);
      px(-5, -10, 10, 3, outline);
      px(-2, -11, 4, 1, hLight);
      px(-4, -10, 8, 2, hCol);
      px(-4, -8, 2, 1, hCol);
      px(-1, -8, 3, 1, hLight);
      px(3, -8, 1, 1, hDark);
    } else if (hairStyle === 'bun') {
      px(-2, -14, 4, 1, outline);
      px(-3, -13, 6, 2, outline);
      px(-2, -13, 4, 2, hCol);
      px(-1, -13, 2, 1, hLight);
      px(-3, -11, 6, 1, outline);
      px(-4, -10, 8, 2, outline);
      px(-2, -10, 4, 1, hCol);
      px(-3, -9, 6, 1, hDark);
    }
  }

  // 6. Pixel-Art Hat / Cap Layer
  if (hat !== 'none') {
    const fl = (c: string) => (hitFlash ? '#ffffff' : c);
    if (hat === 'cap') {
      px(-3, -12, 6, 1, outline);
      px(-4, -11, 8, 3, outline);
      px(-2, -11, 4, 1, fl('#334155'));
      px(-3, -10, 6, 2, fl('#1e293b'));
      px(-1, -10, 2, 1, fl('#f8fafc'));
      const bx = shiftX > 0 ? -2 : shiftX < 0 ? -5 : -4;
      const bw = shiftX === 0 ? 8 : 7;
      px(bx, -9, bw, 2, outline);
      px(bx + 1, -9, bw - 2, 1, fl('#dc2626'));
    } else if (hat === 'beanie') {
      px(-1, -14, 2, 2, outline);
      px(-1, -13, 2, 1, fl('#f8fafc'));
      px(-3, -12, 6, 1, outline);
      px(-4, -11, 8, 3, outline);
      px(-2, -11, 4, 1, fl('#f59e0b'));
      px(-3, -10, 6, 1, fl('#b45309'));
      px(-3, -9, 6, 1, fl('#fbbf24'));
      px(-2, -9, 1, 1, fl('#fde047'));
      px(0, -9, 1, 1, fl('#fde047'));
      px(2, -9, 1, 1, fl('#fde047'));
    } else if (hat === 'taqiyah') {
      px(-3, -12, 6, 1, outline);
      px(-4, -11, 8, 3, outline);
      px(-2, -11, 4, 1, fl('#ffffff'));
      px(-3, -10, 6, 2, fl('#f1f5f9'));
      px(-2, -9, 1, 1, fl('#cbd5e1'));
      px(0, -9, 1, 1, fl('#cbd5e1'));
      px(2, -9, 1, 1, fl('#cbd5e1'));
      px(-1, -10, 1, 1, fl('#cbd5e1'));
      px(1, -10, 1, 1, fl('#cbd5e1'));
    } else if (hat === 'shemagh') {
      // Side checkered drape framing face + top headband (Agal)
      px(-5, -9, 2, 7, outline);
      px(3, -9, 2, 7, outline);
      px(-3, -12, 6, 1, outline);
      px(-4, -11, 8, 3, outline);
      // Red & white brow band
      px(-3, -9, 6, 1, fl('#f8fafc'));
      px(-2, -9, 1, 1, fl('#dc2626'));
      px(0, -9, 1, 1, fl('#dc2626'));
      px(2, -9, 1, 1, fl('#dc2626'));
      // White head cloth + black double Agal cord
      px(-2, -10, 4, 1, fl('#f8fafc'));
      px(-3, -11, 6, 1, fl('#111827'));
      px(-2, -11, 1, 1, fl('#334155'));
      px(1, -11, 1, 1, fl('#334155'));
      // Left & right checkered cloth tails
      for (let gy = -8; gy <= -3; gy++) {
        px(-4, gy, 1, 1, fl(gy % 2 === 0 ? '#dc2626' : '#f8fafc'));
        px(3, gy, 1, 1, fl(gy % 2 === 0 ? '#dc2626' : '#f8fafc'));
      }
    } else if (hat === 'bucket') {
      px(-3, -13, 6, 1, outline);
      px(-4, -12, 8, 3, outline);
      px(-3, -12, 6, 1, fl('#e2c693'));
      px(-3, -11, 6, 1, fl('#c9a76c'));
      px(-3, -10, 6, 1, fl('#78350f'));
      px(-6, -9, 12, 2, outline);
      px(-5, -9, 10, 1, fl('#e2c693'));
    } else if (hat === 'headband') {
      px(-4, -9, 8, 2, outline);
      px(-3, -9, 6, 1, fl('#f8fafc'));
      px(-1, -9, 2, 1, fl('#ef4444'));
    } else if (hat === 'crown') {
      px(-4, -14, 2, 2, outline);
      px(-1, -15, 2, 3, outline);
      px(2, -14, 2, 2, outline);
      px(-4, -12, 8, 3, outline);
      px(-3, -13, 1, 2, fl('#facc15'));
      px(0, -14, 1, 3, fl('#fde047'));
      px(2, -13, 1, 2, fl('#facc15'));
      px(-3, -11, 6, 2, fl('#eab308'));
      px(-3, -10, 6, 1, fl('#ca8a04'));
      px(-1, -11, 2, 1, fl('#38bdf8'));
    }
  }

  // 7. Fan Store Neck Scarf & Team-Colored Fan Cap Overlays
  if (scarfCols && !hitFlash) {
    // Neck scarf collar wrap + chest drape tail
    px(-3, -2, 6, 2, outline);
    px(-2, -1, 1, 1, scarfCols[0]);
    px(-1, -1, 1, 1, scarfCols[1]);
    px(0, -1, 1, 1, scarfCols[0]);
    px(1, -1, 1, 1, scarfCols[1]);
    px(1, 0, 2, 4, outline);
    px(1, 0, 1, 1, scarfCols[0]);
    px(1, 1, 1, 1, scarfCols[1]);
    px(1, 2, 1, 1, scarfCols[0]);
  }
  if (fanHatCols && !hitFlash) {
    px(-3, -12, 6, 1, outline);
    px(-4, -11, 8, 3, outline);
    px(-2, -11, 4, 1, shiftHex(fanHatCols[0], 18));
    px(-3, -10, 6, 2, fanHatCols[0]);
    px(-1, -10, 2, 1, fanHatCols[1]);
    const bx = shiftX > 0 ? -2 : shiftX < 0 ? -5 : -4;
    const bw = shiftX === 0 ? 8 : 7;
    px(bx, -9, bw, 2, outline);
    px(bx + 1, -9, bw - 2, 1, fanHatCols[1]);
  }

  if (CHAR_SPRITE_CACHE.size > 480) {
    const firstKey = CHAR_SPRITE_CACHE.keys().next().value;
    if (firstKey !== undefined) {
      const evicted = CHAR_SPRITE_CACHE.get(firstKey);
      if (evicted) {
        evicted.canvas.width = 0;
        evicted.canvas.height = 0;
      }
      CHAR_SPRITE_CACHE.delete(firstKey);
    }
  }
  const entry = { canvas, ax, ay };
  CHAR_SPRITE_CACHE.set(key, entry);
  return entry;
}

/**
 * Draw the canonical Pypixel character in authentic crisp Pixel Art:
 * - Stepped pixel circle head (warm skin tone + highlight + shade + 1px dark outline + 2 pixel dot eyes)
 * - Stepped pixel trapezoid body (solid color or club/national kit pattern + pixel bevel shading + bold dark outline + number)
 * - Optional hair style & pixel-art hat / cap
 */
export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: number,
  bodyColor: string,
  faceColor: string,
  number: number,
  name: string,
  opts?: {
    scale?: number;
    hitFlash?: boolean;
    invuln?: boolean;
    isHuman?: boolean;
    hpRatio?: number;
    showHp?: boolean;
    tagPrefix?: string;
    hideNumber?: boolean;
    kit?: KitId;
    hat?: HatId;
    hairStyle?: HairStyleId;
    hairColor?: string;
    rankId?: string;
    rankLabel?: string;
    rankColors?: string[];
    voiceLevel?: number;
    emoteId?: EmoteId;
    emoteTimer?: number;
    emoteFlagId?: CheerFlagId;
    refKit?: PyRefKitColorId | null;
    refCardKind?: 'yellow' | 'red' | null;
    refCardTimer?: number;
    customPattern?: PyArenaKitPattern | null;
    customSecondary?: string | null;
    scarfCols?: [string, string] | null;
    fanHatCols?: [string, string] | null;
  }
): void {
  const s = opts?.scale ?? 1;
  const p = Math.max(1, Math.round(2 * s)); // Base pixel block size
  const ox = Math.round(x);
  const oy = Math.round(y);
  const shiftX = Math.round(Math.cos(facing));
  const shiftY = Math.round(Math.sin(facing) * 0.6);
  const hitFlash = Boolean(opts?.hitFlash);
  const kitId: KitId = opts?.kit ?? 'solid';
  const hatId: HatId = opts?.hat ?? 'none';
  const hStyle: HairStyleId = opts?.hairStyle ?? 'none';
  const hColor = opts?.hairColor || '#141418';

  const emoteDef = opts?.emoteId && (opts?.emoteTimer ?? 0) > 0 ? EMOTE_BY_ID[opts.emoteId] : null;
  const emoteDuration = emoteDef?.duration ?? 2.6;
  const isContinuousEmote = (opts?.emoteTimer ?? 0) > 50;
  const emoteElapsed =
    emoteDef && opts?.emoteTimer
      ? isContinuousEmote
        ? Math.max(0, 100000 - opts.emoteTimer)
        : Math.max(0, emoteDuration - opts.emoteTimer)
      : 0;
  const activeCheerFlagId: CheerFlagId =
    opts?.emoteFlagId && CHEER_FLAG_BY_ID[opts.emoteFlagId]
      ? opts.emoteFlagId
      : DEFAULT_CHEER_FLAG_ID;

  let jumpY = 0;
  let animScaleX = 1;
  let animScaleY = 1;
  let animRot = 0;

  if (emoteDef) {
    if (emoteDef.anim === 'VICTORY_JUMP') {
      const bounce = Math.abs(Math.sin(emoteElapsed * 9.5));
      jumpY = -Math.round(bounce * 12);
      animScaleX = 1 - bounce * 0.08;
      animScaleY = 1 + bounce * 0.1;
    } else if (emoteDef.anim === 'SPIN') {
      const spinCycle = isContinuousEmote ? emoteElapsed % 2.6 : emoteElapsed;
      if (spinCycle < 0.85) {
        const arc = Math.sin((spinCycle / 0.85) * Math.PI);
        jumpY = -Math.round(arc * 15);
        animScaleX = Math.cos(spinCycle * 14.8);
      } else {
        jumpY = -Math.round(Math.abs(Math.sin(spinCycle * 6)) * 4);
      }
    } else if (emoteDef.anim === 'HOP') {
      jumpY = -Math.round(Math.abs(Math.sin(emoteElapsed * 8.2)) * 7);
    } else if (emoteDef.anim === 'WOBBLE') {
      animRot = Math.sin(emoteElapsed * 18) * 0.16;
    } else if (emoteDef.anim === 'FLAG_WAVE') {
      const bounce = Math.abs(Math.sin(emoteElapsed * 4.8));
      jumpY = -Math.round(bounce * 5);
      animRot = Math.sin(emoteElapsed * 4.8) * 0.08;
    } else if (emoteDef.anim === 'SCARF_WAVE') {
      // Standing firm and steady while raising the scarf (صامد بدون رقص)
      jumpY = 0;
      animRot = 0;
    } else if (emoteDef.anim === 'SCARF_TWIRL') {
      const bounce = Math.abs(Math.sin(emoteElapsed * 6.5));
      jumpY = -Math.round(bounce * 3);
      animRot = Math.sin(emoteElapsed * 6.5) * 0.05;
    } else if (emoteDef.anim === 'BOCA_WAVE') {
      const bounce = Math.abs(Math.cos(emoteElapsed * 7.6));
      jumpY = -Math.round(bounce * 6);
      animRot = Math.sin(emoteElapsed * 7.6) * 0.13;
    } else if (emoteDef.anim === 'TERRACE_CLAP') {
      const bounce = Math.abs(Math.sin(emoteElapsed * 8.4));
      jumpY = -Math.round(bounce * 9);
      animScaleX = 1 - bounce * 0.05;
      animScaleY = 1 + bounce * 0.07;
    } else {
      jumpY = -Math.round(Math.abs(Math.sin(emoteElapsed * 6.5)) * 5);
    }

    // Celebratory pixel ring pulse around feet
    const pulse = (emoteElapsed * 2.2) % 1;
    const rx = Math.round(11 * p + pulse * 14);
    const ry = Math.round(4 * p + pulse * 5);
    ctx.save();
    ctx.globalAlpha = (1 - pulse) * 0.85;
    ctx.strokeStyle = emoteDef.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(ox - rx, oy + 9 * p - ry, rx * 2, ry * 2);
    ctx.restore();
  }

  const sprite = getOrBuildCharSprite(
    p,
    bodyColor,
    faceColor,
    kitId,
    hatId,
    hStyle,
    hColor,
    hitFlash,
    shiftX,
    shiftY,
    opts?.refKit,
    opts?.customPattern,
    opts?.customSecondary,
    opts?.scarfCols,
    opts?.fanHatCols
  );

  const needsAlpha = Boolean(opts?.invuln && Math.floor(performance.now() / 80) % 2 === 0);
  if (needsAlpha) {
    ctx.save();
    ctx.globalAlpha = 0.55;
  }

  if (jumpY !== 0 || animScaleX !== 1 || animScaleY !== 1 || animRot !== 0) {
    ctx.save();
    ctx.translate(ox, oy + jumpY);
    if (animRot !== 0) ctx.rotate(animRot);
    if (animScaleX !== 1 || animScaleY !== 1) ctx.scale(animScaleX, animScaleY);
    ctx.drawImage(sprite.canvas, -sprite.ax, -sprite.ay);
    ctx.restore();
  } else {
    ctx.drawImage(sprite.canvas, ox - sprite.ax, oy - sprite.ay);
  }

  // Cheering Emote Props & Square Pixel Hands (Flag Wave, Scarf Wave, Hand Shake, Terrace Clap)
  let cheerTopOffset = 0;
  if (emoteDef && emoteDef.category === 'cheer') {
    const baseCharY = oy + jumpY;

    if (emoteDef.anim === 'FLAG_WAVE') {
      // Sweeping figure-8 / pendulum flag wave matching stadium videos
      const sweepPhase = emoteElapsed * 4.8;
      const poleAngle = Math.sin(sweepPhase) * 0.72; // ~-41 deg to +41 deg
      const sweepVel = Math.cos(sweepPhase); // >0 moving right, <0 moving left
      const pumpY = Math.round(Math.cos(sweepPhase * 2) * 2.2);
      const gripX = ox + 5 * p;
      const gripY = baseCharY + 1 * p + pumpY;
      const poleLen = 28 * p;
      const upAng = -Math.PI / 2 + poleAngle;
      const tipX = gripX + Math.cos(upAng) * poleLen;
      const tipY = gripY + Math.sin(upAng) * poleLen;

      // Pole shaft (dark pixel outline + silver shaft + golden finial orb)
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const ft = i / steps;
        const pxPos = Math.round(gripX + (tipX - gripX) * ft);
        const pyPos = Math.round(gripY + (tipY - gripY) * ft);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(pxPos - 2, pyPos - 2, 5, 5);
      }
      for (let i = 0; i <= steps; i++) {
        const ft = i / steps;
        const pxPos = Math.round(gripX + (tipX - gripX) * ft);
        const pyPos = Math.round(gripY + (tipY - gripY) * ft);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(pxPos - 1, pyPos - 1, 3, 3);
      }
      ctx.fillStyle = '#090b10';
      ctx.fillRect(Math.round(tipX) - 3, Math.round(tipY) - 3, 7, 7);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(Math.round(tipX) - 2, Math.round(tipY) - 2, 5, 5);

      // Compact square skin-colored hand gripping the pole
      drawSquarePixelHand(ctx, gripX, gripY, p, faceColor);
      drawSquarePixelHand(
        ctx,
        gripX + Math.cos(upAng) * 3.5 * p,
        gripY + Math.sin(upAng) * 3.5 * p,
        p,
        faceColor
      );

      // Large billowing club/NT flag cloth trailing dynamically behind pole sweep
      const flagSprite = getOrBuildCheerFlagSprite(activeCheerFlagId);
      const trailDir = sweepVel >= 0 ? -1 : 1;
      const clothW = Math.round((20 * p) * (0.64 + 0.36 * Math.abs(Math.sin(sweepPhase + 0.65))));
      const clothH = Math.round(13 * p);
      const slices = 14;
      const sliceSrcW = flagSprite.width / slices;
      const sliceDstW = Math.max(2, Math.ceil(clothW / slices));
      const hoistTopX = tipX - Math.cos(upAng) * 2;
      const hoistTopY = tipY - Math.sin(upAng) * 2;

      for (let i = 0; i < slices; i++) {
        const u = i / (slices - 1);
        const distOut = u * clothW * trailDir;
        const lagY = u * (3 + Math.abs(poleAngle) * 5) * p;
        const rippleY = Math.sin(emoteElapsed * 12.8 - u * 5.2) * (1.2 + u * 4.5) * (p * 0.55);
        const sx = Math.floor(i * sliceSrcW);
        const sw = Math.max(1, Math.ceil(sliceSrcW));
        const dx = Math.round(hoistTopX + distOut - (trailDir < 0 ? sliceDstW : 0));
        const dy = Math.round(hoistTopY + lagY + rippleY);
        ctx.drawImage(flagSprite, sx, 0, sw, flagSprite.height, dx, dy, sliceDstW, clothH);

        // Dynamic billowing cloth highlight/shadow folds
        const fold = Math.sin(emoteElapsed * 12.8 - u * 5.2);
        if (Math.abs(fold) > 0.35) {
          ctx.fillStyle = fold > 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.22)';
          ctx.fillRect(dx, dy, sliceDstW, clothH);
        }
      }
      cheerTopOffset = 22 * p;
    } else if (emoteDef.anim === 'SCARF_WAVE') {
      // Standing firm & steady holding the fringed scarf high overhead (صامد بدون رقص)
      const lift = Math.min(1, emoteElapsed / 0.16);
      const scarfMidY = baseCharY - Math.round((4 + 9 * lift) * p);
      const halfSpan = 10 * p;
      const lx = Math.round(ox - halfSpan);
      const ly = scarfMidY;
      const rx = Math.round(ox + halfSpan);
      const ry = scarfMidY;

      const scarfCols = opts?.scarfCols
        ? [opts.scarfCols[0], opts.scarfCols[1], shiftHex(opts.scarfCols[0], -35)]
        : CHEER_FLAG_BY_ID[activeCheerFlagId]?.scarfColors ?? ['#15803d', '#ffffff', '#14532d'];
      const segs = 18;
      const scarfH = Math.max(4, Math.round(3.6 * p));
      const segW = Math.max(2, Math.ceil((rx - lx) / segs) + 1);
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const sxPos = Math.round(lx + (rx - lx) * u);
        const syPos = ly;
        const colIdx = i % 5 === 4 ? 2 : Math.floor(i / 2) % 2;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(sxPos - 1, syPos - 1, segW + 1, scarfH + 2);
        ctx.fillStyle = scarfCols[colIdx];
        ctx.fillRect(sxPos, syPos, segW, scarfH);
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.fillRect(sxPos, syPos, segW, 1);
      }

      // Steady hanging tassels at both ends
      for (const [txEnd, tyEnd, dirEnd] of [
        [lx - 2, ly, -1],
        [rx + 2, ry, 1],
      ] as [number, number, number][]) {
        for (let f = 0; f < 3; f++) {
          const fy = tyEnd + f * Math.max(2, p);
          const fx = txEnd + dirEnd * p;
          ctx.fillStyle = '#090b10';
          ctx.fillRect(fx - 1, fy - 1, p + 3, 4);
          ctx.fillStyle = f === 1 ? scarfCols[2] : '#f8fafc';
          ctx.fillRect(fx, fy, p + 1, 2);
        }
      }
      // Compact square skin-colored hands holding both ends firmly
      drawSquarePixelHand(ctx, lx, ly + Math.round(scarfH / 2), p, faceColor);
      drawSquarePixelHand(ctx, rx, ry + Math.round(scarfH / 2), p, faceColor);
      cheerTopOffset = 9 * p;
    } else if (emoteDef.anim === 'SCARF_TWIRL') {
      // Twirling / spinning the scarf overhead in continuous circles (يدور الشال)
      const spinAngle = emoteElapsed * 11.5;
      const hx = Math.round(ox + 1.5 * p + Math.cos(spinAngle) * 1.5 * p);
      const hy = Math.round(baseCharY - 12 * p + Math.sin(spinAngle) * 1.2 * p);
      const scarfCols = opts?.scarfCols
        ? [opts.scarfCols[0], opts.scarfCols[1], shiftHex(opts.scarfCols[0], -35)]
        : CHEER_FLAG_BY_ID[activeCheerFlagId]?.scarfColors ?? ['#15803d', '#ffffff', '#14532d'];
      const scarfLen = 17 * p;
      const segs = 15;
      const thick = Math.max(4, Math.round(3.2 * p));

      // Circular motion sparks trailing behind the spinning scarf tip
      for (let tIdx = 1; tIdx <= 3; tIdx++) {
        const trailAng = spinAngle - 0.65 - tIdx * 0.42;
        const tx = Math.round(hx + Math.cos(trailAng) * (scarfLen * 0.92));
        const ty = Math.round(hy + Math.sin(trailAng) * (scarfLen * 0.5) - 2 * p);
        ctx.fillStyle = tIdx === 1 ? '#ffffff' : scarfCols[1];
        ctx.fillRect(tx, ty, p, p);
      }

      // Rotating segmented scarf whirling outward from the raised hand
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const ang = spinAngle - u * 0.62;
        const sxPos = Math.round(hx + Math.cos(ang) * (u * scarfLen));
        const syPos = Math.round(hy + Math.sin(ang) * (u * scarfLen * 0.52) - u * 2.5 * p);
        const colIdx = i % 4 === 3 ? 2 : Math.floor(i / 2) % 2;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(sxPos - Math.round(thick / 2) - 1, syPos - Math.round(thick / 2) - 1, thick + 2, thick + 2);
        ctx.fillStyle = scarfCols[colIdx];
        ctx.fillRect(sxPos - Math.round(thick / 2), syPos - Math.round(thick / 2), thick, thick);
      }

      // Whipping tassels at the outer spinning tip
      const tipAng = spinAngle - 0.68;
      const tipX = Math.round(hx + Math.cos(tipAng) * (scarfLen + 2 * p));
      const tipY = Math.round(hy + Math.sin(tipAng) * ((scarfLen + 2 * p) * 0.52) - 2.5 * p);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(tipX - 2, tipY - 2, p + 3, p + 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(tipX - 1, tipY - 1, p + 1, p + 1);

      // Compact square skin-colored hand gripping the twirling pivot
      drawSquarePixelHand(ctx, hx, hy, p, faceColor);
      cheerTopOffset = 14 * p;
    } else if (emoteDef.anim === 'BOCA_WAVE') {
      // Synchronized left-right square hand shake wave (هز يد يمين يسار)
      const sway = Math.sin(emoteElapsed * 7.6); // -1 left .. +1 right
      const handOffsetX = Math.round(sway * 5.5 * p);
      const handArcY = Math.round(Math.abs(sway) * 1.5 * p);
      const lhx = ox - 5 * p + handOffsetX;
      const rhx = ox + 5 * p + handOffsetX;
      const hy = baseCharY - 6 * p + handArcY;

      drawSquarePixelHand(ctx, lhx, hy, p, faceColor);
      drawSquarePixelHand(ctx, rhx, hy, p, faceColor);

      // Motion sweep sparks on peak left/right swing
      if (Math.abs(sway) > 0.65) {
        const trailDir = sway > 0 ? -1 : 1;
        ctx.fillStyle = '#fde047';
        ctx.fillRect(lhx + trailDir * 3 * p, hy - p, 2 * p, p);
        ctx.fillRect(rhx + trailDir * 3 * p, hy - p, 2 * p, p);
      }
      cheerTopOffset = 5 * p;
    } else if (emoteDef.anim === 'TERRACE_CLAP') {
      // Rhythmic stadium jump + compact square clapping hands
      const clap = Math.abs(Math.sin(emoteElapsed * 8.4)); // 0 = hands meet, 1 = open wide
      const spreadX = Math.round((1.5 + clap * 5.0) * p);
      const handY = baseCharY - Math.round((10.5 - clap * 1.2) * p);
      drawSquarePixelHand(ctx, ox - spreadX, handY, p, faceColor);
      drawSquarePixelHand(ctx, ox + spreadX, handY, p, faceColor);
      if (clap < 0.28) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ox - 4 * p, handY - 3 * p, 2 * p, p);
        ctx.fillRect(ox + 2 * p, handY - 3 * p, 2 * p, p);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox - p, handY - 4 * p, 2 * p, 2 * p);
      }
      cheerTopOffset = 7 * p;
    }
  }

  // Animated Raised Yellow / Red Card beside referee when active
  if (opts?.refCardKind && (opts.refCardTimer ?? 0) > 0) {
    const elapsed = Math.max(0, 2.4 - (opts.refCardTimer ?? 0));
    const lift = Math.min(1, elapsed / 0.14);
    const sway = Math.round(Math.sin(elapsed * 8) * 1.5);
    const cardCx = ox + 7 * p + sway;
    const cardCy = oy + jumpY - Math.round((5 + lift * 9) * p);
    // Raised referee arm + skin hand
    ctx.fillStyle = '#090b10';
    ctx.fillRect(ox + 4 * p, cardCy + 4 * p, 4 * p, 5 * p);
    ctx.fillStyle = faceColor;
    ctx.fillRect(ox + 5 * p, cardCy + 5 * p, 2 * p, 3 * p);
    // Crisp Yellow or Red Referee Card
    const cardFill = opts.refCardKind === 'red' ? '#ef4444' : '#facc15';
    const cardHi = opts.refCardKind === 'red' ? '#fca5a5' : '#fef08a';
    ctx.fillStyle = '#090b10';
    ctx.fillRect(cardCx - 3 * p, cardCy - 4 * p, 6 * p, 8 * p);
    ctx.fillStyle = cardFill;
    ctx.fillRect(cardCx - 2 * p, cardCy - 3 * p, 4 * p, 6 * p);
    ctx.fillStyle = cardHi;
    ctx.fillRect(cardCx - 2 * p, cardCy - 3 * p, 2 * p, 2 * p);
  }

  // Pixel HP bar in combat modes
  if (opts?.showHp && opts.hpRatio !== undefined) {
    const bw = 13 * p;
    const bh = 3 * p;
    const bx = ox - bw / 2;
    const by = oy + jumpY - 16 * p;
    ctx.fillStyle = '#090b10';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(bx + p, by + p, bw - 2 * p, bh - 2 * p);
    const fillW = Math.round((bw - 2 * p) * Math.max(0, Math.min(1, opts.hpRatio)));
    ctx.fillStyle = opts.hpRatio > 0.5 ? '#22c55e' : opts.hpRatio > 0.25 ? '#f59e0b' : '#ef4444';
    ctx.fillRect(bx + p, by + p, fillW, bh - 2 * p);
  }

  let topAnchorY = oy + jumpY - 16 * p;

  // Cached crisp pixel-framed name tag above head with number beside the name
  if (name) {
    const tag = getOrBuildNametag(
      s,
      name,
      number,
      Boolean(opts?.isHuman),
      Boolean(opts?.hideNumber),
      opts?.tagPrefix,
      opts?.rankId,
      opts?.rankLabel,
      opts?.rankColors
    );
    const tagY = Math.round(opts?.showHp ? -20 * p : -16 * p);
    const bx = Math.round(ox - tag.w / 2);
    const by = Math.round(oy + jumpY + tagY - tag.h / 2);
    topAnchorY = by;
    ctx.drawImage(tag.canvas, bx, by);

    if (opts?.voiceLevel && opts.voiceLevel > 0.06) {
      const vx = bx + tag.w + 3;
      const vy = oy + jumpY + tagY;
      const lvl = opts.voiceLevel;
      ctx.fillStyle = '#090b10';
      ctx.fillRect(vx - 1, vy - 5, 9, 10);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(vx, vy - 2, 2, 4);
      if (lvl > 0.14) {
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(vx + 3, vy - 3, 2, 6);
      }
      if (lvl > 0.35) {
        ctx.fillStyle = '#bbf7d0';
        ctx.fillRect(vx + 6, vy - 4, 2, 8);
      }
    }
  }

  // Floating Pixel Chat Emote Speech Bubble above nametag (hidden for large prop cheering emotes so flag/scarf stays clear)
  if (
    emoteDef &&
    opts?.emoteId &&
    opts.emoteTimer &&
    emoteDef.anim !== 'FLAG_WAVE' &&
    emoteDef.anim !== 'SCARF_WAVE' &&
    emoteDef.anim !== 'SCARF_TWIRL'
  ) {
    const bubble = getOrBuildEmoteBubble(opts.emoteId);
    if (bubble) {
      const fadeAlpha = opts.emoteTimer < 0.35 ? Math.max(0, opts.emoteTimer / 0.35) : 1;
      const pop = emoteElapsed < 0.16 ? 0.75 + (emoteElapsed / 0.16) * 0.25 : 1;
      const bob = Math.round(Math.sin(emoteElapsed * 5) * 2);
      ctx.save();
      ctx.globalAlpha = fadeAlpha;
      const bx = ox;
      const by = topAnchorY - 4 - cheerTopOffset + bob;
      ctx.translate(bx, by);
      if (pop !== 1) ctx.scale(pop, pop);
      ctx.drawImage(bubble.canvas, Math.round(-bubble.w / 2), -bubble.h);
      ctx.restore();
    }
  }

  if (needsAlpha) {
    ctx.restore();
  }
}

const NPC_COUNT_CACHE = new Map<string, { canvas: HTMLCanvasElement; w: number; h: number }>();

function getOrBuildNpcCountBadge(
  count: number,
  unitLabel: string
): { canvas: HTMLCanvasElement; w: number; h: number } {
  const key = `${count}|${unitLabel}`;
  const cached = NPC_COUNT_CACHE.get(key);
  if (cached) return cached;

  const text = `${count} ${unitLabel}`;
  const font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
  const c = document.createElement('canvas');
  const mctx = c.getContext('2d')!;
  mctx.font = font;
  const textW = Math.ceil(mctx.measureText(text).width);
  const dotW = 6;
  const gap = 5;
  const boxW = textW + dotW + gap + 12;
  const boxH = 16;
  c.width = boxW + 2;
  c.height = boxH + 2;

  const octx = c.getContext('2d')!;
  octx.imageSmoothingEnabled = false;
  octx.fillStyle = '#090b10';
  octx.fillRect(0, 0, c.width, c.height);
  octx.fillStyle = count > 0 ? '#162820' : '#141923';
  octx.fillRect(1, 1, boxW, boxH);
  octx.fillStyle = count > 0 ? '#22c55e' : '#64748b';
  octx.fillRect(1, 1, boxW, 1);

  const midY = Math.round(c.height / 2);
  octx.fillStyle = count > 0 ? '#4ade80' : '#64748b';
  octx.fillRect(6, midY - 3, 5, 5);

  octx.font = font;
  octx.textAlign = 'left';
  octx.textBaseline = 'middle';
  octx.fillStyle = count > 0 ? '#bbf7d0' : '#cbd5e1';
  octx.fillText(text, 6 + dotW + gap, midY + 1);

  if (NPC_COUNT_CACHE.size > 160) NPC_COUNT_CACHE.clear();
  const entry = { canvas: c, w: c.width, h: c.height };
  NPC_COUNT_CACHE.set(key, entry);
  return entry;
}

/**
 * Draw each Lobby NPC with a unique pixel-art look, pedestal, and themed pixel prop.
 */
function drawUniqueNpc(
  ctx: CanvasRenderingContext2D,
  npc: LobbyNpc,
  label: string,
  near: boolean,
  playerCount: number,
  playersUnit: string
): void {
  const s = 1.12;
  const p = Math.round(2 * s);
  ctx.save();
  ctx.translate(Math.round(npc.x), Math.round(npc.y));

  // Pixel Stone & Gold Pedestal
  ctx.fillStyle = '#090b10';
  ctx.fillRect(-24, -24, 48, 50);
  ctx.fillStyle = near ? '#facc15' : '#cfa063';
  ctx.fillRect(-22, -22, 44, 46);
  ctx.fillStyle = near ? '#ca8a04' : '#8b5e2e';
  ctx.fillRect(-22, 18, 44, 6);
  ctx.fillStyle = '#3f2814';
  ctx.fillRect(-18, -18, 36, 36);
  ctx.fillStyle = '#57381e';
  ctx.fillRect(-16, -16, 32, 32);

  const skins: Record<LobbyNpc['id'], string> = {
    SOCCER: '#dfb48c',
    DUELS: '#c9936b',
    ONE_NET: '#8d5a3b',
    POTATOLIGA: '#f2cbb0',
    OPEN_WORLD: '#f2cbb0',
    BEDWARS: '#d4a373',
    SKYWARS: '#ebd3c0',
    BALL_TAG: '#dfb48c',
    BRAIN_QUIZ: '#f7d9c4',
    PY_BASKET: '#a96e44',
    ROCKET_GHALABA: '#d4a373',
    AHLAM_ALASR: '#f2cbb0',
    SHROOM_RUSH: '#dfb48c',
    HOT_POTATO_SPORE: '#c9936b',
    LOGO_BATTLE: '#f7d9c4',
  };

  const hairMap: Record<LobbyNpc['id'], { style: HairStyleId; color: string }> = {
    SOCCER: { style: 'spiky', color: '#141418' },
    DUELS: { style: 'side', color: '#4a2c18' },
    ONE_NET: { style: 'none', color: '#141418' },
    POTATOLIGA: { style: 'fade', color: '#141418' },
    OPEN_WORLD: { style: 'none', color: '#854d27' },
    BEDWARS: { style: 'none', color: '#141418' },
    SKYWARS: { style: 'long', color: '#f8fafc' },
    BALL_TAG: { style: 'buzz', color: '#141418' },
    BRAIN_QUIZ: { style: 'side', color: '#854d27' },
    PY_BASKET: { style: 'fade', color: '#141418' },
    ROCKET_GHALABA: { style: 'spiky', color: '#0ea5e9' },
    AHLAM_ALASR: { style: 'curly', color: '#f43f5e' },
    SHROOM_RUSH: { style: 'none', color: '#f59e0b' },
    HOT_POTATO_SPORE: { style: 'spiky', color: '#f97316' },
    LOGO_BATTLE: { style: 'wavy', color: '#1e293b' },
  };

  // SkyWars purple pixel cape behind character
  if (npc.id === 'SKYWARS') {
    const capeRows: [number, number][] = [
      [-1, 4],
      [1, 5],
      [3, 6],
      [5, 6],
      [7, 6],
    ];
    for (const [gy, hw] of capeRows) {
      ctx.fillStyle = '#090b10';
      ctx.fillRect(-hw * p, gy * p, hw * 2 * p, 2 * p);
      ctx.fillStyle = '#7e22ce';
      ctx.fillRect(-(hw - 1) * p, gy * p, (hw - 1) * 2 * p, 2 * p);
    }
  }

  // Base Pixel Character
  drawCharacter(ctx, 0, 0, Math.PI / 2, npc.color, skins[npc.id], npc.number, label, {
    scale: s,
    hideNumber: npc.id === 'DUELS' || npc.id === 'BEDWARS' || npc.id === 'SKYWARS',
    hairStyle: hairMap[npc.id].style,
    hairColor: hairMap[npc.id].color,
  });

  // Unique Pixel-Art Accessories per NPC
  if (npc.id === 'SOCCER') {
    // Crisp pixel white headband + pixel soccer ball on pedestal corner
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-4 * p, -9 * p, 8 * p, 2 * p);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3 * p, -8.5 * p, 6 * p, 1.5 * p);
    // Mini 6x6 pixel ball
    ctx.fillStyle = '#090b10';
    ctx.fillRect(12, 8, 12, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(14, 10, 8, 8);
    ctx.fillStyle = '#090b10';
    ctx.fillRect(16, 12, 4, 4);
  } else if (npc.id === 'DUELS') {
    // Crimson pixel headband + crossed pixel swords emblem on chest
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-4 * p, -9 * p, 8 * p, 2 * p);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-3 * p, -8.5 * p, 6 * p, 1.5 * p);
    ctx.fillStyle = '#f8fafc';
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(i * 2 - 1, 3 * p + i * 2, 2, 2);
      ctx.fillRect(i * 2 - 1, 3 * p - i * 2, 2, 2);
    }
  } else if (npc.id === 'ONE_NET') {
    // Goalkeeper pixel cap + bright yellow pixel gloves
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-4 * p, -11 * p, 8 * p, 3 * p);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-3 * p, -10 * p, 6 * p, 2 * p);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-4 * p, -9 * p, 8 * p, 1 * p);
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-7 * p, 2 * p, 3 * p, 4 * p);
    ctx.fillRect(4 * p, 2 * p, 3 * p, 4 * p);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-6.5 * p, 2.5 * p, 2 * p, 3 * p);
    ctx.fillRect(4.5 * p, 2.5 * p, 2 * p, 3 * p);
  } else if (npc.id === 'OPEN_WORLD') {
    // Pixel explorer hat + diagonal satchel strap
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-6 * p, -9 * p, 12 * p, 2 * p);
    ctx.fillRect(-3 * p, -12 * p, 6 * p, 3 * p);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-5 * p, -8.5 * p, 10 * p, 1.5 * p);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-2 * p, -11 * p, 4 * p, 2 * p);
    ctx.fillStyle = '#451a03';
    for (let i = -2; i <= 4; i++) {
      ctx.fillRect((i - 1) * p, i * p, 2 * p, 1.5 * p);
    }
  } else if (npc.id === 'BEDWARS') {
    // Iron helmet + pixel red/white bed crest on chest
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-4 * p, -11 * p, 8 * p, 4 * p);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-3 * p, -10 * p, 6 * p, 3 * p);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-2 * p, -10 * p, 2 * p, 1 * p);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2.5 * p, 2 * p, 2 * p, 3 * p);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-0.5 * p, 2 * p, 3 * p, 3 * p);
  } else if (npc.id === 'POTATOLIGA') {
    // Official Green & Black League Scarf + Golden Championship Trophy
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-4 * p, -12 * p, 8 * p, 3 * p);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(-3 * p, -11 * p, 6 * p, 2 * p);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-1 * p, -11 * p, 2 * p, 1 * p);
    // Green & Black chest sash + trophy badge
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-3 * p, 0, 6 * p, 4 * p);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-2 * p, 1 * p, 4 * p, 2 * p);
    // Mini Golden Cup on pedestal corner
    ctx.fillStyle = '#090b10';
    ctx.fillRect(11, 5, 12, 14);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(13, 7, 8, 7);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(16, 14, 2, 3);
    ctx.fillRect(14, 16, 6, 2);
  } else if (npc.id === 'SKYWARS') {
    // Stepped pixel golden crown with diamond center
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-4 * p, -12 * p, 8 * p, 3 * p);
    ctx.fillRect(-3 * p, -14 * p, 2 * p, 2 * p);
    ctx.fillRect(-1 * p, -14 * p, 2 * p, 2 * p);
    ctx.fillRect(1 * p, -14 * p, 2 * p, 2 * p);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-3 * p, -11 * p, 6 * p, 2 * p);
    ctx.fillRect(-3 * p, -13 * p, 1.5 * p, 2 * p);
    ctx.fillRect(-0.5 * p, -13.5 * p, 1.5 * p, 2 * p);
    ctx.fillRect(1.5 * p, -13 * p, 1.5 * p, 2 * p);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-1 * p, -10.5 * p, 2 * p, 1.5 * p);
  } else if (npc.id === 'BALL_TAG') {
    // Cyan target band + dodgeball marker
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-3 * p, 1 * p, 6 * p, 4 * p);
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(-2 * p, 2 * p, 4 * p, 2 * p);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(12, 8, 10, 10);
  } else if (npc.id === 'BRAIN_QUIZ') {
    // Academic mortarboard + gold lightbulb crest
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-6 * p, -12 * p, 12 * p, 2 * p);
    ctx.fillRect(-3 * p, -14 * p, 6 * p, 2 * p);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-5 * p, -11.5 * p, 10 * p, 1 * p);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(13, 6, 8, 10);
  } else if (npc.id === 'PY_BASKET') {
    // Crisp white headband + orange mini basketball beside NPC
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-4 * p, -9 * p, 8 * p, 2 * p);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-3 * p, -8.5 * p, 6 * p, 1.3 * p);
    ctx.fillStyle = '#090b10';
    ctx.fillRect(11, 7, 13, 13);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(13, 9, 9, 9);
    ctx.fillStyle = '#090b10';
    ctx.fillRect(13, 13, 9, 1);
    ctx.fillRect(17, 9, 1, 9);
  } else if (npc.id === 'ROCKET_GHALABA') {
    // Racing visor + mini pixel turbo car badge
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-4 * p, -8.5 * p, 8 * p, 2.2 * p);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-3 * p, -8 * p, 6 * p, 1.3 * p);
    // Mini pixel car
    ctx.fillStyle = '#090b10';
    ctx.fillRect(9, 10, 18, 10);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(11, 12, 14, 6);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(7, 13, 4, 4);
  } else if (npc.id === 'AHLAM_ALASR') {
    // Surreal fever-dream crown + mini pixel watermelon slice
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-4 * p, -12 * p, 8 * p, 3 * p);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(-3 * p, -11 * p, 6 * p, 2 * p);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-1 * p, -12 * p, 2 * p, 2 * p);
    // Mini watermelon next to feet
    ctx.fillStyle = '#090b10';
    ctx.fillRect(11, 8, 14, 12);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(13, 10, 10, 8);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(14, 11, 8, 5);
  } else if (npc.id === 'SHROOM_RUSH') {
    // Iconic spotted Golden/Red Mushroom Cap Hat!
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-6 * p, -12 * p, 12 * p, 4 * p);
    ctx.fillRect(-5 * p, -14 * p, 10 * p, 2 * p);
    ctx.fillRect(-3 * p, -15 * p, 6 * p, 1 * p);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-5 * p, -12 * p, 10 * p, 3 * p);
    ctx.fillRect(-4 * p, -14 * p, 8 * p, 2 * p);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(-3 * p, -13 * p, 2 * p, 2 * p);
    ctx.fillRect(2 * p, -12 * p, 2 * p, 1 * p);
    // Tiny golden mushroom beside feet
    ctx.fillStyle = '#090b10';
    ctx.fillRect(10, 9, 12, 12);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(11, 10, 10, 5);
    ctx.fillStyle = '#f5ebd6';
    ctx.fillRect(14, 15, 4, 5);
  } else if (npc.id === 'HOT_POTATO_SPORE') {
    // Fiery sizzling potato beside NPC + orange headband
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-4 * p, -11 * p, 8 * p, 2 * p);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-3 * p, -11 * p, 6 * p, 2 * p);
    // Mini flaming potato bomb
    ctx.fillStyle = '#090b10';
    ctx.fillRect(9, 8, 16, 13);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(11, 10, 12, 9);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(15, 3, 4, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(16, 5, 2, 3);
  } else if (npc.id === 'LOGO_BATTLE') {
    // Cozy artist beret hat
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-5 * p, -12 * p, 10 * p, 3 * p);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(-4 * p, -12 * p, 8 * p, 2 * p);
    ctx.fillRect(2 * p, -13 * p, 3 * p, 1 * p);
    // Wooden paint palette with colorful dabs beside NPC
    ctx.fillStyle = '#090b10';
    ctx.fillRect(9, 7, 16, 13);
    ctx.fillStyle = '#d9a066';
    ctx.fillRect(11, 9, 12, 9);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(12, 10, 3, 3);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(16, 10, 3, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(13, 14, 3, 3);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(18, 14, 3, 3);
  }

  // Crisp live player count badge right above the NPC name tag
  const badge = getOrBuildNpcCountBadge(playerCount, playersUnit);
  ctx.drawImage(badge.canvas, Math.round(-badge.w / 2), -63);

  if (near) {
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-15, 25, 30, 14);
    ctx.fillStyle = '#fde047';
    ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('[E]', 0, 32);
  }

  ctx.restore();
}

const PY_WORLD_FLAGS: readonly string[] = [
  // 22 Arab League nations
  'SA', 'PS', 'YE', 'EG', 'AE', 'QA', 'MA', 'IQ', 'JO', 'KW', 'DZ',
  'TN', 'OM', 'BH', 'LB', 'SY', 'LY', 'SD', 'MR', 'SO', 'DJ', 'KM',
  // 34 European nations
  'DE', 'ES', 'FR', 'GB', 'PT', 'IT', 'NL', 'BE', 'HR', 'CH', 'AT',
  'PL', 'SE', 'NO', 'DK', 'FI', 'IE', 'GR', 'UA', 'RO', 'CZ', 'HU',
  'RS', 'TR', 'RU', 'IS', 'SK', 'BG', 'AL', 'BA', 'SI', 'SC', 'CY', 'LU',
  // 18 Americas nations
  'BR', 'AR', 'US', 'CA', 'MX', 'UY', 'CO', 'CL', 'PE', 'EC', 'VE',
  'PY', 'CR', 'JM', 'PA', 'BO', 'HN', 'CU',
  // 16 Asia & Oceania nations
  'JP', 'KR', 'AU', 'NZ', 'ID', 'MY', 'TH', 'VN', 'IN', 'PK', 'CN',
  'UZ', 'IR', 'KZ', 'PH', 'SG',
  // 12 African nations
  'SN', 'NG', 'CM', 'GH', 'CI', 'ZA', 'KE', 'ET', 'TZ', 'ML', 'BF', 'GN',
];

const PY_PERIMETER_POLES: readonly [number, number][] = (() => {
  const poles: [number, number][] = [];
  for (const southY of [2094, 2304]) {
    for (let x = 856; x <= 1060; x += 50) poles.push([x, southY]);
    for (let x = 1264; x <= 1716; x += 50) {
      if (southY === 2094 && x >= 1495 && x <= 1738) continue;
      poles.push([x, southY]);
    }
    for (let x = 2114; x <= 2566; x += 50) poles.push([x, southY]);
    for (let x = 2764; x <= 2968; x += 50) poles.push([x, southY]);
  }
  poles.push([796, 409], [3034, 409], [856, 2190], [2968, 2190], [1264, 2190]);
  for (let y = 475; y <= 1135; y += 66) poles.push([796, y]);
  for (let y = 1390; y <= 2050; y += 66) poles.push([796, y]);
  for (let y = 475; y <= 1135; y += 66) poles.push([3034, y]);
  for (let y = 1390; y <= 2050; y += 66) poles.push([3034, y]);
  return poles;
})();

export class PixelRenderer {
  public camera: CameraState = { x: 0, y: 0 };
  public renderOffsetX = 0;
  public renderOffsetY = 0;
  private replayCamera: CameraState = { x: 0, y: 0 };
  private replayCameraClipId = '';
  private cache = new Map<string, HTMLCanvasElement>();
  private pyArenaChunks = new Map<string, HTMLCanvasElement>();
  private pyArenaChunkVersion = '';
  private sportsCityChunks = new Map<string, HTMLCanvasElement>();
  private sportsCityChunkVersion = '';
  private pyLedCache = new Map<string, HTMLCanvasElement>();
  private pyJerseyCache = new Map<string, HTMLCanvasElement>();
  private pyScreenImgCache = new Map<string, HTMLImageElement>();
  private lastWorldMode = '';
  private visibleScratch: GameSimulation['players'] = [];
  private replayVisibleScratch: ReplayPlayerFrame[] = [];
  private voidCacheKey = '';
  private lastGoalSeq = 0;
  private lastCelebrationFrameMs = 0;
  private localFireworkShake = 0;
  private goalFlashTimer = 0;
  private goalFlashColor = '#facc15';
  private stadiumFireworks: Array<{
    space: 'world' | 'screen';
    launchDelay: number;
    launched: boolean;
    exploded: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    targetY: number;
    pattern: 'crown' | 'ring' | 'willow' | 'crossette';
    primaryColor: string;
    secondaryColor: string;
    trail: Array<{ x: number; y: number; life: number }>;
    sparks: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      color: string;
      size: number;
      gravity: number;
      drag: number;
      twinkle: number;
      splitDone?: boolean;
      canSplit?: boolean;
    }>;
    flashLife: number;
  }> = [];

  private releaseCanvas(c: HTMLCanvasElement): void {
    c.width = 0;
    c.height = 0;
  }

  private pruneWorldCaches(activeMode: string): void {
    if (this.lastWorldMode === activeMode) return;
    this.lastWorldMode = activeMode;
    this.stadiumFireworks = [];
    this.goalFlashTimer = 0;
    this.localFireworkShake = 0;
    this.lastGoalSeq = 0;
    for (const [k, c] of this.cache.entries()) {
      if (k.startsWith('BLK_') || k.startsWith('STARFIELD') || k.startsWith('WAIT_BOX')) continue;
      this.releaseCanvas(c);
      this.cache.delete(k);
    }
    if (activeMode !== 'POTATOLIGA_PYARENA') {
      for (const c of this.pyArenaChunks.values()) this.releaseCanvas(c);
      this.pyArenaChunks.clear();
      this.pyArenaChunkVersion = '';
      for (const c of this.pyLedCache.values()) this.releaseCanvas(c);
      this.pyLedCache.clear();
      for (const c of this.pyJerseyCache.values()) this.releaseCanvas(c);
      this.pyJerseyCache.clear();
      this.pyScreenImgCache.clear();
    }
    if (activeMode !== 'OPEN_WORLD') {
      for (const c of this.sportsCityChunks.values()) this.releaseCanvas(c);
      this.sportsCityChunks.clear();
      this.sportsCityChunkVersion = '';
    }
  }

  private getPyScreenImg(src: string | null | undefined): HTMLImageElement | null {
    if (!src || src === '__KEEP__') return null;
    const existing = this.pyScreenImgCache.get(src);
    if (existing) {
      return existing.complete && existing.naturalWidth > 0 ? existing : null;
    }
    if (this.pyScreenImgCache.size >= 12) {
      const oldest = this.pyScreenImgCache.keys().next().value;
      if (oldest) this.pyScreenImgCache.delete(oldest);
    }
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.referrerPolicy = 'no-referrer';
    img.src = src;
    this.pyScreenImgCache.set(src, img);
    return img.complete && img.naturalWidth > 0 ? img : null;
  }

  private drawPyArenaChunked(
    ctx: CanvasRenderingContext2D,
    sim: GameSimulation,
    viewW: number,
    viewH: number
  ): void {
    const CHUNK_W = 640;
    const CHUNK_H = 660;
    const versionKey = `PYARENA_PX_V12_${FONTS_READY_VERSION}`;
    if (this.pyArenaChunkVersion !== versionKey) {
      for (const c of this.pyArenaChunks.values()) this.releaseCanvas(c);
      this.pyArenaChunks.clear();
      this.pyArenaChunkVersion = versionKey;
    }

    const cols = Math.ceil(sim.world.width / CHUNK_W);
    const rows = Math.ceil(sim.world.height / CHUNK_H);
    const cMin = Math.max(0, Math.floor((this.camera.x - 40) / CHUNK_W));
    const cMax = Math.min(cols - 1, Math.floor((this.camera.x + viewW + 40) / CHUNK_W));
    const rMin = Math.max(0, Math.floor((this.camera.y - 40) / CHUNK_H));
    const rMax = Math.min(rows - 1, Math.floor((this.camera.y + viewH + 40) / CHUNK_H));

    for (let ry = rMin; ry <= rMax; ry++) {
      for (let cx = cMin; cx <= cMax; cx++) {
        const key = `${cx}_${ry}`;
        let chunk = this.pyArenaChunks.get(key);
        if (chunk) {
          // Refresh LRU position
          this.pyArenaChunks.delete(key);
          this.pyArenaChunks.set(key, chunk);
        } else {
          const cw = Math.min(CHUNK_W, sim.world.width - cx * CHUNK_W);
          const ch = Math.min(CHUNK_H, sim.world.height - ry * CHUNK_H);
          chunk = document.createElement('canvas');
          chunk.width = cw;
          chunk.height = ch;
          const offCtx = chunk.getContext('2d', { alpha: false });
          if (offCtx) {
            offCtx.imageSmoothingEnabled = false;
            offCtx.save();
            offCtx.translate(-cx * CHUNK_W, -ry * CHUNK_H);
            this.bakePyArenaStadium(offCtx, sim, cx * CHUNK_W, ry * CHUNK_H, cw, ch);
            offCtx.restore();
          }
          this.pyArenaChunks.set(key, chunk);
          if (this.pyArenaChunks.size > 24) {
            const oldestKey = this.pyArenaChunks.keys().next().value;
            if (oldestKey !== undefined) {
              const old = this.pyArenaChunks.get(oldestKey);
              if (old) this.releaseCanvas(old);
              this.pyArenaChunks.delete(oldestKey);
            }
          }
        }
        ctx.drawImage(chunk, cx * CHUNK_W, ry * CHUNK_H);
      }
    }
  }

  private getOrBuildCache(
    key: string,
    w: number,
    h: number,
    drawFn: (offCtx: CanvasRenderingContext2D) => void,
    opaque = false
  ): HTMLCanvasElement {
    let canvas = this.cache.get(key);
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const offCtx = canvas.getContext('2d', opaque ? { alpha: false } : undefined);
      if (offCtx) {
        offCtx.imageSmoothingEnabled = false;
        drawFn(offCtx);
      }
      this.cache.set(key, canvas);
    }
    return canvas;
  }

  /** Build crisp 16x16 pixel-art block sprite scaled 2x to 32x32 */
  private getBlockTile(kind: string): HTMLCanvasElement {
    return this.getOrBuildCache(`BLK_${kind}`, TILE_SIZE, TILE_SIZE, (c) => {
      const p = 2; // 16x16 pixel grid
      const px = (x: number, y: number, w: number, h: number, col: string) => {
        c.fillStyle = col;
        c.fillRect(x * p, y * p, w * p, h * p);
      };

      if (kind === 'wood') {
        px(0, 0, 16, 16, '#8b613b');
        // 4 horizontal plank seams
        for (const row of [0, 4, 8, 12]) {
          px(0, row, 16, 1, '#5e3f23');
          px(0, row + 1, 16, 1, '#a4764c');
        }
        // Vertical plank splits & grain speckles
        px(6, 1, 1, 3, '#5e3f23');
        px(12, 5, 1, 3, '#5e3f23');
        px(4, 9, 1, 3, '#5e3f23');
        px(10, 13, 1, 3, '#5e3f23');
        px(2, 2, 2, 1, '#714d2c');
        px(9, 6, 2, 1, '#714d2c');
        px(7, 10, 3, 1, '#714d2c');
        // 3D bottom lip
        px(0, 14, 16, 2, '#54381f');
      } else if (kind === 'stone') {
        px(0, 0, 16, 16, '#64748b');
        // Cobblestone mortar lines & stone blocks
        px(0, 0, 16, 1, '#334155');
        px(0, 5, 16, 1, '#334155');
        px(0, 10, 16, 1, '#334155');
        px(5, 1, 1, 4, '#334155');
        px(11, 6, 1, 4, '#334155');
        px(7, 11, 1, 4, '#334155');
        // Highlights & shadows
        px(1, 1, 4, 1, '#94a3b8');
        px(7, 2, 7, 1, '#94a3b8');
        px(2, 6, 8, 1, '#94a3b8');
        px(12, 7, 3, 1, '#94a3b8');
        px(1, 11, 5, 1, '#94a3b8');
        px(9, 12, 5, 1, '#94a3b8');
        px(0, 14, 16, 2, '#334155');
      } else if (kind === 'grass') {
        px(0, 0, 16, 12, '#4e9138');
        px(0, 12, 16, 4, '#6e492c');
        // Overhanging pixel moss fringe
        px(1, 12, 2, 1, '#3f7b2c');
        px(5, 12, 3, 2, '#3f7b2c');
        px(10, 12, 2, 1, '#3f7b2c');
        px(13, 12, 2, 2, '#3f7b2c');
        // Grass blade pixels
        px(2, 2, 2, 1, '#68b54c');
        px(8, 4, 1, 2, '#68b54c');
        px(12, 7, 2, 1, '#3f7b2c');
        px(4, 8, 2, 1, '#68b54c');
        // Dirt pebbles
        px(3, 14, 2, 1, '#52341d');
        px(11, 14, 2, 1, '#855a37');
      } else {
        // Woven Wool Blocks
        const baseMap: Record<string, string> = {
          wool_red: '#ef4444',
          wool_blue: '#3b82f6',
          wool_green: '#22c55e',
          wool_yellow: '#eab308',
        };
        const base = baseMap[kind] || '#cbd5e1';
        const hi = shiftHex(base, 24);
        const sh = shiftHex(base, -34);
        px(0, 0, 16, 16, base);
        // Subtle woven knit pattern
        for (let x = 0; x < 16; x += 2) {
          for (let y = 0; y < 14; y += 2) {
            if (((x + y) & 2) === 0) px(x, y, 1, 1, hi);
            else px(x + 1, y + 1, 1, 1, sh);
          }
        }
        px(0, 14, 16, 2, sh);
        c.strokeStyle = 'rgba(0,0,0,0.35)';
        c.lineWidth = 2;
        c.strokeRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);
      }
    });
  }

  /** Pre-baked 2.5D molded stadium bucket seat sprites (cached once for ultra-fast chunk stamping) */
  private getPySeatSprite(
    kind: 'south_green' | 'south_dark' | 'south_white' | 'east_green' | 'east_dark' | 'east_white' | 'vip_gold'
  ): HTMLCanvasElement {
    const isEast = kind.startsWith('east_');
    const isVip = kind === 'vip_gold';
    const w = isVip ? 22 : isEast ? 16 : 18;
    const h = isVip ? 20 : isEast ? 18 : 16;
    return this.getOrBuildCache(`BLK_PY_SEAT_V5_${kind}`, w, h, (c) => {
      if (isVip) {
        // 22x20 Gold & Black executive cushioned VIP seat
        c.fillStyle = '#05070c';
        c.fillRect(0, 1, 22, 19);
        // Gold armrests
        c.fillStyle = '#ca8a04';
        c.fillRect(0, 5, 3, 13);
        c.fillRect(19, 5, 3, 13);
        c.fillStyle = '#fde047';
        c.fillRect(0, 5, 2, 10);
        c.fillRect(20, 5, 2, 10);
        // Curved tall leather backrest
        c.fillStyle = '#111827';
        c.fillRect(3, 1, 16, 9);
        c.fillStyle = '#eab308';
        c.fillRect(4, 1, 14, 2);
        c.fillRect(7, 4, 8, 3); // golden headrest crest
        // Quilted obsidian seat cushion
        c.fillStyle = '#1e293b';
        c.fillRect(3, 10, 16, 8);
        c.fillStyle = '#0f172a';
        c.fillRect(4, 11, 14, 5);
        c.fillStyle = '#ca8a04';
        c.fillRect(4, 16, 14, 2);
        return;
      }

      const palette =
        kind.endsWith('_white')
          ? { back: '#f8fafc', hi: '#ffffff', pan: '#cbd5e1', lip: '#94a3b8', arm: '#475569' }
          : kind.endsWith('_dark')
          ? { back: '#15803d', hi: '#22c55e', pan: '#14532d', lip: '#0f3d21', arm: '#0f172a' }
          : { back: '#16a34a', hi: '#4ade80', pan: '#15803d', lip: '#166534', arm: '#0f172a' };

      if (isEast) {
        // 16x18 West-facing molded stadium seat (backrest on East/right, cushion facing Pitch on West/left)
        c.fillStyle = '#05070c';
        c.fillRect(1, 1, 14, 16);
        // Armrests top & bottom
        c.fillStyle = palette.arm;
        c.fillRect(2, 1, 8, 2);
        c.fillRect(2, 15, 8, 2);
        // Molded backrest (right side)
        c.fillStyle = palette.back;
        c.fillRect(9, 2, 6, 14);
        c.fillStyle = palette.hi;
        c.fillRect(13, 3, 2, 12);
        // Folded/contoured seat pan (left side facing pitch)
        c.fillStyle = palette.pan;
        c.fillRect(2, 3, 7, 12);
        c.fillStyle = palette.lip;
        c.fillRect(2, 3, 2, 12);
        // Center ergonomic ridge
        c.fillStyle = palette.hi;
        c.fillRect(4, 8, 5, 2);
      } else {
        // 18x16 Pitch-facing molded stadium seat
        c.fillStyle = '#05070c';
        c.fillRect(1, 1, 16, 15);
        // Side armrests
        c.fillStyle = palette.arm;
        c.fillRect(1, 5, 2, 9);
        c.fillRect(15, 5, 2, 9);
        // Curved backrest top
        c.fillStyle = palette.back;
        c.fillRect(2, 1, 14, 7);
        c.fillStyle = palette.hi;
        c.fillRect(3, 1, 12, 2);
        // Ergonomic backrest seam
        c.fillStyle = palette.pan;
        c.fillRect(8, 3, 2, 4);
        // Molded seat cushion pan
        c.fillStyle = palette.pan;
        c.fillRect(3, 8, 12, 6);
        c.fillStyle = palette.lip;
        c.fillRect(3, 12, 12, 2);
      }
    });
  }

  public screenToWorld(canvas: HTMLCanvasElement, clientX: number, clientY: number): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
    return {
      x: (clientX - rect.left) * scaleX + Math.round(this.camera.x),
      y: (clientY - rect.top) * scaleY + Math.round(this.camera.y),
    };
  }

  /** Build crisp 24x16 pixel-art national flag sprite with dark outline (102+ unique countries) */
  private getPyCountryFlagSprite(code: string): HTMLCanvasElement {
    return this.getOrBuildCache(`FLAG_${code}`, 24, 16, (c) => {
      c.fillStyle = '#090b10';
      c.fillRect(0, 0, 24, 16);
      const w = 22;
      const h = 14;
      const ox = 1;
      const oy = 1;
      const fill = (col: string) => {
        c.fillStyle = col;
        c.fillRect(ox, oy, w, h);
      };
      const h2 = (c1: string, c2: string) => {
        c.fillStyle = c1;
        c.fillRect(ox, oy, w, 7);
        c.fillStyle = c2;
        c.fillRect(ox, oy + 7, w, 7);
      };
      const h3 = (c1: string, c2: string, c3: string) => {
        c.fillStyle = c1;
        c.fillRect(ox, oy, w, 5);
        c.fillStyle = c2;
        c.fillRect(ox, oy + 5, w, 4);
        c.fillStyle = c3;
        c.fillRect(ox, oy + 9, w, 5);
      };
      const v2 = (c1: string, c2: string) => {
        c.fillStyle = c1;
        c.fillRect(ox, oy, 11, h);
        c.fillStyle = c2;
        c.fillRect(ox + 11, oy, 11, h);
      };
      const v3 = (c1: string, c2: string, c3: string) => {
        c.fillStyle = c1;
        c.fillRect(ox, oy, 7, h);
        c.fillStyle = c2;
        c.fillRect(ox + 7, oy, 8, h);
        c.fillStyle = c3;
        c.fillRect(ox + 15, oy, 7, h);
      };
      const tri = (col: string, widthPx = 8) => {
        c.fillStyle = col;
        for (let cx = 0; cx < widthPx; cx++) {
          const inset = Math.floor((cx * 7) / widthPx);
          c.fillRect(ox + cx, oy + inset, 1, h - inset * 2);
        }
      };
      const nordic = (bg: string, outer: string, inner?: string) => {
        fill(bg);
        c.fillStyle = outer;
        c.fillRect(ox + 6, oy, 4, h);
        c.fillRect(ox, oy + 5, w, 4);
        if (inner) {
          c.fillStyle = inner;
          c.fillRect(ox + 7, oy, 2, h);
          c.fillRect(ox, oy + 6, w, 2);
        }
      };
      const unionCanton = (stripeCols: string[], cantonCol = '#1e3a8a') => {
        for (let r = 0; r < h; r++) {
          c.fillStyle = stripeCols[Math.floor(r / 2) % stripeCols.length];
          c.fillRect(ox, oy + r, w, 1);
        }
        c.fillStyle = cantonCol;
        c.fillRect(ox, oy, 10, 7);
        c.fillStyle = '#ffffff';
        c.fillRect(ox + 2, oy + 2, 2, 2);
        c.fillRect(ox + 6, oy + 2, 2, 2);
      };
      const dot = (dx: number, dy: number, dw: number, dh: number, col: string) => {
        c.fillStyle = col;
        c.fillRect(ox + dx, oy + dy, dw, dh);
      };

      switch (code) {
        // --- 22 ARAB COUNTRIES ---
        case 'SA': fill('#15803d'); dot(4, 4, 14, 2, '#ffffff'); dot(6, 7, 10, 1, '#ffffff'); dot(5, 9, 12, 2, '#ffffff'); dot(15, 8, 1, 4, '#ffffff'); break;
        case 'PS': h3('#0f172a', '#ffffff', '#16a34a'); tri('#dc2626'); break;
        case 'YE': h3('#dc2626', '#ffffff', '#0f172a'); break;
        case 'EG': h3('#dc2626', '#ffffff', '#0f172a'); dot(10, 6, 2, 2, '#eab308'); break;
        case 'AE': h3('#16a34a', '#ffffff', '#0f172a'); dot(0, 0, 6, h, '#dc2626'); break;
        case 'QA': fill('#7f1d1d'); dot(0, 0, 6, h, '#ffffff'); for (let y = 0; y < h; y += 2) dot(6, y, 2, 1, '#ffffff'); break;
        case 'MA': fill('#dc2626'); dot(9, 6, 4, 2, '#15803d'); dot(10, 5, 2, 4, '#15803d'); break;
        case 'IQ': h3('#dc2626', '#ffffff', '#0f172a'); dot(6, 6, 10, 2, '#15803d'); break;
        case 'JO': h3('#0f172a', '#ffffff', '#16a34a'); tri('#dc2626'); dot(2, 6, 2, 2, '#ffffff'); break;
        case 'KW': h3('#16a34a', '#ffffff', '#dc2626'); tri('#0f172a', 7); break;
        case 'DZ': v2('#15803d', '#ffffff'); dot(9, 5, 4, 4, '#dc2626'); dot(11, 6, 2, 2, '#ffffff'); break;
        case 'TN': fill('#dc2626'); dot(8, 4, 6, 6, '#ffffff'); dot(10, 5, 3, 4, '#dc2626'); dot(12, 6, 1, 2, '#ffffff'); break;
        case 'OM': h3('#ffffff', '#dc2626', '#16a34a'); dot(0, 0, 6, h, '#dc2626'); dot(2, 2, 2, 2, '#ffffff'); break;
        case 'BH': fill('#dc2626'); dot(0, 0, 6, h, '#ffffff'); for (let y = 0; y < h; y += 2) dot(6, y, 2, 1, '#ffffff'); break;
        case 'LB': fill('#dc2626'); dot(0, 4, w, 6, '#ffffff'); dot(9, 5, 4, 4, '#15803d'); dot(10, 8, 2, 2, '#78350f'); break;
        case 'SY': h3('#16a34a', '#ffffff', '#0f172a'); dot(4, 6, 2, 2, '#dc2626'); dot(10, 6, 2, 2, '#dc2626'); dot(16, 6, 2, 2, '#dc2626'); break;
        case 'LY': fill('#0f172a'); dot(0, 0, w, 4, '#dc2626'); dot(0, 10, w, 4, '#16a34a'); dot(10, 5, 3, 4, '#ffffff'); break;
        case 'SD': h3('#dc2626', '#ffffff', '#0f172a'); tri('#15803d'); break;
        case 'MR': fill('#15803d'); dot(0, 0, w, 2, '#dc2626'); dot(0, 12, w, 2, '#dc2626'); dot(9, 5, 4, 3, '#facc15'); break;
        case 'SO': fill('#38bdf8'); dot(10, 5, 2, 4, '#ffffff'); dot(9, 6, 4, 2, '#ffffff'); break;
        case 'DJ': h2('#38bdf8', '#16a34a'); tri('#ffffff'); dot(2, 6, 2, 2, '#dc2626'); break;
        case 'KM': fill('#3b82f6'); dot(0, 0, w, 3, '#facc15'); dot(0, 3, w, 4, '#ffffff'); dot(0, 7, w, 4, '#dc2626'); tri('#16a34a'); dot(2, 6, 2, 2, '#ffffff'); break;

        // --- EUROPE ---
        case 'DE': h3('#0f172a', '#dc2626', '#facc15'); break;
        case 'ES': fill('#facc15'); dot(0, 0, w, 4, '#dc2626'); dot(0, 10, w, 4, '#dc2626'); dot(5, 5, 3, 4, '#991b1b'); break;
        case 'FR': v3('#1d4ed8', '#ffffff', '#dc2626'); break;
        case 'GB': fill('#1e3a8a'); dot(9, 0, 4, h, '#ffffff'); dot(0, 5, w, 4, '#ffffff'); dot(10, 0, 2, h, '#dc2626'); dot(0, 6, w, 2, '#dc2626'); break;
        case 'PT': fill('#dc2626'); dot(0, 0, 8, h, '#15803d'); dot(6, 5, 4, 4, '#facc15'); break;
        case 'IT': v3('#16a34a', '#ffffff', '#dc2626'); break;
        case 'NL': h3('#dc2626', '#ffffff', '#1d4ed8'); break;
        case 'BE': v3('#0f172a', '#facc15', '#dc2626'); break;
        case 'HR': h3('#dc2626', '#ffffff', '#1d4ed8'); dot(9, 5, 4, 4, '#dc2626'); dot(10, 6, 2, 2, '#ffffff'); break;
        case 'CH': fill('#dc2626'); dot(9, 3, 4, 8, '#ffffff'); dot(7, 5, 8, 4, '#ffffff'); break;
        case 'AT': h3('#dc2626', '#ffffff', '#dc2626'); break;
        case 'PL': h2('#ffffff', '#dc2626'); break;
        case 'SE': nordic('#1d4ed8', '#facc15'); break;
        case 'NO': nordic('#dc2626', '#ffffff', '#1e3a8a'); break;
        case 'DK': nordic('#dc2626', '#ffffff'); break;
        case 'FI': nordic('#ffffff', '#1d4ed8'); break;
        case 'IE': v3('#16a34a', '#ffffff', '#f97316'); break;
        case 'GR': for (let r = 0; r < h; r++) { dot(0, r, w, 1, Math.floor(r / 2) % 2 === 0 ? '#1d4ed8' : '#ffffff'); } dot(0, 0, 9, 8, '#1d4ed8'); dot(4, 0, 2, 8, '#ffffff'); dot(0, 3, 9, 2, '#ffffff'); break;
        case 'UA': h2('#2563eb', '#facc15'); break;
        case 'RO': v3('#1e3a8a', '#facc15', '#dc2626'); break;
        case 'CZ': h2('#ffffff', '#dc2626'); tri('#1d4ed8'); break;
        case 'HU': h3('#dc2626', '#ffffff', '#15803d'); break;
        case 'RS': h3('#dc2626', '#1d4ed8', '#ffffff'); dot(6, 5, 3, 4, '#facc15'); break;
        case 'TR': fill('#dc2626'); dot(7, 4, 4, 6, '#ffffff'); dot(9, 5, 3, 4, '#dc2626'); dot(13, 6, 2, 2, '#ffffff'); break;
        case 'RU': h3('#ffffff', '#1d4ed8', '#dc2626'); break;
        case 'IS': nordic('#1e3a8a', '#ffffff', '#dc2626'); break;
        case 'SK': h3('#ffffff', '#1d4ed8', '#dc2626'); dot(5, 5, 4, 4, '#dc2626'); dot(6, 6, 2, 2, '#ffffff'); break;
        case 'BG': h3('#ffffff', '#15803d', '#dc2626'); break;
        case 'AL': fill('#dc2626'); dot(9, 5, 4, 4, '#0f172a'); break;
        case 'BA': fill('#1e3a8a'); dot(8, 0, 8, 10, '#facc15'); dot(5, 2, 2, 2, '#ffffff'); dot(7, 6, 2, 2, '#ffffff'); dot(9, 10, 2, 2, '#ffffff'); break;
        case 'SI': h3('#ffffff', '#1d4ed8', '#dc2626'); dot(5, 4, 3, 3, '#38bdf8'); break;
        case 'SC': fill('#1d4ed8'); for (let i = 0; i < h; i++) { const x = Math.round((i * (w - 2)) / (h - 1)); dot(x, i, 2, 1, '#ffffff'); dot(w - 2 - x, i, 2, 1, '#ffffff'); } break;
        case 'CY': fill('#ffffff'); dot(7, 5, 8, 4, '#d97706'); dot(8, 10, 6, 1, '#15803d'); break;
        case 'LU': h3('#dc2626', '#ffffff', '#38bdf8'); break;

        // --- AMERICAS ---
        case 'BR': fill('#16a34a'); dot(6, 4, 10, 6, '#facc15'); dot(8, 2, 6, 10, '#facc15'); dot(9, 5, 4, 4, '#1d4ed8'); break;
        case 'AR': h3('#38bdf8', '#ffffff', '#38bdf8'); dot(10, 6, 2, 2, '#eab308'); break;
        case 'US': unionCanton(['#dc2626', '#ffffff']); break;
        case 'CA': fill('#dc2626'); dot(6, 0, 10, h, '#ffffff'); dot(9, 4, 4, 6, '#dc2626'); break;
        case 'MX': v3('#15803d', '#ffffff', '#dc2626'); dot(10, 6, 2, 2, '#78350f'); break;
        case 'UY': for (let r = 0; r < h; r++) dot(0, r, w, 1, Math.floor(r / 2) % 2 === 0 ? '#ffffff' : '#1d4ed8'); dot(0, 0, 8, 7, '#ffffff'); dot(3, 2, 3, 3, '#facc15'); break;
        case 'CO': fill('#facc15'); dot(0, 7, w, 4, '#1d4ed8'); dot(0, 11, w, 3, '#dc2626'); break;
        case 'CL': h2('#ffffff', '#dc2626'); dot(0, 0, 8, 7, '#1e3a8a'); dot(3, 2, 2, 2, '#ffffff'); break;
        case 'PE': v3('#dc2626', '#ffffff', '#dc2626'); dot(10, 6, 2, 2, '#facc15'); break;
        case 'EC': fill('#facc15'); dot(0, 7, w, 4, '#1d4ed8'); dot(0, 11, w, 3, '#dc2626'); dot(10, 5, 2, 3, '#78350f'); break;
        case 'VE': h3('#facc15', '#1e3a8a', '#dc2626'); dot(8, 6, 6, 1, '#ffffff'); break;
        case 'PY': h3('#dc2626', '#ffffff', '#1d4ed8'); dot(10, 6, 2, 2, '#facc15'); break;
        case 'CR': fill('#1e3a8a'); dot(0, 3, w, 8, '#ffffff'); dot(0, 5, w, 4, '#dc2626'); break;
        case 'JM': fill('#16a34a'); for (let i = 0; i < h; i++) { const x = Math.round((i * (w - 3)) / (h - 1)); dot(x, i, 3, 1, '#facc15'); dot(w - 3 - x, i, 3, 1, '#facc15'); } dot(0, 4, 4, 6, '#0f172a'); dot(18, 4, 4, 6, '#0f172a'); break;
        case 'PA': h2('#ffffff', '#1d4ed8'); dot(11, 0, 11, 7, '#dc2626'); dot(0, 7, 11, 7, '#1d4ed8'); dot(4, 2, 2, 2, '#1d4ed8'); dot(16, 10, 2, 2, '#dc2626'); break;
        case 'BO': h3('#dc2626', '#facc15', '#16a34a'); break;
        case 'HN': h3('#0284c7', '#ffffff', '#0284c7'); dot(9, 6, 4, 2, '#0284c7'); break;
        case 'CU': for (let r = 0; r < h; r++) dot(0, r, w, 1, Math.floor(r / 3) % 2 === 0 ? '#1d4ed8' : '#ffffff'); tri('#dc2626'); dot(2, 6, 2, 2, '#ffffff'); break;

        // --- ASIA & OCEANIA ---
        case 'JP': fill('#ffffff'); dot(8, 4, 6, 6, '#dc2626'); break;
        case 'KR': fill('#ffffff'); dot(9, 4, 4, 3, '#dc2626'); dot(9, 7, 4, 3, '#1d4ed8'); dot(4, 3, 2, 2, '#0f172a'); dot(16, 9, 2, 2, '#0f172a'); break;
        case 'AU': fill('#1e3a8a'); dot(0, 0, 10, 7, '#1e3a8a'); dot(4, 0, 2, 7, '#ffffff'); dot(0, 2, 10, 2, '#ffffff'); dot(5, 0, 1, 7, '#dc2626'); dot(15, 4, 2, 2, '#ffffff'); dot(17, 8, 2, 2, '#ffffff'); dot(4, 10, 2, 2, '#ffffff'); break;
        case 'NZ': fill('#1e3a8a'); dot(4, 0, 2, 7, '#ffffff'); dot(0, 2, 10, 2, '#ffffff'); dot(5, 0, 1, 7, '#dc2626'); dot(15, 3, 2, 2, '#dc2626'); dot(17, 7, 2, 2, '#dc2626'); dot(15, 10, 2, 2, '#dc2626'); break;
        case 'ID': h2('#dc2626', '#ffffff'); break;
        case 'MY': unionCanton(['#dc2626', '#ffffff'], '#1e3a8a'); dot(3, 2, 3, 3, '#facc15'); break;
        case 'TH': fill('#dc2626'); dot(0, 2, w, 10, '#ffffff'); dot(0, 4, w, 6, '#1e3a8a'); break;
        case 'VN': fill('#dc2626'); dot(9, 5, 4, 4, '#facc15'); break;
        case 'IN': h3('#f97316', '#ffffff', '#16a34a'); dot(10, 6, 2, 2, '#1d4ed8'); break;
        case 'PK': fill('#15803d'); dot(0, 0, 6, h, '#ffffff'); dot(12, 4, 4, 6, '#ffffff'); dot(13, 5, 3, 4, '#15803d'); dot(15, 6, 1, 2, '#ffffff'); break;
        case 'CN': fill('#dc2626'); dot(3, 2, 3, 3, '#facc15'); dot(7, 2, 1, 1, '#facc15'); dot(7, 5, 1, 1, '#facc15'); break;
        case 'UZ': h3('#0284c7', '#ffffff', '#16a34a'); dot(0, 4, w, 1, '#dc2626'); dot(0, 9, w, 1, '#dc2626'); dot(3, 1, 2, 2, '#ffffff'); break;
        case 'IR': h3('#16a34a', '#ffffff', '#dc2626'); dot(10, 6, 2, 2, '#dc2626'); break;
        case 'KZ': fill('#0ea5e9'); dot(9, 5, 4, 4, '#facc15'); dot(1, 2, 2, 10, '#facc15'); break;
        case 'PH': h2('#1d4ed8', '#dc2626'); tri('#ffffff'); dot(2, 6, 2, 2, '#facc15'); break;
        case 'SG': h2('#dc2626', '#ffffff'); dot(3, 2, 3, 3, '#ffffff'); dot(4, 2, 2, 2, '#dc2626'); dot(7, 2, 2, 2, '#ffffff'); break;

        // --- AFRICA ---
        case 'SN': v3('#15803d', '#facc15', '#dc2626'); dot(10, 6, 2, 2, '#15803d'); break;
        case 'NG': v3('#15803d', '#ffffff', '#15803d'); break;
        case 'CM': v3('#15803d', '#dc2626', '#facc15'); dot(10, 6, 2, 2, '#facc15'); break;
        case 'GH': h3('#dc2626', '#facc15', '#15803d'); dot(10, 6, 2, 2, '#0f172a'); break;
        case 'CI': v3('#f97316', '#ffffff', '#15803d'); break;
        case 'ZA': h2('#dc2626', '#1d4ed8'); dot(0, 5, w, 4, '#15803d'); tri('#0f172a'); break;
        case 'KE': h3('#0f172a', '#dc2626', '#15803d'); dot(0, 4, w, 1, '#ffffff'); dot(0, 9, w, 1, '#ffffff'); dot(10, 5, 2, 4, '#ffffff'); break;
        case 'ET': h3('#15803d', '#facc15', '#dc2626'); dot(9, 5, 4, 4, '#1d4ed8'); dot(10, 6, 2, 2, '#facc15'); break;
        case 'TZ': fill('#16a34a'); dot(0, 7, w, 7, '#0284c7'); for (let i = 0; i < h; i++) { const x = Math.round(((h - 1 - i) * (w - 4)) / (h - 1)); dot(x, i, 4, 1, '#0f172a'); } break;
        case 'ML': v3('#15803d', '#facc15', '#dc2626'); break;
        case 'BF': h2('#dc2626', '#15803d'); dot(10, 6, 2, 2, '#facc15'); break;
        default: v3('#dc2626', '#facc15', '#15803d'); break; // GN
      }
    });
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    sim: GameSimulation,
    npcNames: Record<string, string>,
    voiceLevels?: Record<string, number>,
    dt = 1 / 60,
    shotCharge = 0,
    ballCam = false
  ): void {
    ctx.imageSmoothingEnabled = false;

    const human = sim.getHuman();
    let focusX = human ? human.x : sim.world.width / 2;
    let focusY = human ? human.y : sim.world.height / 2;

    let trackingBall = false;
    if (ballCam && !sim.world.isVoidWorld && sim.balls.length > 0 && sim.phase !== 'WAITING') {
      let focusBall = sim.balls[0];
      if (sim.mode === 'POTATOLIGA_PYARENA') {
        const useReserve = Boolean(human && human.x > 3040);
        focusBall =
          sim.balls.find((b) =>
            useReserve ? b.id === 'pyarena_reserve_ball' : b.id === 'pyarena_ball'
          ) || sim.balls[0];
      } else if (sim.balls.length > 1 && human) {
        let bestDist = Infinity;
        for (let i = 0; i < sim.balls.length; i++) {
          const b = sim.balls[i];
          const d = Math.hypot(b.x - human.x, b.y - human.y);
          if (d < bestDist) {
            bestDist = d;
            focusBall = b;
          }
        }
      }
      if (focusBall) {
        focusX = focusBall.x;
        focusY = focusBall.y;
        trackingBall = true;
      }
    }

    const targetCamX = focusX - width / 2;
    const targetCamY = focusY - height / 2;

    if (this.camera.x === 0 && this.camera.y === 0) {
      this.camera.x = targetCamX;
      this.camera.y = targetCamY;
    } else {
      const camBlend = 1 - Math.exp(-(trackingBall ? 9.5 : 15) * Math.min(0.05, dt));
      this.camera.x += (targetCamX - this.camera.x) * camBlend;
      this.camera.y += (targetCamY - this.camera.y) * camBlend;
    }

    if (sim.world.width > width) {
      this.camera.x = Math.max(-40, Math.min(sim.world.width - width + 40, this.camera.x));
    } else {
      this.camera.x = (sim.world.width - width) / 2;
    }
    if (sim.world.height > height) {
      this.camera.y = Math.max(-40, Math.min(sim.world.height - height + 40, this.camera.y));
    } else {
      this.camera.y = (sim.world.height - height) / 2;
    }

    const nowRenderMs = performance.now();
    const renderDt =
      this.lastCelebrationFrameMs > 0
        ? Math.min(0.05, Math.max(0.001, (nowRenderMs - this.lastCelebrationFrameMs) / 1000))
        : Math.min(0.05, dt);
    this.lastCelebrationFrameMs = nowRenderMs;
    this.updateStadiumFireworks(sim, width, height, renderDt);

    const totalShake = Math.min(18, sim.shakeIntensity + this.localFireworkShake);
    const shakeWave = totalShake > 0 ? Math.sin(nowRenderMs * 0.085) * totalShake * 0.38 : 0;
    const shakeX =
      totalShake > 0 ? Math.round((Math.random() - 0.5) * totalShake * 1.7 + shakeWave) : 0;
    const shakeY =
      totalShake > 0 ? Math.round((Math.random() - 0.5) * totalShake * 1.7 - shakeWave * 0.7) : 0;

    // Pixel backdrop (Starry Void or Dark Grass Outer Margin)
    if (sim.world.isVoidWorld || sim.phase === 'WAITING') {
      this.drawPixelStarfield(ctx, width, height);
    } else {
      ctx.fillStyle = '#192918';
      ctx.fillRect(0, 0, width, height);
    }

    ctx.save();
    this.renderOffsetX = Math.round(-this.camera.x + shakeX);
    this.renderOffsetY = Math.round(-this.camera.y + shakeY);
    ctx.translate(this.renderOffsetX, this.renderOffsetY);
    this.pruneWorldCaches(sim.mode);

    if (sim.mode === 'LOBBY') {
      const bg = this.getOrBuildCache(
        `LOBBY_PX_V10_CIRCLE_${FONTS_READY_VERSION}`,
        sim.world.width,
        sim.world.height,
        (c) => this.bakeLobbyWorld(c, sim.world.width, sim.world.height)
      );
      this.drawBlitSlice(ctx, bg, width, height);
      this.drawLobbyMonumentDetails(ctx);
      this.drawLobbyNpcs(ctx, sim, npcNames);
    } else if (sim.mode === 'POTATOLIGA_PYARENA') {
      this.drawPyArenaChunked(ctx, sim, width, height);
      this.drawPyArenaDynamic(ctx, sim, width, height);
    } else if (sim.mode === 'OPEN_WORLD') {
      this.drawSportsCityChunked(ctx, sim, width, height);
      this.drawOpenWorldScoreboards(ctx, sim, width, height);
      this.drawSportsCityDynamic(ctx, sim, width, height);
    } else if (sim.world.isVoidWorld) {
      this.drawVoidWorld(ctx, sim, width, height);
      if (sim.phase === 'PLAYING' && human && human.alive && human.blocks > 0) {
        const target = sim.getPlacementTile(human);
        if (target) {
          const tx = target.gx * TILE_SIZE;
          const ty = target.gy * TILE_SIZE;
          const pulse = Math.floor(performance.now() / 240) % 2 === 0;
          ctx.save();
          ctx.fillStyle = pulse ? 'rgba(250, 204, 21, 0.16)' : 'rgba(56, 189, 248, 0.14)';
          ctx.fillRect(tx + 2, ty + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          ctx.strokeStyle = pulse ? '#fde047' : '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(tx + 1, ty + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.restore();
        }
      }
    } else if (sim.mode === 'BALL_TAG') {
      const bg = this.getOrBuildCache('BALL_TAG_PX_V1', sim.world.width, sim.world.height, (c) =>
        this.bakeBallTagArena(c, sim), true
      );
      this.drawBlitSlice(ctx, bg, width, height);
      this.drawBallTagDynamic(ctx, sim);
    } else if (sim.mode === 'BRAIN_QUIZ') {
      const bg = this.getOrBuildCache('BRAIN_QUIZ_PX_V1', sim.world.width, sim.world.height, (c) =>
        this.bakeBrainQuizStage(c, sim), true
      );
      this.drawBlitSlice(ctx, bg, width, height);
    } else if (sim.mode === 'PY_BASKET') {
      const bg = this.getOrBuildCache('PY_BASKET_PX_V1', sim.world.width, sim.world.height, (c) =>
        this.bakePyBasketArena(c, sim), true
      );
      this.drawBlitSlice(ctx, bg, width, height);
      this.drawPyBasketDynamic(ctx, sim);
    } else if (sim.mode === 'ROCKET_GHALABA') {
      const bg = this.getOrBuildCache('ROCKET_GHALABA_PX_V1', sim.world.width, sim.world.height, (c) =>
        this.bakeRocketGhalabaArena(c, sim), true
      );
      this.drawBlitSlice(ctx, bg, width, height);
      this.drawRocketGhalabaDynamic(ctx, sim);
    } else if (sim.mode === 'AHLAM_ALASR') {
      const bg = this.getOrBuildCache('AHLAM_ALASR_PX_V1', sim.world.width, sim.world.height, (c) =>
        this.bakeAhlamAlAsrArena(c, sim), true
      );
      this.drawBlitSlice(ctx, bg, width, height);
    } else if (sim.mode === 'SHROOM_RUSH') {
      const bg = this.getOrBuildCache('SHROOM_RUSH_PX_V1', sim.world.width, sim.world.height, (c) =>
        this.bakeShroomRushArena(c, sim), true
      );
      this.drawBlitSlice(ctx, bg, width, height);
      this.drawShroomRushDynamic(ctx, sim);
    } else if (sim.mode === 'HOT_POTATO_SPORE') {
      const bg = this.getOrBuildCache('HOT_POTATO_PX_V1', sim.world.width, sim.world.height, (c) =>
        this.bakeHotPotatoArena(c, sim), true
      );
      this.drawBlitSlice(ctx, bg, width, height);
      this.drawHotPotatoDynamic(ctx, sim);
    } else if (sim.mode === 'LOGO_BATTLE') {
      const bg = this.getOrBuildCache('LOGO_BATTLE_PX_V1', sim.world.width, sim.world.height, (c) =>
        this.bakeLogoBattleStudio(c, sim), true
      );
      this.drawBlitSlice(ctx, bg, width, height);
    } else if (sim.mode.startsWith('ONE_NET')) {
      const bg = this.getOrBuildCache('ONE_NET_PX_V2', sim.world.width, sim.world.height, (c) =>
        this.bakeOneNetPitch(c, sim), true
      );
      this.drawBlitSlice(ctx, bg, width, height);
    } else {
      const bg = this.getOrBuildCache('SOCCER_PX_V2', sim.world.width, sim.world.height, (c) =>
        this.bakeSoccerPitch(c, sim), true
      );
      this.drawBlitSlice(ctx, bg, width, height);
    }

    if (sim.phase === 'WAITING' && sim.world.waitBox) {
      ctx.fillStyle = 'rgba(7, 10, 18, 0.72)';
      ctx.fillRect(Math.round(this.camera.x) - 50, Math.round(this.camera.y) - 50, width + 100, height + 100);
      const wb = sim.world.waitBox;
      const waitBg = this.getOrBuildCache('WAIT_BOX_PX_V2', wb.w, wb.h, (c) =>
        this.bakeWaitingDiamond(c, wb.w, wb.h)
      );
      ctx.drawImage(waitBg, wb.x, wb.y);
    }

    if (sim.phase !== 'WAITING') {
      for (let i = 0; i < sim.balls.length; i++) {
        const ball = sim.balls[i];
        if (
          ball.x < this.camera.x - 60 ||
          ball.x > this.camera.x + width + 60 ||
          ball.y < this.camera.y - 60 ||
          ball.y > this.camera.y + height + 60
        ) {
          continue;
        }
        if (ball.ballTrailColor && ball.trickTimer && ball.trickTimer > 0) {
          ctx.save();
          ctx.globalAlpha = 0.45;
          ctx.fillStyle = ball.ballTrailColor;
          ctx.fillRect(
            Math.round(ball.x - ball.radius - 5),
            Math.round(ball.y - ball.radius - 5),
            (ball.radius + 5) * 2,
            (ball.radius + 5) * 2
          );
          ctx.restore();
        }
        const ballKind =
          ball.id === 'pyarena_basket_ball' || ball.id === 'py_basket_ball'
            ? 'basketball'
            : ball.id === 'pyarena_tennis_ball'
            ? 'tennis'
            : ball.id === 'pyarena_futsal_ball'
            ? 'futsal'
            : 'soccer';
        drawPixelBall(ctx, ball.x, ball.y, ball.radius, ball.spin, ball.squash, ballKind);
      }
    }

    // Draw visible players sorted by Y (reuse scratch array to avoid GC)
    const minX = this.camera.x - 80;
    const maxX = this.camera.x + width + 80;
    const minY = this.camera.y - 80;
    const maxY = this.camera.y + height + 80;
    this.visibleScratch.length = 0;
    for (let i = 0; i < sim.players.length; i++) {
      const p = sim.players[i];
      if (p.alive && p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY) {
        this.visibleScratch.push(p);
      }
    }
    this.visibleScratch.sort((a, b) => a.y - b.y);

    const isTeamGame =
      sim.mode !== 'LOBBY' &&
      sim.mode !== 'ONE_NET_SOLO' &&
      sim.mode !== 'POTATOLIGA_PYARENA' &&
      sim.mode !== 'BRAIN_QUIZ' &&
      sim.mode !== 'AHLAM_ALASR' &&
      sim.mode !== 'SHROOM_RUSH' &&
      sim.mode !== 'HOT_POTATO_SPORE' &&
      sim.mode !== 'LOGO_BATTLE';
    const showHp = sim.world.isVoidWorld || sim.mode === 'AHLAM_ALASR';

    for (let i = 0; i < this.visibleScratch.length; i++) {
      const p = this.visibleScratch[i];
      const pyActiveTeam =
        sim.mode === 'POTATOLIGA_PYARENA' && sim.pyArena
          ? p.pyKitSide === 'A'
            ? sim.pyArena.teamA
            : p.pyKitSide === 'B'
            ? sim.pyArena.teamB
            : null
          : null;
      const pyScarfTeam =
        sim.mode === 'POTATOLIGA_PYARENA' && sim.pyArena
          ? p.pyScarfSide === 'A'
            ? sim.pyArena.teamA
            : p.pyScarfSide === 'B'
            ? sim.pyArena.teamB
            : null
          : null;
      const pyHatTeam =
        sim.mode === 'POTATOLIGA_PYARENA' && sim.pyArena
          ? p.pyFanHatSide === 'A'
            ? sim.pyArena.teamA
            : p.pyFanHatSide === 'B'
            ? sim.pyArena.teamB
            : null
          : null;
      const pyKitCol = pyActiveTeam?.color;
      const bodyColor = pyKitCol || (isTeamGame ? TEAM_COLORS[p.team] || p.color : p.color);
      if (sim.mode === 'ROCKET_GHALABA' && sim.phase !== 'WAITING') {
        drawPixelRocketCar(ctx, p.x, p.y, p.facing, bodyColor, p.name, {
          isHuman: p.isHuman,
          flipping: Boolean(p.flipTimer && p.flipTimer > 0),
          boosting: Boolean((p.boost ?? 100) < 99 && Math.hypot(p.vx, p.vy) > 300),
          boostPct: Math.max(0, Math.min(1, (p.boost ?? 100) / 100)),
        });
        continue;
      }
      const faceColor = p.skinColor || (p.isKeeper ? '#f5d0a9' : '#dfb48c');
      drawCharacter(ctx, p.x, p.y, p.facing, bodyColor, faceColor, p.number, p.name, {
        hitFlash: p.hitFlashTimer > 0,
        invuln: p.invulnTimer > 0,
        isHuman: p.isHuman,
        showHp,
        hpRatio: p.hp / p.maxHp,
        tagPrefix: p.isKeeper ? '[GK]' : undefined,
        kit: pyKitCol || isTeamGame ? 'solid' : p.kit || 'solid',
        hat: p.hat || 'none',
        hairStyle: p.hairStyle || 'short',
        hairColor: p.hairColor || '#141418',
        rankId: p.rank,
        rankLabel: p.rankLabel,
        rankColors: p.rankColors,
        voiceLevel: voiceLevels?.[p.id],
        emoteId: p.emoteId,
        emoteTimer: p.emoteTimer,
        emoteFlagId: p.emoteFlagId,
        refKit: sim.mode === 'POTATOLIGA_PYARENA' ? p.pyRefKit ?? null : null,
        refCardKind: sim.mode === 'POTATOLIGA_PYARENA' ? p.refCardKind ?? null : null,
        refCardTimer: sim.mode === 'POTATOLIGA_PYARENA' ? p.refCardTimer ?? 0 : 0,
        customPattern: pyActiveTeam?.pattern || null,
        customSecondary: pyActiveTeam?.secondaryColor || null,
        scarfCols: pyScarfTeam
          ? [pyScarfTeam.color, pyScarfTeam.secondaryColor || '#ffffff']
          : null,
        fanHatCols: pyHatTeam
          ? [pyHatTeam.color, pyHatTeam.secondaryColor || '#ffffff']
          : null,
      });

      // Frost / banana-slip status rings in Ahlam Al-Asr
      if (sim.mode === 'AHLAM_ALASR') {
        if (p.slowTimer && p.slowTimer > 0) {
          ctx.save();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(Math.round(p.x), Math.round(p.y), 20, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (p.slipTimer && p.slipTimer > 0) {
          ctx.save();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          const slipSpin = performance.now() * 0.006;
          ctx.arc(Math.round(p.x), Math.round(p.y), 22, slipSpin, slipSpin + Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Crisp melee sword swing slash arc in SkyWars / BedWars / Bridge
      if (showHp && sim.world.isVoidWorld && p.attackSwingTimer && p.attackSwingTimer > 0) {
        const prog = 1 - p.attackSwingTimer / 0.22;
        const arcAngle = p.facing - 0.85 + prog * 1.7;
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.strokeStyle = p.swordTier >= 2 ? '#38bdf8' : p.swordTier === 1 ? '#e2e8f0' : '#facc15';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 28, p.facing - 0.9, p.facing + 0.9);
        ctx.stroke();
        // Sword blade tip
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(
          Math.round(Math.cos(arcAngle) * 26 - 3),
          Math.round(Math.sin(arcAngle) * 26 - 3),
          6,
          6
        );
        ctx.restore();
      }
    }

    // Draw Ahlam Al-Asr flying weird projectiles!
    if (sim.mode === 'AHLAM_ALASR' && sim.ahlamState?.projectiles?.length) {
      for (const pr of sim.ahlamState.projectiles) {
        drawAhlamProjectile(ctx, pr.weaponId, pr.x, pr.y, pr.angle, pr.radius, pr.color, pr.accent);
      }
    }

    // Draw exclusive Rocket Ghalaba Goal Explosion shockwave on top of everything!
    if (sim.mode === 'ROCKET_GHALABA' && sim.rocketState?.explosion) {
      drawRocketGoalExplosion(ctx, sim.rocketState.explosion);
    }

    // Draw Hot Potato fiery carrier overhead bomb & explosion shockwave!
    if (sim.mode === 'HOT_POTATO_SPORE') {
      this.drawHotPotatoOverlay(ctx, sim);
    }

    for (let i = 0; i < sim.particles.length; i++) {
      const pt = sim.particles[i];
      const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.globalAlpha = alpha;
      const sz = Math.max(2, Math.round(pt.size / 2) * 2);
      if (pt.kind === 'confetti') {
        const spin = Math.cos((pt.phase ?? 0) + pt.life * (pt.spinSpeed ?? 10));
        const rw = Math.max(2, Math.round(Math.abs(spin) * sz * 1.45));
        const rh = Math.max(2, Math.round(sz * 0.75));
        const rx = Math.round(pt.x - rw / 2);
        const ry = Math.round(pt.y - rh / 2);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
        ctx.fillStyle = pt.color;
        ctx.fillRect(rx, ry, rw, rh);
      } else {
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x - sz / 2), Math.round(pt.y - sz / 2), sz, sz);
      }
    }
    ctx.globalAlpha = 1;

    // PyArena overhead cantilevered steel roof truss + floodlight atmosphere overlay
    if (sim.mode === 'POTATOLIGA_PYARENA' && sim.pyArena) {
      this.drawPyArenaRoofOverhead(ctx, sim, width, height);
      this.drawPyArenaLightingOverlay(ctx, sim, width, height);
    }

    // World-space custom fireworks launching from stadium roof trusses & floodlight towers
    this.drawStadiumFireworks(ctx, 'world', 0, 0);

    // Crisp FIFA-style Green-to-Red Shot Power Gauge directly below the charging player
    if (shotCharge > 0 && human && human.alive && !sim.world.isVoidWorld) {
      const bw = 46;
      const bh = 8;
      const bx = Math.round(human.x - bw / 2);
      const by = Math.round(human.y + 24);
      const innerW = bw - 4;
      const fillW = Math.max(2, Math.round(innerW * Math.min(1, shotCharge)));

      ctx.fillStyle = shotCharge >= 0.86 ? '#fef08a' : '#090b10';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#151c28';
      ctx.fillRect(bx + 2, by + 2, innerW, bh - 4);

      const grad = ctx.createLinearGradient(bx + 2, 0, bx + 2 + innerW, 0);
      grad.addColorStop(0, '#22c55e');
      grad.addColorStop(0.45, '#eab308');
      grad.addColorStop(0.75, '#f97316');
      grad.addColorStop(1, '#ef4444');
      ctx.fillStyle = grad;
      ctx.fillRect(bx + 2, by + 2, fillW, bh - 4);

      // Subtle FIFA segment tick notches
      ctx.fillStyle = 'rgba(9, 11, 16, 0.55)';
      ctx.fillRect(bx + 2 + Math.round(innerW * 0.25), by + 2, 1, bh - 4);
      ctx.fillRect(bx + 2 + Math.round(innerW * 0.5), by + 2, 1, bh - 4);
      ctx.fillRect(bx + 2 + Math.round(innerW * 0.75), by + 2, 1, bh - 4);
    }

    ctx.restore();

    // Celebratory stadium sky flash + custom aerial fireworks above the stadium
    if (this.goalFlashTimer > 0) {
      const flashAlpha = Math.min(0.28, (this.goalFlashTimer / 0.48) * 0.28);
      ctx.save();
      ctx.globalAlpha = flashAlpha;
      const fGrad = ctx.createLinearGradient(0, 0, 0, height * 0.45);
      fGrad.addColorStop(0, this.goalFlashColor);
      fGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fGrad;
      ctx.fillRect(0, 0, width, height * 0.45);
      ctx.restore();
    }
    this.drawStadiumFireworks(ctx, 'screen', shakeX * 0.45, shakeY * 0.45);

    // Screen-space directional indicator if local player walks off-screen while Ball Cam tracks the ball
    if (trackingBall && human && human.alive) {
      const sx = human.x - this.camera.x;
      const sy = human.y - this.camera.y;
      const margin = 22;
      if (sx < 12 || sx > width - 12 || sy < 12 || sy > height - 12) {
        const cx = width / 2;
        const cy = height / 2;
        const ang = Math.atan2(sy - cy, sx - cx);
        const ix = Math.max(margin, Math.min(width - margin, sx));
        const iy = Math.max(margin + 56, Math.min(height - margin, sy));
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(ang);
        ctx.fillStyle = '#090b10';
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-7, -7);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-7, 7);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = human.color || '#22c55e';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-5, -5);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  public renderReplay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    sim: GameSimulation,
    clip: GoalReplayClip,
    playbackTime: number,
    cameraFocus: 'BALL' | 'SCORER',
    npcNames: Record<string, string>,
    dt = 1 / 60
  ): void {
    ctx.imageSmoothingEnabled = false;
    const frame = sampleReplayFrame(clip, playbackTime);

    let focusX = sim.world.width / 2;
    let focusY = sim.world.height / 2;
    const focusBall = frame.balls[clip.focusBallIndex] || frame.balls[0];

    if (cameraFocus === 'SCORER') {
      const targetPlayer =
        (clip.scorerId ? frame.players.find((p) => p.id === clip.scorerId) : undefined) ||
        frame.players.find((p) => p.isHuman) ||
        frame.players[0];
      if (targetPlayer) {
        focusX = targetPlayer.x;
        focusY = targetPlayer.y;
      } else if (focusBall) {
        focusX = focusBall.x;
        focusY = focusBall.y;
      }
    } else if (focusBall) {
      focusX = focusBall.x;
      focusY = focusBall.y;
    } else if (frame.players[0]) {
      focusX = frame.players[0].x;
      focusY = frame.players[0].y;
    }

    const targetCamX = focusX - width / 2;
    const targetCamY = focusY - height / 2;

    if (this.replayCameraClipId !== clip.id) {
      this.replayCameraClipId = clip.id;
      this.replayCamera.x = targetCamX;
      this.replayCamera.y = targetCamY;
    } else {
      const camBlend = 1 - Math.exp(-12 * Math.min(0.05, dt));
      this.replayCamera.x += (targetCamX - this.replayCamera.x) * camBlend;
      this.replayCamera.y += (targetCamY - this.replayCamera.y) * camBlend;
    }

    if (sim.world.width > width) {
      this.replayCamera.x = Math.max(
        -40,
        Math.min(sim.world.width - width + 40, this.replayCamera.x)
      );
    } else {
      this.replayCamera.x = (sim.world.width - width) / 2;
    }
    if (sim.world.height > height) {
      this.replayCamera.y = Math.max(
        -40,
        Math.min(sim.world.height - height + 40, this.replayCamera.y)
      );
    } else {
      this.replayCamera.y = (sim.world.height - height) / 2;
    }

    const savedCam = this.camera;
    this.camera = this.replayCamera;

    try {
      if (clip.isVoidWorld) {
        this.drawPixelStarfield(ctx, width, height);
      } else {
        ctx.fillStyle = '#192918';
        ctx.fillRect(0, 0, width, height);
      }

      ctx.save();
      ctx.translate(Math.round(-this.camera.x), Math.round(-this.camera.y));

      if (clip.mode === 'OPEN_WORLD') {
        this.drawSportsCityChunked(ctx, sim, width, height);
        this.drawOpenWorldScoreboards(ctx, sim, width, height);
        this.drawSportsCityDynamic(ctx, sim, width, height);
      } else if (clip.mode === 'POTATOLIGA_PYARENA') {
        this.drawPyArenaChunked(ctx, sim, width, height);
        this.drawPyArenaDynamic(ctx, sim, width, height);
      } else if (clip.isVoidWorld) {
        this.drawVoidWorld(ctx, sim, width, height);
      } else if (clip.mode.startsWith('ONE_NET')) {
        const bg = this.getOrBuildCache('ONE_NET_PX_V2', sim.world.width, sim.world.height, (c) =>
          this.bakeOneNetPitch(c, sim)
        );
        this.drawBlitSlice(ctx, bg, width, height);
      } else if (clip.mode === 'LOBBY') {
        const bg = this.getOrBuildCache(
          `LOBBY_PX_V6_${FONTS_READY_VERSION}`,
          sim.world.width,
          sim.world.height,
          (c) => this.bakeLobbyWorld(c, sim.world.width, sim.world.height)
        );
        this.drawBlitSlice(ctx, bg, width, height);
        this.drawLobbyMonumentDetails(ctx);
        this.drawLobbyNpcs(ctx, sim, npcNames);
      } else {
        const bg = this.getOrBuildCache('SOCCER_PX_V2', sim.world.width, sim.world.height, (c) =>
          this.bakeSoccerPitch(c, sim)
        );
        this.drawBlitSlice(ctx, bg, width, height);
      }

      for (let i = 0; i < frame.balls.length; i++) {
        const ball = frame.balls[i];
        if (
          ball.x < this.camera.x - 60 ||
          ball.x > this.camera.x + width + 60 ||
          ball.y < this.camera.y - 60 ||
          ball.y > this.camera.y + height + 60
        ) {
          continue;
        }
        drawPixelBall(ctx, ball.x, ball.y, ball.radius, ball.spin, ball.squash);
      }

      // Goal moment highlight ring around the scoring ball
      const afterGoalDelta = playbackTime - clip.goalMomentTime;
      if (focusBall && afterGoalDelta >= -0.05 && afterGoalDelta <= 0.75) {
        const tNorm = Math.max(0, Math.min(1, (afterGoalDelta + 0.05) / 0.8));
        ctx.save();
        ctx.strokeStyle = clip.teamColor || '#facc15';
        ctx.globalAlpha = 1 - tNorm;
        ctx.lineWidth = 4;
        const r = Math.round(18 + tNorm * 58);
        ctx.strokeRect(
          Math.round(focusBall.x - r),
          Math.round(focusBall.y - r),
          r * 2,
          r * 2
        );
        ctx.restore();
      }

      const minX = this.camera.x - 80;
      const maxX = this.camera.x + width + 80;
      const minY = this.camera.y - 80;
      const maxY = this.camera.y + height + 80;
      this.replayVisibleScratch.length = 0;
      for (let i = 0; i < frame.players.length; i++) {
        const p = frame.players[i];
        if (p.alive && p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY) {
          this.replayVisibleScratch.push(p);
        }
      }
      this.replayVisibleScratch.sort((a, b) => a.y - b.y);

      const isTeamGame =
        clip.mode !== 'LOBBY' && clip.mode !== 'ONE_NET_SOLO' && clip.mode !== 'POTATOLIGA_PYARENA';
      const showHp = clip.isVoidWorld;

      for (let i = 0; i < this.replayVisibleScratch.length; i++) {
        const p = this.replayVisibleScratch[i];
        const bodyColor = isTeamGame ? TEAM_COLORS[p.team] || p.color : p.color;
        const faceColor = p.skinColor || (p.isKeeper ? '#f5d0a9' : '#dfb48c');
        drawCharacter(ctx, p.x, p.y, p.facing, bodyColor, faceColor, p.number, p.name, {
          hitFlash: p.hitFlash,
          invuln: p.invuln,
          isHuman: p.isHuman,
          showHp,
          hpRatio: p.hpRatio,
          tagPrefix: p.isKeeper ? '[GK]' : undefined,
          kit: isTeamGame ? 'solid' : p.kit || 'solid',
          hat: p.hat || 'none',
          hairStyle: p.hairStyle || 'short',
          hairColor: p.hairColor || '#141418',
          rankId: p.rank,
          rankLabel: p.rankLabel,
          rankColors: p.rankColors,
          emoteId: p.emoteId,
          emoteTimer: p.emoteTimer,
          emoteFlagId: p.emoteFlagId,
        });
      }

      for (let i = 0; i < frame.particles.length; i++) {
        const pt = frame.particles[i];
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.color;
        const sz = Math.max(2, Math.round(pt.size / 2) * 2);
        ctx.fillRect(Math.round(pt.x - sz / 2), Math.round(pt.y - sz / 2), sz, sz);
      }
      ctx.globalAlpha = 1;

      if (clip.mode === 'POTATOLIGA_PYARENA') {
        this.drawPyArenaRoofOverhead(ctx, sim, width, height);
      }

      ctx.restore();

      // Subtle Broadcast TV Replay corner brackets & amber border
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 4;
      const m = 12;
      const arm = 26;
      // Top-left
      ctx.beginPath();
      ctx.moveTo(m, m + arm);
      ctx.lineTo(m, m);
      ctx.lineTo(m + arm, m);
      // Top-right
      ctx.moveTo(width - m - arm, m);
      ctx.lineTo(width - m, m);
      ctx.lineTo(width - m, m + arm);
      // Bottom-left
      ctx.moveTo(m, height - m - arm);
      ctx.lineTo(m, height - m);
      ctx.lineTo(m + arm, height - m);
      // Bottom-right
      ctx.moveTo(width - m - arm, height - m);
      ctx.lineTo(width - m, height - m);
      ctx.lineTo(width - m, height - m - arm);
      ctx.stroke();
      ctx.restore();
    } finally {
      this.camera = savedCam;
    }
  }

  private drawPixelStarfield(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const bg = this.getOrBuildCache('STARFIELD_PX', 512, 512, (c) => {
      c.fillStyle = '#090d16';
      c.fillRect(0, 0, 512, 512);
      // Subtle pixel nebula checker band
      for (let gx = 0; gx < 512; gx += 16) {
        for (let gy = 0; gy < 512; gy += 16) {
          const r = tileHash(gx, gy, 7);
          if (r > 0.88) {
            c.fillStyle = r > 0.96 ? '#cbd5e1' : r > 0.92 ? '#38bdf8' : '#475569';
            c.fillRect(gx + 4, gy + 4, 2, 2);
          }
          if (r > 0.975) {
            c.fillStyle = 'rgba(248, 250, 252, 0.55)';
            c.fillRect(gx + 2, gy + 4, 6, 2);
            c.fillRect(gx + 4, gy + 2, 2, 6);
          }
        }
      }
    });
    for (let x = 0; x < w; x += 512) {
      for (let y = 0; y < h; y += 512) {
        ctx.drawImage(bg, x, y);
      }
    }
  }

  private drawBlitSlice(
    ctx: CanvasRenderingContext2D,
    offscreen: HTMLCanvasElement,
    viewW: number,
    viewH: number
  ): void {
    const sx = Math.max(0, Math.floor(this.camera.x - 40));
    const sy = Math.max(0, Math.floor(this.camera.y - 40));
    const sw = Math.min(offscreen.width - sx, Math.ceil(viewW + 80));
    const sh = Math.min(offscreen.height - sy, Math.ceil(viewH + 80));
    if (sw > 0 && sh > 0) {
      ctx.drawImage(offscreen, sx, sy, sw, sh, sx, sy, sw, sh);
    }
  }

  private bakeLobbyWorld(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    // 1. Lush Enchanted Mushroom Grass Lawn with soft mossy biome tinting near edges
    for (let x = 0; x < w; x += TILE_SIZE) {
      for (let y = 0; y < h; y += TILE_SIZE) {
        const tx = x / TILE_SIZE;
        const ty = y / TILE_SIZE;
        const checker = ((tx + ty) & 1) === 0;
        const distFromCore = Math.max(
          Math.abs(x + 16 - w / 2) - 460,
          Math.abs(y + 16 - h / 2) - 340
        );
        const outerForest = distFromCore > 80;
        const deepMagic = distFromCore > 240;
        ctx.fillStyle = deepMagic
          ? checker
            ? '#2f5e2c'
            : '#366832'
          : outerForest
            ? checker
              ? '#3f732d'
              : '#488134'
            : checker
              ? '#4d822c'
              : '#589133';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

        const r = tileHash(tx, ty, 1);
        if (r > 0.55) {
          ctx.fillStyle = outerForest ? '#539445' : '#6cae3e';
          ctx.fillRect(x + 6, y + 8, 2, 4);
          ctx.fillRect(x + 8, y + 10, 2, 2);
        }
        if (r < 0.25) {
          ctx.fillStyle = outerForest ? '#264d24' : '#3f6f23';
          ctx.fillRect(x + 20, y + 20, 4, 2);
          ctx.fillRect(x + 22, y + 18, 2, 2);
        }
        // Subtle glowing clover / spore specks in the outer Mushroom World
        if (outerForest && r > 0.88) {
          ctx.fillStyle = x > w / 2 && y < h / 2 ? '#67e8f9' : x < w / 2 && y > h / 2 ? '#fde047' : '#f472b6';
          ctx.fillRect(x + 12, y + 14, 3, 3);
        }
      }
    }

    // 1b. Winding Mossy Cobblestone Trails connecting all 4 Mushroom Biomes to the Central Courtyard
    const drawSteppingPath = (pts: [number, number][]) => {
      for (const [px, py] of pts) {
        ctx.fillStyle = '#090b10';
        ctx.fillRect(px - 18, py - 14, 36, 28);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(px - 16, py - 12, 32, 24);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(px - 12, py - 9, 14, 8);
        ctx.fillRect(px + 2, py + 1, 12, 8);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(px - 15, py + 6, 6, 4);
        ctx.fillRect(px + 10, py - 11, 5, 4);
      }
    };
    // NW trail -> Mushroom Village
    drawSteppingPath([
      [710, 620], [640, 560], [565, 500], [490, 440], [415, 385], [340, 340],
    ]);
    // NE trail -> Spore Lagoon
    drawSteppingPath([
      [1690, 620], [1760, 560], [1835, 500], [1910, 440], [1975, 405],
    ]);
    // SW trail -> Golden Fungi Sanctuary & Shroom Rush NPC
    drawSteppingPath([
      [710, 1140], [640, 1190], [560, 1235], [480, 1270], [405, 1300],
    ]);
    // SE trail -> Forest Clearing & Hot Potato NPC
    drawSteppingPath([
      [1690, 1140], [1760, 1190], [1840, 1235], [1920, 1270], [1995, 1300],
    ]);
    // North & South grand mossy avenues
    for (let ny = 120; ny < 540; ny += 52) drawSteppingPath([[1200, ny]]);
    for (let sy = 1240; sy < 1640; sy += 52) drawSteppingPath([[1200, sy]]);

    // Translate canvas so the entire beloved Royal Courtyard, Monument, Flags & Mini-Pitch sit centered!
    ctx.save();
    ctx.translate(400, 320);

    // 2. Warm Terracotta / Sandstone Courtyard Plaza (16x16 pixel bricks)
    const plazaX = 352;
    const plazaY = 224;
    const plazaW = 896;
    const plazaH = 672;
    for (let x = plazaX; x < plazaX + plazaW; x += TILE_SIZE) {
      for (let y = plazaY; y < plazaY + plazaH; y += TILE_SIZE) {
        const tx = x / TILE_SIZE;
        const ty = y / TILE_SIZE;
        const alt = ((tx + ty) & 1) === 0;
        ctx.fillStyle = alt ? '#a86b3c' : '#9c6236';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        // Top sunlit brick bevel & bottom mortar line
        ctx.fillStyle = alt ? '#b97b4a' : '#ad7042';
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, 2);
        ctx.fillStyle = '#6f4222';
        ctx.fillRect(x, y + TILE_SIZE - 2, TILE_SIZE, 2);
        ctx.fillRect(x + TILE_SIZE - 2, y, 2, TILE_SIZE);
        if (tileHash(tx, ty, 2) > 0.65) {
          ctx.fillStyle = '#824e28';
          ctx.fillRect(x + 8, y + 14, 4, 2);
        }
      }
    }

    // Stepped Golden Sandstone Crosswalk Paths
    for (let x = 752; x < 848; x += TILE_SIZE) {
      for (let y = 224; y < 224 + plazaH; y += TILE_SIZE) {
        ctx.fillStyle = '#c49257';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#d9ab6f';
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, 2);
        ctx.fillStyle = '#8b6234';
        ctx.fillRect(x, y + TILE_SIZE - 2, TILE_SIZE, 2);
      }
    }
    for (let x = 352; x < 352 + plazaW; x += TILE_SIZE) {
      for (let y = 512; y < 608; y += TILE_SIZE) {
        ctx.fillStyle = '#c49257';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#d9ab6f';
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, 2);
        ctx.fillStyle = '#8b6234';
        ctx.fillRect(x, y + TILE_SIZE - 2, TILE_SIZE, 2);
      }
    }

    ctx.strokeStyle = '#5c391c';
    ctx.lineWidth = 4;
    ctx.strokeRect(plazaX, plazaY, plazaW, plazaH);

    // 3. Pixel-Art Red-Roofed Wooden & Stone Pavilions
    const drawPavilion = (px: number, py: number, pw: number, ph: number, doorBottom: boolean) => {
      // Pixel drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(px + 6, py + 8, pw, ph);

      // Stone wall base
      ctx.fillStyle = '#47301b';
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#d6d3cd';
      ctx.fillRect(px + 4, py + 4, pw - 8, ph - 8);

      // Shingled red roof with horizontal pixel tile courses
      ctx.fillStyle = '#99221d';
      ctx.fillRect(px + 8, py + 8, pw - 16, ph - 16);
      for (let ry = py + 10; ry < py + ph - 10; ry += 8) {
        ctx.fillStyle = '#be342e';
        ctx.fillRect(px + 10, ry, pw - 20, 4);
        ctx.fillStyle = '#731713';
        ctx.fillRect(px + 10, ry + 4, pw - 20, 2);
      }
      // Wooden ridge beam & corner posts
      ctx.fillStyle = '#cfa063';
      ctx.fillRect(px + pw / 2 - 6, py + 4, 12, ph - 8);
      ctx.fillStyle = '#714d2c';
      ctx.fillRect(px + 2, py + 2, 10, 10);
      ctx.fillRect(px + pw - 12, py + 2, 10, 10);
      ctx.fillRect(px + 2, py + ph - 12, 10, 10);
      ctx.fillRect(px + pw - 12, py + ph - 12, 10, 10);

      // Stone steps & doorway with warm pixel lantern glow
      ctx.fillStyle = '#7e8692';
      const stepY = doorBottom ? py + ph : py - 14;
      ctx.fillRect(px + pw / 2 - 26, stepY, 52, 14);
      ctx.fillStyle = '#9ea6b2';
      ctx.fillRect(px + pw / 2 - 24, stepY + 2, 48, 4);
      ctx.fillStyle = '#1b1e26';
      ctx.fillRect(px + pw / 2 - 14, doorBottom ? py + ph - 10 : py, 28, 10);
      // Warm torch pixels flanking doorway
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px + pw / 2 - 20, doorBottom ? py + ph - 6 : py + 2, 4, 4);
      ctx.fillRect(px + pw / 2 + 16, doorBottom ? py + ph - 6 : py + 2, 4, 4);
    };

    drawPavilion(348, 108, 160, 92, true);
    drawPavilion(720, 42, 160, 84, true);
    drawPavilion(1092, 108, 160, 92, true);
    drawPavilion(420, 910, 160, 96, false);
    drawPavilion(720, 932, 160, 96, false);
    drawPavilion(1020, 910, 160, 96, false);

    // 3b. Ornate Royal Monument Billboard & Flag Pedestals (North Courtyard)
    {
      const bx = 590;
      const by = 186;
      const bw = 420;
      const bh = 70;

      // Stepped Marble & Sandstone Monument Foundation Platform
      ctx.fillStyle = 'rgba(0,0,0,0.30)';
      ctx.fillRect(bx - 16, by + bh - 4, bw + 32, 18);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(bx - 20, by + bh - 8, bw + 40, 18);
      ctx.fillStyle = '#a89f91';
      ctx.fillRect(bx - 18, by + bh - 6, bw + 36, 14);
      ctx.fillStyle = '#d6cfc2';
      ctx.fillRect(bx - 16, by + bh - 6, bw + 32, 4);
      ctx.fillStyle = '#78716c';
      ctx.fillRect(bx - 18, by + bh + 4, bw + 36, 4);

      // Royal Green & Gold Carpet Runner leading from board steps into Courtyard
      ctx.fillStyle = '#090b10';
      ctx.fillRect(756, by + bh + 2, 88, 14);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(758, by + bh + 2, 84, 12);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(762, by + bh + 2, 76, 10);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(764, by + bh + 10, 72, 2);

      // Top Arch Pediment & Stepped Golden Merlons crowning the board
      ctx.fillStyle = '#090b10';
      ctx.fillRect(732, by - 20, 136, 22);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(734, by - 18, 132, 18);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(734, by - 18, 132, 4);
      ctx.fillStyle = '#081b15';
      ctx.fillRect(740, by - 12, 120, 12);
      // Central Golden Crescent & Sword Motif on Pediment
      ctx.fillStyle = '#fde047';
      ctx.fillRect(796, by - 10, 8, 6);
      ctx.fillStyle = '#081b15';
      ctx.fillRect(798, by - 9, 5, 4);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(791, by - 8, 4, 2);
      ctx.fillRect(805, by - 8, 4, 2);

      // Decorative stepped merlons along top frame
      for (let mx = bx + 14; mx < bx + bw - 14; mx += 16) {
        if (mx > 724 && mx < 868) continue;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(mx - 1, by - 8, 10, 8);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(mx, by - 7, 8, 6);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(mx + 2, by - 5, 4, 3);
      }

      // Main Architectural Frame: Dark outline -> Royal Gold -> Emerald Mosaic -> Carved Inner Gilt
      ctx.fillStyle = '#090b10';
      ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(bx + 7, by + 7, bw - 14, bh - 14);
      ctx.fillStyle = '#081b15';
      ctx.fillRect(bx + 9, by + 9, bw - 18, bh - 18);

      // Subtle diagonal emerald tapestry weave inside signboard
      ctx.fillStyle = '#0c261d';
      for (let tx = bx + 12; tx < bx + bw - 14; tx += 12) {
        for (let ty = by + 12; ty < by + bh - 14; ty += 12) {
          ctx.fillRect(tx, ty, 4, 4);
          ctx.fillRect(tx + 6, ty + 6, 4, 4);
        }
      }

      // Flanking Carved Columns with Golden Capitals & Stone Bases
      for (const colX of [bx - 8, bx + bw - 4]) {
        ctx.fillStyle = '#090b10';
        ctx.fillRect(colX - 2, by - 6, 16, bh + 16);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(colX, by - 4, 12, bh + 12);
        ctx.fillStyle = '#a16207';
        ctx.fillRect(colX + 2, by - 4, 4, bh + 12);
        // Golden capital & pedestal ring
        ctx.fillStyle = '#facc15';
        ctx.fillRect(colX - 2, by - 4, 16, 6);
        ctx.fillRect(colX - 2, by + bh, 16, 6);
      }

      // Mosaic corner studs
      for (const [sx, sy] of [
        [bx + 12, by + 12],
        [bx + bw - 16, by + 12],
        [bx + 12, by + bh - 16],
        [bx + bw - 16, by + bh - 16],
      ]) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(sx, sy, 4, 4);
      }

      // Crisp RTL Arabic calligraphy centered inside signboard
      ctx.save();
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const line1 = 'وإذ قال إبراهيم رب اجعل هذا البلد امنا ..';
      const line2 = 'حفظ الله المملكه العربية السعودية والدول العربية ..';

      const fitFont = (txt: string, maxW: number): string => {
        for (const sz of [15, 14, 13, 12]) {
          ctx.font = `700 ${sz}px "Unbounded", "Thmanyah Sans", sans-serif`;
          if (ctx.measureText(txt).width <= maxW) return ctx.font;
        }
        return '700 12px "Unbounded", "Thmanyah Sans", sans-serif';
      };

      const maxTextW = bw - 40;
      ctx.font = fitFont(line1, maxTextW);
      ctx.fillStyle = '#040a08';
      ctx.fillText(line1, bx + bw / 2 + 1, by + 27);
      ctx.fillStyle = '#fde047';
      ctx.fillText(line1, bx + bw / 2, by + 26);

      ctx.font = fitFont(line2, maxTextW);
      ctx.fillStyle = '#040a08';
      ctx.fillText(line2, bx + bw / 2 + 1, by + 49);
      ctx.fillStyle = '#a7f3d0';
      ctx.fillText(line2, bx + bw / 2, by + 48);
      ctx.restore();

      // Stone flag pedestals beneath all 22 monument flagpoles
      for (const f of MONUMENT_FLAGS) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(f.x - 5, f.y - 1, 12, 5);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(f.x - 6, f.y - 4, 12, 6);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(f.x - 4, f.y - 3, 8, 4);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(f.x - 2, f.y - 4, 4, 2);
      }
    }

    // 4. Pixel Oak Flower Planters with Red Poppies
    const planters = [
      [336, 256],
      [1168, 256],
      [384, 800],
      [1120, 800],
    ];
    for (const [fx, fy] of planters) {
      ctx.fillStyle = '#472c14';
      ctx.fillRect(fx, fy, 96, 48);
      ctx.fillStyle = '#7d532d';
      ctx.fillRect(fx + 2, fy + 2, 92, 44);
      ctx.fillStyle = '#3b7528';
      ctx.fillRect(fx + 6, fy + 6, 84, 36);
      // Pixel poppies (green stem + red petals + yellow center)
      for (const [ox, oy] of [
        [14, 14],
        [44, 22],
        [72, 12],
      ]) {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(fx + ox + 2, fy + oy + 8, 4, 4);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(fx + ox, fy + oy, 8, 8);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(fx + ox + 2, fy + oy + 2, 4, 4);
      }
    }

    // 5. Pixel Sandstone Parkour Pillars
    const pillars = [
      [270, 500],
      [270, 580],
      [220, 540],
      [1290, 500],
      [1290, 580],
    ];
    for (const [kx, ky] of pillars) {
      ctx.fillStyle = '#4a2614';
      ctx.fillRect(kx - 2, ky - 2, 36, 42);
      ctx.fillStyle = '#7c4327';
      ctx.fillRect(kx, ky + 6, 32, 32);
      ctx.fillStyle = '#b47443';
      ctx.fillRect(kx, ky, 32, 32);
      ctx.fillStyle = '#cf8d58';
      ctx.fillRect(kx + 2, ky + 2, 28, 4);
    }

    // 6. Center Mini-Pitch (Pixel Turf, Halfway Line, Penalty Boxes, Mini-Goals, Corner Flags)
    for (let sx = 672; sx < 928; sx += 32) {
      const idx = Math.floor((sx - 672) / 32);
      ctx.fillStyle = idx % 2 === 0 ? '#3a7a30' : '#438937';
      ctx.fillRect(sx, 448, 32, 224);
    }
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeRect(672, 448, 256, 224);
    // Halfway line, center circle & kickoff spot
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(798, 448, 4, 224);
    drawPixelCircleStroke(ctx, 800, 560, 44, 2, '#f8fafc');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(797, 557, 6, 6);

    // Penalty boxes & penalty spots
    ctx.lineWidth = 3;
    ctx.strokeRect(672, 504, 38, 112);
    ctx.strokeRect(890, 504, 38, 112);
    ctx.fillRect(694, 558, 4, 4);
    ctx.fillRect(902, 558, 4, 4);

    // Pixel Mini-Goals (Left Red Team & Right Blue Team) with checkerboard net
    const drawMiniGoal = (gx: number, gy: number, gw: number, gh: number, accent: string, isLeft: boolean) => {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(gx + 3, gy + 4, gw, gh);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(gx - 2, gy - 2, gw + 4, gh + 4);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(gx, gy, gw, gh);
      // Net checkerboard
      for (let nx = gx + 2; nx < gx + gw - 2; nx += 6) {
        for (let ny = gy + 2; ny < gy + gh - 2; ny += 6) {
          ctx.fillStyle = ((nx + ny) & 2) === 0 ? 'rgba(248,250,252,0.42)' : 'rgba(148,163,184,0.20)';
          ctx.fillRect(nx, ny, 3, 3);
        }
      }
      // White goal posts & team accent crossbar
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(gx, gy, gw, 4);
      ctx.fillRect(gx, gy + gh - 4, gw, 4);
      ctx.fillStyle = accent;
      ctx.fillRect(isLeft ? gx : gx + gw - 4, gy, 4, gh);
    };
    drawMiniGoal(648, 524, 24, 72, '#ef4444', true);
    drawMiniGoal(928, 524, 24, 72, '#3b82f6', false);

    // 4 Corner Flags
    const cornerFlags: [number, number, string][] = [
      [672, 448, '#ef4444'],
      [672, 672, '#ef4444'],
      [928, 448, '#3b82f6'],
      [928, 672, '#3b82f6'],
    ];
    for (const [fx, fy, fCol] of cornerFlags) {
      ctx.fillStyle = '#090b10';
      ctx.fillRect(fx - 2, fy - 18, 6, 20);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(fx, fy - 16, 2, 16);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(fx + 2, fy - 18, 12, 9);
      ctx.fillStyle = fCol;
      ctx.fillRect(fx + 2, fy - 16, 10, 6);
    }

    // Orange Pixel Training Cones around touchlines
    const drawCone = (cx: number, cy: number) => {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(cx - 5, cy + 3, 12, 4);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(cx - 6, cy - 2, 12, 6);
      ctx.fillRect(cx - 4, cy - 8, 8, 6);
      ctx.fillRect(cx - 2, cy - 12, 4, 4);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(cx - 4, cy, 8, 3);
      ctx.fillRect(cx - 2, cy - 10, 4, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - 3, cy - 6, 6, 4);
    };
    for (const [cx, cy] of [
      [650, 472],
      [650, 648],
      [950, 472],
      [950, 648],
      [614, 496],
      [614, 624],
      [986, 496],
      [986, 624],
    ]) {
      drawCone(cx, cy);
    }

    // Wooden Soccer Ball Racks (with 3 mini pixel soccer balls)
    const drawBallRack = (rx: number, ry: number) => {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(rx + 2, ry + 4, 58, 20);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(rx - 2, ry - 2, 62, 24);
      ctx.fillStyle = '#6f4826';
      ctx.fillRect(rx, ry, 58, 20);
      ctx.fillStyle = '#9a683a';
      ctx.fillRect(rx + 2, ry + 2, 54, 4);
      drawPixelBall(ctx, rx + 11, ry + 10, 7, 0.2, 0);
      drawPixelBall(ctx, rx + 29, ry + 10, 7, 1.3, 0);
      drawPixelBall(ctx, rx + 47, ry + 10, 7, 2.4, 0);
    };
    drawBallRack(588, 438);
    drawBallRack(954, 660);

    // Wooden Spectator Benches flanking bottom of center mini-pitch
    const drawBench = (bxPos: number, byPos: number) => {
      ctx.fillStyle = 'rgba(0,0,0,0.30)';
      ctx.fillRect(bxPos + 2, byPos + 4, 64, 18);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(bxPos - 2, byPos - 2, 68, 22);
      ctx.fillStyle = '#5c391c';
      ctx.fillRect(bxPos, byPos, 64, 18);
      ctx.fillStyle = '#a47244';
      ctx.fillRect(bxPos + 2, byPos + 2, 60, 6);
      ctx.fillStyle = '#8b5e34';
      ctx.fillRect(bxPos + 2, byPos + 10, 60, 6);
      // Bench leg bolts
      ctx.fillStyle = '#d6d3cd';
      ctx.fillRect(bxPos + 6, byPos + 4, 3, 10);
      ctx.fillRect(bxPos + 55, byPos + 4, 3, 10);
    };
    drawBench(684, 688);
    drawBench(852, 688);

    // Golden Soccer Trophy Pedestals flanking the PP Emblem
    const drawSoccerTrophy = (tx: number, ty: number) => {
      // Stone pedestal
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(tx - 14, ty + 6, 30, 16);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(tx - 16, ty - 2, 32, 24);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(tx - 14, ty, 28, 20);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(tx - 12, ty + 2, 24, 5);
      // Golden Cup pixel silhouette
      ctx.fillStyle = '#090b10';
      ctx.fillRect(tx - 10, ty - 22, 20, 14);
      ctx.fillRect(tx - 4, ty - 8, 8, 6);
      ctx.fillRect(tx - 8, ty - 3, 16, 4);
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(tx - 6, ty - 2, 12, 3);
      ctx.fillRect(tx - 2, ty - 8, 4, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(tx - 8, ty - 20, 16, 10);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(tx - 6, ty - 18, 4, 6);
      // Tiny soccer ball pixel crest inside cup
      ctx.fillStyle = '#090b10';
      ctx.fillRect(tx - 1, ty - 16, 4, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(tx, ty - 15, 2, 2);
    };
    drawSoccerTrophy(692, 410);
    drawSoccerTrophy(908, 410);

    // 6b. Large Pixel-Art Lobby Board Emblem "PP" (Green, Gold & Black)
    const bx = 738;
    const by = 384;
    const bw = 124;
    const bh = 52;
    ctx.fillStyle = '#090b10';
    ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);
    // Corner green & gold pixel studs
    for (const [sx, sy] of [
      [bx + 6, by + 6],
      [bx + bw - 10, by + 6],
      [bx + 6, by + bh - 10],
      [bx + bw - 10, by + bh - 10],
    ]) {
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(sx, sy, 4, 4);
    }
    const pMask = [
      '11110',
      '10001',
      '10001',
      '11110',
      '10000',
      '10000',
      '10000',
    ];
    const drawBigP = (ox: number, oy: number, mainCol: string, trimCol: string) => {
      const ps = 4;
      for (let r = 0; r < pMask.length; r++) {
        for (let c = 0; c < pMask[r].length; c++) {
          if (pMask[r][c] === '1') {
            ctx.fillStyle = '#090b10';
            ctx.fillRect(ox + c * ps + 2, oy + r * ps + 2, ps, ps);
            ctx.fillStyle = r === 0 ? trimCol : mainCol;
            ctx.fillRect(ox + c * ps, oy + r * ps, ps, ps);
          }
        }
      }
    };
    drawBigP(bx + 36, by + 12, '#22c55e', '#facc15');
    drawBigP(bx + 66, by + 12, '#facc15', '#22c55e');

    // 6c. Pixel-Art Mushrooms (Red Toadstools, Brown Forest & Golden Rare Mushrooms)
    const drawPixelMushroom = (
      mx: number,
      my: number,
      ps: number,
      kind: 'red' | 'brown' | 'gold' | 'tiny'
    ) => {
      const ox = Math.round(mx);
      const oy = Math.round(my);
      const px = (gx: number, gy: number, gw: number, gh: number, col: string) => {
        ctx.fillStyle = col;
        ctx.fillRect(ox + gx * ps, oy + gy * ps, gw * ps, gh * ps);
      };

      if (kind === 'tiny') {
        // Pair of cute mini mushrooms in grass
        px(-3, 2, 7, 2, 'rgba(0,0,0,0.26)');
        px(-3, -2, 4, 4, '#090b10');
        px(-2, 0, 2, 2, '#f5ebd6');
        px(-3, -3, 4, 3, '#090b10');
        px(-2, -2, 2, 1, '#dc2626');
        px(-1, -2, 1, 1, '#ffffff');

        px(1, -1, 4, 4, '#090b10');
        px(2, 1, 2, 2, '#f5ebd6');
        px(1, -1, 4, 2, '#090b10');
        px(2, 0, 2, 1, '#a16207');
        return;
      }

      // Ground shadow
      px(-6, 5, 12, 2, 'rgba(0,0,0,0.30)');
      px(-5, 6, 10, 1, 'rgba(0,0,0,0.22)');

      // Stepped Cream Stalk (rows +1 .. +6)
      px(-3, 1, 6, 5, '#090b10');
      px(-2, 1, 4, 4, '#f5ebd6');
      px(0, 1, 2, 4, '#d6c3a5');
      px(-2, 4, 4, 1, '#bda788');

      // Domed Stepped Cap (rows -6 .. +1)
      const capRows: [number, number][] = [
        [-6, 3],
        [-5, 5],
        [-4, 6],
        [-3, 7],
        [-2, 7],
        [-1, 7],
        [0, 6],
        [1, 5],
      ];
      const capMain = kind === 'red' ? '#dc2626' : kind === 'gold' ? '#eab308' : '#854d27';
      const capHi = kind === 'red' ? '#f87171' : kind === 'gold' ? '#fef08a' : '#a16207';
      const capShade = kind === 'red' ? '#991b1b' : kind === 'gold' ? '#a16207' : '#5c3317';
      const spotCol = kind === 'red' ? '#ffffff' : kind === 'gold' ? '#fffbeb' : '#e7d5bc';

      for (const [gy, hw] of capRows) {
        px(-hw, gy, hw * 2, 1, '#090b10');
        if (gy > -6 && gy < 1) {
          const inner = (hw - 1) * 2;
          px(-(hw - 1), gy, inner, 1, capMain);
          if (gy === -5) px(-(hw - 1), gy, inner, 1, capHi);
          if (gy === 0) px(-(hw - 1), gy, inner, 1, capShade);
        }
      }

      // Iconic White/Cream Pixel Toadstool Spots
      if (kind !== 'brown') {
        px(-4, -4, 2, 2, spotCol);
        px(1, -5, 3, 2, spotCol);
        px(-2, -2, 3, 2, spotCol);
        px(3, -2, 2, 2, spotCol);
      } else {
        px(-3, -4, 2, 1, capHi);
        px(1, -3, 2, 1, spotCol);
        px(-4, -2, 1, 1, spotCol);
      }
    };

    // Giant & Medium Mushrooms across lush outer grass corners & plaza borders
    const mushroomPlacements: [number, number, number, 'red' | 'brown' | 'gold' | 'tiny'][] = [
      // Top-left mushroom grove
      [110, 118, 3, 'red'],
      [164, 146, 2, 'brown'],
      [88, 174, 2, 'red'],
      [226, 112, 2, 'gold'],
      [274, 152, 2, 'tiny'],
      // Top-right mushroom grove
      [1482, 118, 3, 'red'],
      [1424, 148, 2, 'brown'],
      [1504, 180, 2, 'gold'],
      [1370, 120, 2, 'red'],
      [1326, 160, 2, 'tiny'],
      // Bottom-left mushroom grove
      [114, 962, 3, 'red'],
      [172, 996, 2, 'gold'],
      [96, 1024, 2, 'brown'],
      [232, 984, 2, 'red'],
      [278, 944, 2, 'tiny'],
      // Bottom-right mushroom grove
      [1486, 964, 3, 'red'],
      [1428, 998, 2, 'brown'],
      [1506, 1026, 2, 'red'],
      [1374, 986, 2, 'gold'],
      [1324, 946, 2, 'tiny'],
      // Flanking left & right parkour pillars on grass
      [176, 494, 2, 'red'],
      [172, 594, 2, 'brown'],
      [264, 650, 2, 'tiny'],
      [1368, 492, 2, 'red'],
      [1376, 596, 2, 'gold'],
      [1336, 444, 2, 'tiny'],
      // Courtyard accents beside flower planters & plaza corners (clear of NPCs)
      [378, 344, 2, 'red'],
      [1220, 344, 2, 'red'],
      [378, 766, 2, 'brown'],
      [1220, 766, 2, 'red'],
      [500, 248, 2, 'gold'],
      [1100, 248, 2, 'red'],
      [620, 868, 2, 'red'],
      [980, 868, 2, 'gold'],
      // Lawn grass micro-clusters near top & bottom borders
      [330, 84, 2, 'tiny'],
      [646, 86, 2, 'tiny'],
      [952, 86, 2, 'tiny'],
      [1260, 84, 2, 'tiny'],
      [330, 1036, 2, 'tiny'],
      [646, 1036, 2, 'tiny'],
      [952, 1036, 2, 'tiny'],
      [1260, 1036, 2, 'tiny'],
    ];
    for (const [mx, my, mScale, mKind] of mushroomPlacements) {
      drawPixelMushroom(mx, my, mScale, mKind);
    }

    // Restore out of (+400,+320) Royal Courtyard transform to paint the giant outer Mushroom World biomes!
    ctx.restore();

    // =========================================================================
    // 6d. EXPANDED ENCHANTED MUSHROOM WORLD («عالم الفطر») — 4 Lush Biomes
    // =========================================================================
    const drawMushroomCottage = (cx: number, cy: number, capColor: string, capHi: string, doorCol: string) => {
      // Soft ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(cx - 56, cy + 32, 116, 22);
      // Cream bulbous mushroom house stalk
      ctx.fillStyle = '#090b10';
      ctx.fillRect(cx - 34, cy - 8, 68, 52);
      ctx.fillStyle = '#f5ebd6';
      ctx.fillRect(cx - 30, cy - 4, 60, 44);
      ctx.fillStyle = '#dfd0b4';
      ctx.fillRect(cx + 8, cy - 4, 22, 44);
      // Arched wooden door with knob
      ctx.fillStyle = '#090b10';
      ctx.fillRect(cx - 12, cy + 12, 24, 28);
      ctx.fillStyle = doorCol;
      ctx.fillRect(cx - 9, cy + 15, 18, 25);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx + 4, cy + 26, 4, 4);
      // Cozy glowing amber windows
      for (const wx of [cx - 24, cx + 14]) {
        ctx.fillStyle = '#090b10';
        ctx.fillRect(wx - 2, cy + 8, 12, 12);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(wx, cy + 10, 8, 8);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(wx + 3, cy + 10, 2, 8);
        ctx.fillRect(wx, cy + 13, 8, 2);
      }
      // Stone chimney
      ctx.fillStyle = '#090b10';
      ctx.fillRect(cx + 28, cy - 58, 18, 26);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx + 31, cy - 55, 12, 20);
      // Giant domed mushroom roof
      ctx.fillStyle = '#090b10';
      ctx.fillRect(cx - 58, cy - 28, 116, 26);
      ctx.fillRect(cx - 50, cy - 44, 100, 18);
      ctx.fillRect(cx - 34, cy - 56, 68, 14);
      ctx.fillStyle = capColor;
      ctx.fillRect(cx - 54, cy - 24, 108, 18);
      ctx.fillRect(cx - 46, cy - 40, 92, 16);
      ctx.fillRect(cx - 30, cy - 52, 60, 12);
      ctx.fillStyle = capHi;
      ctx.fillRect(cx - 28, cy - 50, 56, 6);
      // Big fairytale spots
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(cx - 38, cy - 32, 16, 12);
      ctx.fillRect(cx - 8, cy - 44, 18, 12);
      ctx.fillRect(cx + 22, cy - 30, 18, 12);
      ctx.fillRect(cx - 18, cy - 18, 12, 10);
      // Stepping stone mat
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 14, cy + 44, 28, 8);
    };

    const drawBigBiomeMushroom = (mx: number, my: number, ps: number, cap: string, hi: string, shade: string, spot: string) => {
      const px = (gx: number, gy: number, gw: number, gh: number, col: string) => {
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(mx + gx * ps), Math.round(my + gy * ps), gw * ps, gh * ps);
      };
      px(-6, 5, 12, 2, 'rgba(0,0,0,0.3)');
      px(-3, 1, 6, 5, '#090b10');
      px(-2, 1, 4, 4, '#f5ebd6');
      px(0, 1, 2, 4, '#d6c3a5');
      const rows: [number, number][] = [
        [-6, 3], [-5, 5], [-4, 6], [-3, 7], [-2, 7], [-1, 7], [0, 6], [1, 5],
      ];
      for (const [gy, hw] of rows) {
        px(-hw, gy, hw * 2, 1, '#090b10');
        if (gy > -6 && gy < 1) {
          px(-(hw - 1), gy, (hw - 1) * 2, 1, gy === -5 ? hi : gy === 0 ? shade : cap);
        }
      }
      px(-4, -4, 2, 2, spot);
      px(1, -5, 3, 2, spot);
      px(-2, -2, 3, 2, spot);
      px(3, -2, 2, 2, spot);
    };

    const drawLanternPost = (lx: number, ly: number, glowCol: string) => {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(lx - 8, ly + 8, 16, 6);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(lx - 3, ly - 24, 6, 34);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(lx - 1, ly - 22, 2, 30);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(lx - 7, ly - 30, 14, 12);
      ctx.fillStyle = glowCol;
      ctx.fillRect(lx - 5, ly - 28, 10, 8);
    };

    // BIOME 1 (NW): Enchanted Red Mushroom Village («قرية الفطر الحمراء»)
    drawMushroomCottage(220, 260, '#dc2626', '#f87171', '#78350f');
    drawMushroomCottage(460, 210, '#db2777', '#f472b6', '#4c1d95');
    drawMushroomCottage(190, 560, '#ea580c', '#fb923c', '#7c2d12');
    drawBigBiomeMushroom(360, 440, 3, '#dc2626', '#f87171', '#991b1b', '#fff');
    drawBigBiomeMushroom(580, 330, 2, '#9333ea', '#c084fc', '#581c87', '#f5d0fe');
    drawBigBiomeMushroom(130, 410, 3, '#eab308', '#fef08a', '#a16207', '#fffbeb');
    drawBigBiomeMushroom(280, 720, 3, '#ec4899', '#f9a8d4', '#9d174d', '#fdf2f8');
    drawLanternPost(310, 350, '#fde047');
    drawLanternPost(520, 420, '#fde047');
    drawLanternPost(260, 620, '#fda4af');

    // BIOME 2 (NE): Glowing Blue Spore Lagoon («بحيرة الفطر المضيئة»)
    {
      const lx = 1920;
      const ly = 210;
      const lw = 380;
      const lh = 260;
      ctx.fillStyle = '#0f3f3a';
      ctx.fillRect(lx - 18, ly - 16, lw + 36, lh + 32);
      ctx.fillStyle = '#334155';
      ctx.fillRect(lx - 10, ly - 10, lw + 20, lh + 20);
      ctx.fillStyle = '#0e7490';
      ctx.fillRect(lx, ly, lw, lh);
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(lx + 18, ly + 18, lw - 36, lh - 36);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(lx + 46, ly + 42, lw - 92, lh - 84);
      // Lilypads with pink lotus flowers
      for (const [px, py] of [[1970, 290], [2180, 260], [2210, 380], [2020, 410], [2110, 315]]) {
        ctx.fillStyle = '#15803d';
        ctx.fillRect(px - 14, py - 10, 28, 20);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(px - 10, py - 8, 20, 14);
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(px - 4, py - 4, 8, 8);
      }
      // Wooden fishing pier extending from West edge
      ctx.fillStyle = '#090b10';
      ctx.fillRect(1840, 318, 98, 44);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(1844, 322, 90, 36);
      for (let bx = 1850; bx < 1930; bx += 12) {
        ctx.fillStyle = '#a16207';
        ctx.fillRect(bx, 324, 8, 32);
      }
      // Glowing cyan/violet mushrooms around the pond
      drawBigBiomeMushroom(1860, 210, 3, '#06b6d4', '#67e8f9', '#155e75', '#ecfeff');
      drawBigBiomeMushroom(2280, 175, 3, '#6366f1', '#a5b4fc', '#312e81', '#e0e7ff');
      drawBigBiomeMushroom(2300, 495, 3, '#06b6d4', '#67e8f9', '#155e75', '#ecfeff');
      drawBigBiomeMushroom(1890, 540, 2, '#9333ea', '#d8b4fe', '#581c87', '#f5d0fe');
      drawBigBiomeMushroom(2120, 560, 3, '#2dd4bf', '#99f6e4', '#115e59', '#f0fdfa');
      drawLanternPost(1846, 304, '#67e8f9');
      drawLanternPost(2290, 320, '#67e8f9');
    }

    // BIOME 3 (SW): Golden Fungi Sanctuary (around SHROOM_RUSH NPC at 390, 1290)
    {
      // Fairy ring carpet glow
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      drawPixelCircleFill(ctx, 390, 1290, 185, 'rgba(250, 204, 21, 0.14)');
      drawPixelCircleStroke(ctx, 390, 1290, 176, 3, 'rgba(253, 224, 71, 0.45)');
      // Fairy ring of mini toadstools around the golden plaza
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const rx = 390 + Math.cos(ang) * 165;
        const ry = 1290 + Math.sin(ang) * 155;
        if (Math.hypot(rx - 490, ry - 1265) < 48) continue; // Keep entry path open!
        drawBigBiomeMushroom(rx, ry, 2, i % 2 === 0 ? '#eab308' : '#dc2626', i % 2 === 0 ? '#fef08a' : '#f87171', '#713f12', '#fff');
      }
      drawMushroomCottage(180, 1510, '#ca8a04', '#fef08a', '#713f12');
      drawBigBiomeMushroom(590, 1540, 3, '#eab308', '#fef08a', '#a16207', '#fffbeb');
      drawBigBiomeMushroom(170, 1080, 3, '#a855f7', '#d8b4fe', '#6b21a8', '#faf5ff');
      drawLanternPost(265, 1230, '#fde047');
      drawLanternPost(520, 1365, '#fde047');
    }

    // BIOME 4 (SE): Fiery Spore Clearing (around HOT_POTATO_SPORE NPC at 2010, 1290)
    {
      drawPixelCircleFill(ctx, 2010, 1290, 185, 'rgba(249, 115, 22, 0.14)');
      drawPixelCircleStroke(ctx, 2010, 1290, 176, 3, 'rgba(251, 146, 60, 0.45)');
      drawMushroomCottage(2210, 1500, '#dc2626', '#fb923c', '#7c2d12');
      drawBigBiomeMushroom(1820, 1530, 3, '#ea580c', '#fdba74', '#9a3412', '#ffedd5');
      drawBigBiomeMushroom(2250, 1080, 3, '#ef4444', '#fca5a5', '#991b1b', '#fef2f2');
      drawBigBiomeMushroom(2240, 1260, 2, '#f59e0b', '#fde047', '#b45309', '#fffbeb');
      drawBigBiomeMushroom(1790, 1090, 3, '#ec4899', '#f9a8d4', '#9d174d', '#fdf2f8');
      drawLanternPost(1890, 1220, '#fb923c');
      drawLanternPost(2140, 1370, '#fb923c');
    }

    // North & South Enchanted Mushroom Gardens flanking the grand avenues
    drawBigBiomeMushroom(860, 150, 3, '#dc2626', '#f87171', '#991b1b', '#fff');
    drawBigBiomeMushroom(1540, 150, 3, '#a855f7', '#d8b4fe', '#6b21a8', '#faf5ff');
    drawBigBiomeMushroom(1060, 110, 2, '#eab308', '#fef08a', '#a16207', '#fffbeb');
    drawBigBiomeMushroom(1340, 110, 2, '#06b6d4', '#67e8f9', '#155e75', '#ecfeff');
    drawBigBiomeMushroom(860, 1590, 3, '#06b6d4', '#67e8f9', '#155e75', '#ecfeff');
    drawBigBiomeMushroom(1540, 1590, 3, '#dc2626', '#f87171', '#991b1b', '#fff');
    drawBigBiomeMushroom(1060, 1610, 2, '#ec4899', '#f9a8d4', '#9d174d', '#fdf2f8');
    drawBigBiomeMushroom(1340, 1610, 2, '#eab308', '#fef08a', '#a16207', '#fffbeb');
    drawMushroomCottage(1010, 1530, '#7c3aed', '#c4b5fd', '#312e81');
    drawMushroomCottage(1390, 1530, '#0d9488', '#5eead4', '#134e4a');

    // Outer Parkour Mushroom Cap Stepping Stones on East & West borders
    drawBigBiomeMushroom(150, 880, 3, '#dc2626', '#f87171', '#991b1b', '#fff');
    drawBigBiomeMushroom(2250, 880, 3, '#06b6d4', '#67e8f9', '#155e75', '#ecfeff');

    // Subtle golden elliptical ring connecting all 15 NPCs around the mini-pitch
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.28)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(1200, 886, 345, 226, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Subtle glowing spotlight floor rings under the 3 featured front-arc NPCs
    drawPixelCircleFill(ctx, 1272, 1107, 32, 'rgba(249, 115, 22, 0.22)');
    drawPixelCircleStroke(ctx, 1272, 1107, 32, 2, 'rgba(251, 146, 60, 0.65)');
    drawPixelCircleFill(ctx, 1128, 1107, 34, 'rgba(236, 72, 153, 0.24)');
    drawPixelCircleStroke(ctx, 1128, 1107, 34, 2, 'rgba(244, 114, 182, 0.72)');
    drawPixelCircleFill(ctx, 997, 1069, 32, 'rgba(245, 158, 11, 0.22)');
    drawPixelCircleStroke(ctx, 997, 1069, 32, 2, 'rgba(253, 224, 71, 0.65)');

    // 7. Pixel Oak Fence Perimeter with Posts
    ctx.fillStyle = '#49301a';
    ctx.fillRect(16, 16, w - 32, 24);
    ctx.fillRect(16, h - 40, w - 32, 24);
    ctx.fillRect(16, 16, 24, h - 32);
    ctx.fillRect(w - 40, 16, 24, h - 32);
    ctx.fillStyle = '#78522e';
    ctx.fillRect(18, 18, w - 36, 20);
    ctx.fillRect(18, h - 38, w - 36, 20);
    ctx.fillRect(18, 18, 20, h - 36);
    ctx.fillRect(w - 38, 18, 20, h - 36);
    for (let px = 20; px < w - 24; px += 48) {
      ctx.fillStyle = '#a47546';
      ctx.fillRect(px, 16, 10, 24);
      ctx.fillRect(px, h - 40, 10, 24);
    }
  }

  private drawLobbyMonumentDetails(ctx: CanvasRenderingContext2D): void {
    const tSec = performance.now() * 0.001;
    const flamePulse = Math.floor(tSec * 6) % 2;

    // Gentle shimmering water ripples inside NE Glowing Spore Lagoon
    ctx.fillStyle = 'rgba(236, 254, 255, 0.35)';
    for (let i = 0; i < 6; i++) {
      const rx = 1970 + ((i * 58) % 290);
      const ry = 250 + ((i * 42) % 180) + Math.round(Math.sin(tSec * 2 + i) * 4);
      const rw = 16 + Math.round(Math.sin(tSec * 3 + i * 1.7) * 5);
      ctx.fillRect(rx, ry, rw, 3);
    }

    // Softly drifting magical Mushroom World spores / fireflies across outer biomes
    for (let i = 0; i < 18; i++) {
      const baseAngle = i * 0.35;
      const sx =
        i % 2 === 0
          ? 240 + ((i * 197) % 1920) + Math.sin(tSec * 1.1 + baseAngle) * 18
          : 120 + ((i * 233) % 2160) + Math.cos(tSec * 0.9 + baseAngle) * 18;
      const sy = 140 + ((i * 179) % 1480) + Math.sin(tSec * 1.4 + i) * 14;
      // Skip core courtyard center so text stays razor clean
      if (sx > 780 && sx < 1620 && sy > 560 && sy < 1200) continue;
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(tSec * 2.2 + i * 1.3));
      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(253, 224, 71, ${pulse.toFixed(2)})`
          : i % 3 === 1
            ? `rgba(103, 232, 249, ${pulse.toFixed(2)})`
            : `rgba(249, 168, 212, ${pulse.toFixed(2)})`;
      ctx.fillRect(Math.round(sx), Math.round(sy), 4, 4);
    }

    // Translate into the preserved Royal Courtyard Monument coordinates (+400, +320)
    ctx.save();
    ctx.translate(400, 320);

    // Animated golden torch flames atop the left & right monument columns
    for (const tx of [588, 1012]) {
      const ty = 176;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.fillRect(tx - 8, ty - 10, 16, 16);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(tx - 4, ty - 6 - flamePulse, 8, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(tx - 2, ty - 8 - flamePulse, 4, 6);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(tx - 1, ty - 6, 2, 3);
    }

    // 13 Waving Arab Country Flags around the monument
    for (const f of MONUMENT_FLAGS) {
      const topY = f.y - f.poleH;
      // Golden flagpole & black pixel shadow + finial orb
      ctx.fillStyle = '#090b10';
      ctx.fillRect(f.x - 1, topY, 4, f.poleH);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(f.x, topY + 2, 2, f.poleH - 2);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(f.x - 2, topY - 4, 6, 5);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(f.x - 1, topY - 3, 4, 3);

      const flagSprite = getOrBuildArabFlag(f.id, f.dir, f.w, f.h);
      const startX = f.dir === 1 ? f.x + 2 : f.x - f.w;
      const stripW = 2;
      for (let col = 0; col < f.w; col += stripW) {
        const distFromPole = f.dir === 1 ? col : f.w - stripW - col;
        const waveAmp = (distFromPole / f.w) * 1.9;
        const dy = Math.round(Math.sin(tSec * 4.4 + f.phase + distFromPole * 0.28) * waveAmp);
        ctx.drawImage(
          flagSprite,
          col,
          0,
          stripW,
          f.h,
          startX + col,
          topY + 1 + dy,
          stripW,
          f.h
        );
      }
    }
    ctx.restore();
  }

  private drawLobbyNpcs(
    ctx: CanvasRenderingContext2D,
    sim: GameSimulation,
    npcNames: Record<string, string>
  ): void {
    const human = sim.getHuman();
    const playersUnit = npcNames._players || 'Online';
    for (const npc of LOBBY_NPCS) {
      const near = human ? Math.hypot(human.x - npc.x, human.y - npc.y) < 72 : false;
      const label = npcNames[npc.id] || npc.id;
      const count = sim.getNpcPlayerCount(npc.id);
      drawUniqueNpc(ctx, npc, label, near, count, playersUnit);
    }
  }

  private bakeSoccerPitch(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const p = sim.world.pitchBounds!;
    ctx.fillStyle = '#252c36';
    ctx.fillRect(0, 0, sim.world.width, sim.world.height);
    // Pixel stadium stand border
    for (let x = 0; x < sim.world.width; x += 32) {
      for (let y = 0; y < sim.world.height; y += 32) {
        if (x < p.x - 24 || x >= p.x + p.w + 24 || y < p.y - 24 || y >= p.y + p.h + 24) {
          ctx.fillStyle = ((x / 32 + y / 32) & 1) === 0 ? '#2b333f' : '#242b35';
          ctx.fillRect(x, y, 32, 32);
        }
      }
    }
    ctx.fillStyle = '#472f19';
    ctx.fillRect(p.x - 26, p.y - 26, p.w + 52, p.h + 52);
    ctx.fillStyle = '#734f2c';
    ctx.fillRect(p.x - 22, p.y - 22, p.w + 44, p.h + 44);
    this.drawPitchTurfAndLines(ctx, p.x, p.y, p.w, p.h, p.goalH, true);
  }

  /**
   * Mainz 05 Mewa Arena-inspired Green & Black League Stadium ("PyArena"):
   * - Crisp stepped Green (#16a34a / #22c55e) & Black (#090d16 / #111827) tiers
   * - West Goal Ultras Standing Terrace (left curve)
   * - South Opposite Stand with giant pixel "P Y" facade lettering
   * - North Stand with VIP Lounge Floors, Broadcast TV Desks & Control Room Booth
   * - Open corner roof trusses & 4 corner floodlight towers
   */
  private bakePyArenaStadium(
    ctx: CanvasRenderingContext2D,
    sim: GameSimulation,
    chunkX = 0,
    chunkY = 0,
    chunkW = sim.world.width,
    chunkH = sim.world.height
  ): void {
    const w = sim.world.width;
    const h = sim.world.height;
    const p = sim.world.pitchBounds;
    const tp = sim.world.trainingPitchBounds;
    const vip = sim.world.vipZoneBounds;
    const ultras = sim.world.ultrasBounds;
    const cb = sim.world.controlBoothPos;
    if (!p || !vip || !ultras || !cb) return;

    const sx = 840;
    const sy = 460;
    const sw = 2160;
    const sh = 1600;

    const vis = (rx: number, ry: number, rw: number, rh: number): boolean =>
      !(rx + rw < chunkX - 32 || rx > chunkX + chunkW + 32 || ry + rh < chunkY - 32 || ry > chunkY + chunkH + 32);

    // -------------------------------------------------------------------------
    // 1. CLEAN COUNTRYSIDE CAMPUS FIELDS
    // -------------------------------------------------------------------------
    ctx.fillStyle = '#33592a';
    ctx.fillRect(chunkX, chunkY, chunkW, chunkH);
    const farmPlots: [number, number, number, number, string, string, boolean][] = [
      [0, 0, 820, 740, '#496b30', '#405f29', true],
      [3040, 0, 860, 1020, '#233b28', '#1e3322', false],
      [3040, 1020, 860, 1040, '#385f2c', '#325527', false],
      [0, 2440, 800, 580, '#786838', '#6b5c30', true],
      [3000, 2440, 900, 580, '#83723f', '#766636', true],
      [3100, 2060, 800, 380, '#446830', '#3d5e2b', true],
    ];
    for (const [fx, fy, fw, fh, c1, c2, furrows] of farmPlots) {
      if (!vis(fx, fy, fw, fh)) continue;
      ctx.fillStyle = c1;
      ctx.fillRect(fx, fy, fw, fh);
      if (furrows) {
        ctx.fillStyle = c2;
        for (let row = fy + 10; row < fy + fh; row += 18) {
          ctx.fillRect(fx, row, fw, 3);
        }
      }
      ctx.strokeStyle = '#253d1c';
      ctx.lineWidth = 3;
      ctx.strokeRect(fx, fy, fw, fh);
    }

    // -------------------------------------------------------------------------
    // 2. PAVED ASPHALT RING ROADS, TEAM ARRIVAL DRIVE, CURBS & CROSSWALKS
    // -------------------------------------------------------------------------
    ctx.fillStyle = '#232832';
    ctx.fillRect(60, 2310, w - 120, 125); // South Main Entrance Boulevard
    ctx.fillRect(60, 3030, w - 120, 150); // Outer Access Highway
    ctx.fillRect(745, 24, 95, 3006); // West Ring Road & Team Arrival Drive
    ctx.fillRect(3000, 24, 110, 2286); // East Ring Road & Medical Ambulance Drive
    ctx.fillStyle = '#64748b';
    ctx.fillRect(60, 2304, w - 120, 7);
    ctx.fillRect(60, 2433, w - 120, 7);
    ctx.fillRect(833, 460, 7, 1850);
    ctx.fillRect(3000, 460, 7, 1850);
    if (vis(60, 2300, w - 120, 900)) {
      ctx.fillStyle = '#e2e8f0';
      const lxStart = Math.max(100, Math.floor((chunkX - 72) / 72) * 72 + 100);
      const lxEnd = Math.min(w - 140, chunkX + chunkW + 72);
      for (let lx = lxStart; lx < lxEnd; lx += 72) {
        ctx.fillRect(lx, 2370, 38, 4);
        ctx.fillRect(lx, 3102, 44, 5);
      }
      for (let cy = 2322; cy < 2424; cy += 18) {
        ctx.fillRect(1140, cy, 48, 9);
        ctx.fillRect(1896, cy, 48, 9);
        ctx.fillRect(2640, cy, 48, 9);
      }
    }
    if (vis(740, 320, 110, 1080) || vis(2990, 320, 130, 1080)) {
      ctx.fillStyle = '#e2e8f0';
      for (let cx = 758; cx < 830; cx += 16) {
        ctx.fillRect(cx, 1230, 8, 56);
      }
      for (let cx = 3014; cx < 3098; cx += 16) {
        ctx.fillRect(cx, 1230, 8, 56);
      }
      // West Team Bus Drop-off & East Ambulance Bay outside North Wing gates (y: 356..444)
      ctx.fillStyle = '#15803d';
      ctx.fillRect(746, 352, 94, 92);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(752, 358, 84, 80);
      ctx.fillStyle = '#4ade80';
      ctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TEAM GATE', 794, 398);

      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(3000, 352, 108, 92);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(3004, 358, 98, 80);
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('AMBULANCE', 3053, 398);
    }

    // -------------------------------------------------------------------------
    // 3. ORDERLY WEST PARKING LOT & TEAM COACH BAY
    // -------------------------------------------------------------------------
    if (vis(76, 740, 656, 1564)) {
      ctx.fillStyle = '#1c212b';
      ctx.fillRect(76, 740, 656, 1564);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      ctx.strokeRect(76, 740, 656, 1564);

      const carPalette = ['#0f172a', '#cbd5e1', '#15803d', '#f1f5f9', '#334155', '#16a34a'];
      for (let rowY = 810; rowY < 2060; rowY += 205) {
        if (!vis(100, rowY, 610, 180)) continue;
        ctx.fillStyle = '#475569';
        ctx.fillRect(102, rowY, 604, 22);
        ctx.fillStyle = '#166534';
        ctx.fillRect(108, rowY + 4, 592, 14);
        for (let bx = 124; bx <= 664; bx += 54) {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(bx, rowY + 26, 3, 66);
          ctx.fillRect(bx, rowY + 112, 3, 66);
          if (bx < 664) {
            ctx.fillStyle = '#64748b';
            ctx.fillRect(bx + 10, rowY + 30, 34, 4);
            ctx.fillRect(bx + 10, rowY + 170, 34, 4);
          }
        }
        for (let slot = 0; slot < 8; slot++) {
          if (rowY === 1220 && slot >= 5) continue;
          const cx = 132 + slot * 54;
          const cy = rowY + 36;
          const bodyCol = carPalette[(slot + Math.floor(rowY / 205)) % carPalette.length];
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.fillRect(cx + 3, cy + 4, 34, 48);
          ctx.fillStyle = bodyCol;
          ctx.fillRect(cx, cy, 34, 46);
          ctx.fillStyle = '#090d16';
          ctx.fillRect(cx + 4, cy + 9, 26, 26);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(cx + 6, cy + 10, 22, 6);
          ctx.fillRect(cx + 6, cy + 28, 22, 5);
          ctx.fillStyle = bodyCol;
          ctx.fillRect(cx + 6, cy + 17, 22, 10);
        }
      }

      if (vis(480, 1175, 240, 100)) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(486, 1180, 226, 86);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.strokeRect(486, 1180, 226, 86);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(498, 1192, 198, 56);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(504, 1198, 186, 44);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(512, 1213, 160, 14);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(676, 1200, 12, 40);
        ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('PYARENA COACH', 592, 1222);
      }

      if (vis(100, 2120, 610, 165)) {
        ctx.fillStyle = '#293241';
        ctx.fillRect(108, 2124, 596, 152);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3;
        ctx.strokeRect(108, 2124, 596, 152);
        for (let mx = 140; mx < 390; mx += 82) {
          ctx.fillStyle = mx === 222 ? '#e2e8f0' : '#16a34a';
          ctx.fillRect(mx, 2144, 62, 112);
        }
        ctx.fillStyle = '#475569';
        ctx.fillRect(460, 2180, 210, 24);
      }
      ctx.font = '700 22px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
      ctx.fillText('P  PARKING', 404, 774);
    }

    // -------------------------------------------------------------------------
    // 4. NW PRESS & MEDIA ANNEX (x: 150..690, y: 480..670)
    // -------------------------------------------------------------------------
    if (vis(145, 475, 565, 220)) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(162, 492, 542, 192);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(150, 480, 540, 190);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(158, 488, 524, 134);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(150, 614, 540, 14);
      ctx.fillStyle = '#0c273d';
      ctx.fillRect(156, 628, 528, 38);
      for (let wx = 170; wx < 670; wx += 44) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(wx, 632, 34, 28);
      }
      ctx.font = '700 12px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('PRESS & MEDIA ANNEX', 420, 560);
    }

    // -------------------------------------------------------------------------
    // 5a. WALLED INDOOR FUTSAL ARENA (NE Wing x: 3160..3780, y: 120..520)
    // -------------------------------------------------------------------------
    const fp = sim.world.futsalPitchBounds;
    if (fp && vis(3140, 80, 660, 460)) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(3172, 132, 620, 400);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(3160, 120, 620, 400);
      // Indoor blue synthetic court floor
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(3184, 144, 572, 352);
      for (let fx = 3200; fx < 3740; fx += 45) {
        ctx.fillStyle = Math.floor(fx / 45) % 2 === 0 ? '#0284c7' : '#0369a1';
        ctx.fillRect(fx, 160, Math.min(45, 3740 - fx), 320);
      }
      // Crisp white indoor futsal markings
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
      ctx.lineWidth = 2;
      ctx.strokeRect(fp.x, fp.y, fp.w, fp.h);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
      ctx.fillRect(fp.x + fp.w / 2 - 1, fp.y, 2, fp.h);
      drawPixelCircleStroke(ctx, fp.x + fp.w / 2, fp.y + fp.h / 2, 46, 2, '#f8fafc');
      ctx.strokeRect(fp.x, fp.y + fp.h / 2 - 72, 62, 144);
      ctx.strokeRect(fp.x + fp.w - 62, fp.y + fp.h / 2 - 72, 62, 144);
      // Left & right indoor goal nets
      const fgy = fp.y + fp.h / 2 - fp.goalH / 2;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.fillRect(fp.x - 16, fgy, 16, fp.goalH);
      ctx.fillRect(fp.x + fp.w, fgy, 16, fp.goalH);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.strokeRect(fp.x - 16, fgy, 16, fp.goalH);
      ctx.strokeRect(fp.x + fp.w, fgy, 16, fp.goalH);
      // Solid Arena Walls (matching solidRects with West & South doorways)
      ctx.fillStyle = '#334155';
      ctx.fillRect(3160, 120, 620, 24);
      ctx.fillRect(3160, 144, 24, 126);
      ctx.fillRect(3160, 370, 24, 150);
      ctx.fillRect(3756, 144, 24, 376);
      ctx.fillRect(3184, 496, 236, 24);
      ctx.fillRect(3520, 496, 236, 24);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(3160, 120, 620, 5);
      // Doorway threshold mats
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(3160, 270, 24, 100);
      ctx.fillRect(3420, 496, 100, 24);
      // Facility sign banner
      ctx.fillStyle = '#090d16';
      ctx.fillRect(3330, 88, 280, 26);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(3330, 88, 280, 26);
      ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText('INDOOR FUTSAL · صالة الصالات', 3470, 101);
    }

    // -------------------------------------------------------------------------
    // 5b. TENNIS COURT (East-Mid x: 3160..3780, y: 580..960)
    // -------------------------------------------------------------------------
    const tc = sim.world.tennisCourtBounds;
    if (tc && vis(3140, 550, 660, 430)) {
      ctx.fillStyle = '#14532d';
      ctx.fillRect(3160, 580, 620, 380);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(3172, 592, 596, 356);
      // Hardcourt royal blue play surface
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(tc.x, tc.y, tc.w, tc.h);
      // White doubles, singles & service court lines
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(tc.x, tc.y, tc.w, tc.h);
      ctx.strokeRect(tc.x, tc.y + 34, tc.w, tc.h - 68); // Singles sidelines
      const srvL = tc.x + 120;
      const srvR = tc.x + tc.w - 120;
      ctx.beginPath();
      ctx.moveTo(srvL, tc.y + 34);
      ctx.lineTo(srvL, tc.y + tc.h - 34);
      ctx.moveTo(srvR, tc.y + 34);
      ctx.lineTo(srvR, tc.y + tc.h - 34);
      ctx.moveTo(srvL, tc.y + tc.h / 2);
      ctx.lineTo(srvR, tc.y + tc.h / 2);
      ctx.stroke();
      // Center Tennis Net + steel posts
      const netX = tc.x + tc.w / 2;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(netX - 2, tc.y - 8, 4, tc.h + 16);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
      for (let ny = tc.y; ny < tc.y + tc.h; ny += 8) {
        ctx.fillRect(netX - 1, ny, 2, 4);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(netX - 4, tc.y - 10, 8, 8);
      ctx.fillRect(netX - 4, tc.y + tc.h + 2, 8, 8);
      // Chain-link perimeter fences (West & South open gates)
      ctx.fillStyle = '#64748b';
      ctx.fillRect(3160, 580, 620, 12);
      ctx.fillRect(3160, 592, 12, 128);
      ctx.fillRect(3160, 820, 12, 140);
      ctx.fillRect(3768, 592, 12, 368);
      ctx.fillRect(3172, 948, 248, 12);
      ctx.fillRect(3520, 948, 248, 12);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(3160, 720, 12, 100);
      ctx.fillRect(3420, 948, 100, 12);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(3340, 554, 260, 22);
      ctx.fillStyle = '#bef264';
      ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TENNIS COURT · ملعب التنس', 3470, 565);
    }

    // -------------------------------------------------------------------------
    // 5. EAST RESERVE / TRAINING PITCH (ملعب رديف, x: 3150..3710, y: 1060..1440)
    // -------------------------------------------------------------------------
    if (tp && vis(tp.x - 50, tp.y - 80, tp.w + 100, tp.h + 130)) {
      ctx.fillStyle = '#1f2836';
      ctx.fillRect(tp.x - 42, tp.y - 76, tp.w + 84, tp.h + 118);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.strokeRect(tp.x - 24, tp.y - 24, tp.w + 48, tp.h + 48);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(tp.x + 80, tp.y - 62, 240, 26);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(tp.x + 86, tp.y - 56, 228, 14);
      ctx.font = '700 11px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#86efac';
      ctx.fillText('RESERVE PITCH · ملعب رديف', tp.x + tp.w / 2, tp.y - 50);
      this.drawPitchTurfAndLines(ctx, tp.x, tp.y, tp.w, tp.h, tp.goalH, true);
    }

    // -------------------------------------------------------------------------
    // 5c. SOUTH VILLAGE: BASKETBALL COURT, FAN ZONE PLAZA & PY BISTRO RESTAURANT (y: 2440..3020)
    // -------------------------------------------------------------------------
    const bc = sim.world.basketballCourtBounds;
    if (vis(835, 2440, 2145, 585)) {
      // Unified stone promenade plaza across the South Fan Village (x: 840..2980, y: 2440..3024)
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(840, 2440, 2140, 584);
      ctx.strokeStyle = '#293548';
      ctx.lineWidth = 2;
      for (let gx = 840; gx <= 2980; gx += 75) {
        ctx.beginPath();
        ctx.moveTo(gx, 2440);
        ctx.lineTo(gx, 3024);
        ctx.stroke();
      }

      // 1) Basketball Court (SW Village x: 920..1480, y: 2510..2870)
      if (bc && vis(870, 2465, 660, 470)) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(bc.x - 40, bc.y - 35, bc.w + 80, bc.h + 70);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(bc.x - 24, bc.y - 22, bc.w + 48, bc.h + 44);
        // Maple hardwood floorboards
        for (let bx = 0; bx < bc.w; bx += 28) {
          ctx.fillStyle = Math.floor(bx / 28) % 2 === 0 ? '#d97706' : '#c26907';
          ctx.fillRect(bc.x + bx, bc.y, Math.min(28, bc.w - bx), bc.h);
        }
        // Key / Paint Zones
        ctx.fillStyle = '#15803d';
        ctx.fillRect(bc.x, bc.y + bc.h / 2 - 58, 108, 116);
        ctx.fillRect(bc.x + bc.w - 108, bc.y + bc.h / 2 - 58, 108, 116);
        // Crisp white court lines + 3pt arcs
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.strokeRect(bc.x, bc.y, bc.w, bc.h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bc.x + bc.w / 2 - 1.5, bc.y, 3, bc.h);
        ctx.strokeRect(bc.x, bc.y + bc.h / 2 - 58, 108, 116);
        ctx.strokeRect(bc.x + bc.w - 108, bc.y + bc.h / 2 - 58, 108, 116);
        drawPixelCircleStroke(ctx, bc.x + bc.w / 2, bc.y + bc.h / 2, 46, 2, '#ffffff');
        ctx.beginPath();
        ctx.arc(bc.x + 28, bc.y + bc.h / 2, 132, -Math.PI * 0.44, Math.PI * 0.44);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bc.x + bc.w - 28, bc.y + bc.h / 2, 132, Math.PI * 0.56, Math.PI * 1.44);
        ctx.stroke();
        // Left & Right Backboards, Rims & Stanchions
        for (const isLeft of [true, false]) {
          const sxPos = isLeft ? 896 : 1482;
          const rimX = isLeft ? bc.x + 28 : bc.x + bc.w - 28;
          const rimY = bc.y + bc.h / 2;
          ctx.fillStyle = '#090b10';
          ctx.fillRect(sxPos, 2678, 22, 24);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(sxPos + 4, 2682, 14, 16);
          // Backboard & Orange Rim
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(isLeft ? bc.x + 10 : bc.x + bc.w - 16, rimY - 24, 6, 48);
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(rimX, rimY, 12, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#090d16';
        ctx.fillRect(bc.x + 140, bc.y - 32, 280, 22);
        ctx.fillStyle = '#fb923c';
        ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BASKETBALL · كرة السلة', bc.x + bc.w / 2, bc.y - 21);
      }

      // 2) Fan Zone Plaza (South-Center x: 1580..2260, y: 2475..2960)
      if (vis(1570, 2465, 700, 520)) {
        ctx.fillStyle = '#14532d';
        ctx.fillRect(1750, 2580, 340, 290);
        ctx.fillStyle = '#166534';
        ctx.fillRect(1760, 2590, 320, 270);
        // Watch-Party Stage Deck
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(1788, 2536, 264, 52);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(1788, 2584, 264, 5);
        // Screen Housing Base
        ctx.fillStyle = '#05070c';
        ctx.fillRect(1796, 2492, 248, 34);
        // Spectator Seating Benches facing screen
        for (let row = 0; row < 3; row++) {
          const by = 2640 + row * 60;
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(1786, by, 120, 22);
          ctx.fillRect(1934, by, 120, 22);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(1786, by + 18, 120, 4);
          ctx.fillRect(1934, by + 18, 120, 4);
        }
        // Mini Fan Merch Kiosk on West side of Fan Zone (1620..1740, y: 2600..2652)
        ctx.fillStyle = '#090d16';
        ctx.fillRect(1620, 2600, 120, 52);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(1620, 2642, 120, 10);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('MERCH KIOSK', 1680, 2622);
        // Plaza Banner
        ctx.fillStyle = '#090d16';
        ctx.fillRect(1810, 2888, 220, 26);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.strokeRect(1810, 2888, 220, 26);
        ctx.fillStyle = '#86efac';
        ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.fillText('FAN ZONE · الفان زون', 1920, 2901);
      }

      // 3) Stadium Restaurant & Café (PY BISTRO, SE Village x: 2350..2900, y: 2495..2920)
      if (vis(2330, 2465, 600, 480)) {
        // Cozy Bistro checkered tile interior
        for (let tx = 2368; tx < 2882; tx += 24) {
          for (let ty = 2513; ty < 2730; ty += 24) {
            ctx.fillStyle = ((tx + ty) / 24) % 2 === 0 ? '#334155' : '#1e293b';
            ctx.fillRect(tx, ty, Math.min(24, 2882 - tx), Math.min(24, 2730 - ty));
          }
        }
        // Bistro walls matching solidRects
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(2350, 2495, 550, 18);
        ctx.fillRect(2350, 2513, 18, 210);
        ctx.fillRect(2882, 2513, 18, 210);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(2350, 2495, 550, 5);
        // Kitchen equipment & grill along back wall
        ctx.fillStyle = '#475569';
        ctx.fillRect(2430, 2518, 120, 24);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(2446, 2524, 28, 12);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(2484, 2524, 28, 12);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(2568, 2518, 70, 24);
        // Service Counter (matching solidRects 2440, 2560, 320, 28)
        ctx.fillStyle = '#78350f';
        ctx.fillRect(2440, 2560, 320, 28);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(2444, 2564, 312, 8);
        // Outdoor Dining Terrace + 3 Umbrella Tables
        ctx.fillStyle = '#293548';
        ctx.fillRect(2368, 2730, 514, 175);
        for (const tx of [2420, 2580, 2740]) {
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.fillRect(tx + 4, 2794, 56, 42);
          ctx.fillStyle = '#92400e';
          ctx.fillRect(tx, 2790, 56, 42);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(tx + 8, 2794, 40, 34);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(tx + 24, 2794, 8, 34);
        }
        ctx.fillStyle = '#090d16';
        ctx.fillRect(2485, 2468, 280, 24);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.strokeRect(2485, 2468, 280, 24);
        ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fde047';
        ctx.fillText('PY BISTRO · مطعم الملعب', 2625, 2480);
      }
    }

    // -------------------------------------------------------------------------
    // 6. SE ACADEMY CLUBHOUSE (x: 3150..3710, y: 1620..1860)
    // -------------------------------------------------------------------------
    if (vis(3145, 1615, 580, 260)) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(3162, 1632, 560, 240);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(3150, 1620, 560, 240);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(3158, 1628, 544, 170);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(3150, 1792, 560, 16);
      ctx.fillStyle = '#0c273d';
      ctx.fillRect(3158, 1808, 544, 44);
      for (let gx = 3176; gx < 3680; gx += 52) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(gx, 1814, 38, 32);
      }
      ctx.font = '700 13px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('ACADEMY & CLUBHOUSE', 3430, 1718);
    }

    // -------------------------------------------------------------------------
    // 7. SOUTH PROMENADE FORECOURT, LAWN MEDIAN, BOLLARDS & 2.5D KIOSKS
    // -------------------------------------------------------------------------
    if (vis(840, 2055, 2160, 260)) {
      ctx.fillStyle = '#2d3544';
      ctx.fillRect(840, 2060, 2160, 250);
      ctx.strokeStyle = '#384354';
      ctx.lineWidth = 2;
      for (let px = 840; px <= 3000; px += 90) {
        ctx.beginPath();
        ctx.moveTo(px, 2060);
        ctx.lineTo(px, 2310);
        ctx.stroke();
      }
      for (let py = 2060; py <= 2310; py += 62) {
        ctx.beginPath();
        ctx.moveTo(840, py);
        ctx.lineTo(3000, py);
        ctx.stroke();
      }
      for (const [gx, gw] of [
        [860, 880],
        [2100, 880],
      ] as [number, number][]) {
        ctx.fillStyle = '#3b7332';
        ctx.fillRect(gx, 2236, gw, 54);
        ctx.fillStyle = '#48883c';
        ctx.fillRect(gx + 4, 2240, gw - 8, 46);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(gx, 2232, gw, 4);
        ctx.fillRect(gx, 2290, gw, 4);
      }

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(1750, 2060, 340, 250);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(1774, 2060, 292, 250);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(1774, 2060, 8, 250);
      ctx.fillRect(2058, 2060, 8, 250);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(1840, 2138, 160, 56);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(1846, 2144, 148, 44);
      ctx.fillStyle = '#0b111c';
      ctx.fillRect(1852, 2150, 136, 32);
      ctx.font = '700 12px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#86efac';
      ctx.fillText('POTATOLIGA', 1920, 2161);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('MAIN GATE ↑', 1920, 2175);

      for (let bx = 900; bx <= 2940; bx += 64) {
        if ((bx > 1755 && bx < 2085) || (bx >= 1495 && bx <= 1742)) continue;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(bx, 2212, 10, 16);
        ctx.fillStyle = '#475569';
        ctx.fillRect(bx, 2224, 10, 4);
      }

      const drawArchitecturalPavilion = (
        kx: number,
        ky: number,
        kw: number,
        kh: number,
        title: string,
        accent: string
      ) => {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(kx + 8, ky + 10, kw, kh);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(kx, ky, kw, kh - 44);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(kx + 6, ky + 6, kw - 12, kh - 56);
        ctx.fillStyle = accent;
        ctx.fillRect(kx - 4, ky + kh - 48, kw + 8, 16);
        ctx.fillStyle = '#091f32';
        ctx.fillRect(kx + 4, ky + kh - 32, kw - 8, 32);
        for (let wx = kx + 12; wx < kx + kw - 20; wx += 44) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(wx, ky + kh - 28, 34, 24);
        }
        ctx.font = '700 12px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(title, kx + kw / 2, ky + 34);
      };
      drawArchitecturalPavilion(1280, 2105, 210, 112, 'TICKET OFFICE', '#16a34a');
      drawArchitecturalPavilion(2350, 2105, 210, 112, 'PY FAN STORE', '#22c55e');

      // Exterior Forecourt Plaza Jumbotron & Stone Plinth (x: 1494..1746, y: 2016..2206)
      if (vis(1486, 2008, 268, 210)) {
        // Plinth drop shadow + solid stone pedestal (matches worldBuilders solidRect 1506, 2170, 228, 36)
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(1512, 2176, 228, 36);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(1506, 2170, 228, 36);
        ctx.fillStyle = '#334155';
        ctx.fillRect(1510, 2174, 220, 28);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(1510, 2174, 220, 4);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(1516, 2182, 208, 16);
        ctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#86efac';
        ctx.fillText('PYARENA · PLAZA SCREEN', 1620, 2190);
        // Twin steel legs
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(1542, 2162, 16, 12);
        ctx.fillRect(1682, 2162, 16, 12);
        // Main Outdoor LED Cabinet (16:9 inner screen 240x135)
        ctx.fillStyle = '#05070c';
        ctx.fillRect(1494, 2016, 252, 150);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(1498, 2020, 244, 142);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(1494, 2012, 252, 5);
      }

      // SW & SE Fan Entrance Concourse Walkways leading up into the South Gate Turnstiles
      for (const fgX of [1100, 2600]) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(fgX - 10, 2060, 160, 250);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(fgX, 2060, 140, 250);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(fgX, 2060, 5, 250);
        ctx.fillRect(fgX + 135, 2060, 5, 250);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(fgX + 20, 2142, 100, 38);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(fgX + 24, 2146, 92, 30);
        ctx.fillStyle = '#0b111c';
        ctx.fillRect(fgX + 28, 2150, 84, 22);
        ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#86efac';
        ctx.fillText('FAN GATE ↑', fgX + 70, 2161);
      }

      const treeCoords: [number, number][] = [
        [980, 2254], [1120, 2254], [1540, 2254], [1680, 2254],
        [2160, 2254], [2300, 2254], [2720, 2254], [2860, 2254],
      ];
      for (const [tx, ty] of treeCoords) {
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fillRect(tx - 16, ty - 8, 42, 40);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(tx - 20, ty - 20, 40, 40);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(tx - 15, ty - 16, 30, 30);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(tx - 9, ty - 12, 16, 12);
      }
    }

    if (!vis(sx - 20, 0, sw + 60, sh + 480)) {
      return;
    }

    // =========================================================================
    // 8. MAIN STADIUM EXTERIOR SHELL & CLEAN BRUSHED CONCRETE CONCOURSE
    // =========================================================================
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(sx + 20, sy + 20, sw, sh);

    ctx.fillStyle = '#1b222f';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = '#232c3d';
    ctx.lineWidth = 2;
    for (let cx = sx + 80; cx < sx + sw; cx += 80) {
      ctx.beginPath();
      ctx.moveTo(cx, sy);
      ctx.lineTo(cx, sy + sh);
      ctx.stroke();
    }
    for (let cy = sy + 80; cy < sy + sh; cy += 80) {
      ctx.beginPath();
      ctx.moveTo(sx, cy);
      ctx.lineTo(sx + sw, cy);
      ctx.stroke();
    }

    // West & East Outer Facade Walls (y: 460..2060)
    ctx.fillStyle = '#070a10';
    ctx.fillRect(sx, 460, 32, sh);
    ctx.fillRect(sx + sw - 32, 460, 32, sh);
    if (vis(sx, 460, 40, sh) || vis(sx + sw - 40, 460, 40, sh)) {
      for (let ry = 480; ry < sy + sh - 180; ry += 56) {
        if (ry > 1135 && ry < 1385) continue;
        ctx.fillStyle = '#15803d';
        ctx.fillRect(sx + 4, ry, 24, 24);
        ctx.fillRect(sx + sw - 28, ry, 24, 24);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sx + 8, ry + 28, 16, 20);
        ctx.fillRect(sx + sw - 24, ry + 28, 16, 20);
      }
    }
    ctx.fillStyle = '#166534';
    ctx.fillRect(sx - 4, 1155, 40, 210);
    ctx.fillRect(sx + sw - 36, 1155, 40, 210);

    // =========================================================================
    // 8a. GRAND UEFA CATEGORY-4 LOCKER ROOMS & COMPETITION PAVILION (y: 20..460 — 440px DEEP!)
    // =========================================================================
    if (vis(sx - 10, 14, sw + 20, 452)) {
      ctx.fillStyle = '#070a10';
      ctx.fillRect(sx, 20, sw, 440);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(sx, 20, sw, 6);

      // Grand 108px Competition Concourse Corridor (y: 336..444 — warm flesh terrazzo stone floor!)
      ctx.fillStyle = '#d9a484';
      ctx.fillRect(sx + 32, 336, sw - 64, 108);
      for (let tx = sx + 48; tx < sx + sw - 48; tx += 64) {
        ctx.fillStyle = '#e6b89c';
        ctx.fillRect(tx, 342, 60, 96);
      }
      // Continuous Warm Flesh-Sandstone Players' Runway Carpet along Corridor (y: 368..412)
      ctx.fillStyle = '#f0cbb2';
      ctx.fillRect(sx + 40, 368, sw - 80, 44);
      ctx.fillStyle = '#b97e5c';
      ctx.fillRect(sx + 40, 368, sw - 80, 3);
      ctx.fillRect(sx + 40, 409, sw - 80, 3);
      // Warm brass guide chevrons pointing to Mixed Zone & Players' Tunnel
      ctx.fillStyle = '#92400e';
      for (let gx = 960; gx < 1760; gx += 130) {
        ctx.fillRect(gx, 386, 12, 8);
        ctx.fillRect(gx + 12, 388, 7, 4);
      }
      for (let gx = 2080; gx < 2880; gx += 130) {
        ctx.fillRect(gx + 7, 386, 12, 8);
        ctx.fillRect(gx, 388, 7, 4);
      }

      // Outer & Partition Walls matching solidRects
      ctx.fillStyle = '#090d16';
      ctx.fillRect(sx, 20, sw, 16);
      ctx.fillRect(sx, 36, 32, 320);
      ctx.fillRect(sx + sw - 32, 36, 32, 320);
      ctx.fillRect(sx, 444, 974, 16);
      ctx.fillRect(2026, 444, 974, 16);

      // --- 1) REFEREES' SUITE (872..1106, y: 36..326 -> 234x290) ---
      ctx.fillStyle = '#1d2536';
      ctx.fillRect(872, 36, 234, 290);
      // Wood plank border & lounge rug
      ctx.fillStyle = '#293548';
      ctx.fillRect(884, 158, 210, 124);
      // Referees' Officer Lockers (North wall)
      for (let i = 0; i < 4; i++) {
        const lx = 882 + i * 34;
        ctx.fillStyle = '#090d16';
        ctx.fillRect(lx, 42, 30, 34);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(lx + 4, 46, 22, 6);
        ctx.fillStyle = '#334155';
        ctx.fillRect(lx + 7, 56, 16, 14);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(lx + 3, 78, 24, 10);
      }
      // Interactive Adidas-2026-Inspired Referee Kits Rack Base (884..1016, y: 98..152)
      ctx.fillStyle = '#090d16';
      ctx.fillRect(884, 98, 132, 54);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(888, 102, 124, 46);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(884, 98, 132, 54);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(892, 104, 116, 4);
      // Referees' Private Shower & Cedar Sauna (1026..1100, y: 42..148)
      ctx.fillStyle = '#0e7490';
      ctx.fillRect(1026, 42, 72, 54);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(1034, 50, 56, 38);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(1026, 100, 72, 46);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(1034, 108, 56, 30);
      // VAR Multi-Monitor & Match Report Desk + Lounge Sofas
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(896, 174, 118, 42);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(906, 180, 28, 16);
      ctx.fillRect(942, 180, 28, 16);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(978, 180, 26, 16);
      ctx.fillStyle = '#111827';
      ctx.fillRect(898, 232, 114, 24);
      ctx.fillStyle = '#475569';
      ctx.fillRect(904, 236, 102, 16);

      // --- 2) INDOOR WARM-UP TURF & PHYSIO LAB (1114..1366, y: 36..326 -> 252x290) ---
      ctx.fillStyle = '#132a1d';
      ctx.fillRect(1114, 36, 252, 290);
      // 4-Lane Indoor Sprint Turf Track
      ctx.fillStyle = '#15803d';
      ctx.fillRect(1126, 114, 228, 162);
      for (let lane = 0; lane < 4; lane++) {
        ctx.fillStyle = lane % 2 === 0 ? '#16a34a' : '#15803d';
        ctx.fillRect(1126 + lane * 57, 114, 57, 162);
      }
      ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
      for (let ty = 134; ty < 268; ty += 34) {
        ctx.fillRect(1126, ty, 228, 2);
      }
      // Orange Agility Hurdles & Cones
      for (let hx = 1146; hx < 1340; hx += 48) {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(hx, 152, 22, 6);
        ctx.fillRect(hx + 6, 218, 10, 10);
      }
      // Stationary Wattbikes & Spare Boot Wall (North)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(1126, 44, 140, 48);
      for (let kx = 1134; kx < 1256; kx += 22) {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(kx, 52, 14, 28);
      }
      for (const bx of [1288, 1326]) {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(bx, 48, 26, 44);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(bx + 6, 52, 14, 12);
      }

      // --- 3) HOME TEAM CHAMPIONSHIP LOCKER ROOM (1374..1806, y: 36..326 -> 432x290!) ---
      ctx.fillStyle = '#0e1622';
      ctx.fillRect(1374, 36, 432, 290);
      // 3a) Home Hydrotherapy, Whirlpool, Ice-Bath & Showers Suite (1374..1486)
      ctx.fillStyle = '#152232';
      ctx.fillRect(1374, 36, 112, 290);
      for (let ty = 40; ty < 320; ty += 16) {
        ctx.fillStyle = '#1d2d42';
        ctx.fillRect(1376, ty, 108, 1);
      }
      // Ice-Bath Plunge Pool
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(1384, 46, 92, 66);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(1390, 52, 80, 54);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(1396, 58, 32, 10);
      // Heated Whirlpool Spa
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(1384, 120, 92, 54);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(1390, 126, 80, 42);
      // 3 Private Glass Shower Stalls
      for (let i = 0; i < 3; i++) {
        const syS = 184 + i * 32;
        ctx.fillStyle = '#090d16';
        ctx.fillRect(1384, syS, 54, 28);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(1390, syS + 5, 36, 18);
      }
      // Cedar Sauna Cabin
      ctx.fillStyle = '#78350f';
      ctx.fillRect(1384, 282, 92, 36);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(1390, 288, 80, 24);
      // Frosted glass shower partition (matching solidRects 1486, 36..196)
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(1486, 36, 8, 160);

      // 3b) Home Horseshoe Dressing Hall (1494..1806)
      // Emerald Championship Carpet & Central Inlaid Crest
      ctx.fillStyle = '#14532d';
      ctx.fillRect(1514, 106, 260, 198);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3;
      ctx.strokeRect(1514, 106, 260, 198);
      drawPixelCircleStroke(ctx, 1644, 205, 36, 3, '#eab308');
      // Central Coach Tactical Briefing Island
      ctx.fillStyle = '#05070c';
      ctx.fillRect(1588, 180, 112, 50);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(1594, 186, 100, 38);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1;
      ctx.strokeRect(1598, 190, 92, 30);
      // 7 Luxury Oak & Leather North Wall Lockers + 4 East Wall Lockers (large full kits drawn live!)
      for (let i = 0; i < 7; i++) {
        const lx = 1500 + i * 42;
        ctx.fillStyle = '#05070c';
        ctx.fillRect(lx, 38, 40, 56);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(lx + 2, 40, 36, 6);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(lx + 3, 94, 34, 10);
      }
      for (let i = 0; i < 4; i++) {
        const ly = 112 + i * 48;
        ctx.fillStyle = '#05070c';
        ctx.fillRect(1760, ly, 42, 44);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(1794, ly + 2, 6, 40);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(1750, ly + 4, 9, 36);
      }
      // Physio Massage Table & Hydration Fridge Bar (SW corner of Home Hall)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(1502, 236, 62, 32);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(1506, 240, 54, 24);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(1502, 276, 54, 34);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(1508, 282, 42, 22);
      // Large Interactive Home Kit Display Rack Base (1638..1768, y: 108..172)
      ctx.fillStyle = '#090d16';
      ctx.fillRect(1638, 108, 130, 62);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(1642, 112, 122, 54);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3;
      ctx.strokeRect(1638, 108, 130, 62);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(1646, 114, 114, 4);

      // --- 4) CENTRAL MIXED ZONE & FLASH INTERVIEW HALL (1814..2026, y: 36..336) ---
      ctx.fillStyle = '#131d2e';
      ctx.fillRect(1814, 36, 212, 300);
      // Official Sponsor Press Backdrop Wall (1838..2002, y: 44..70)
      ctx.fillStyle = '#05070c';
      ctx.fillRect(1838, 44, 164, 26);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(1842, 48, 156, 18);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(1842, 48, 156, 2);
      // Flash Interview Podium & Emerald/Red Press Carpet
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(1836, 98, 168, 76);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(1856, 110, 128, 52);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(1856, 110, 128, 3);
      // 3 Broadcast TV Camera Tripods + Lights
      for (const camX of [1846, 1914, 1982]) {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(camX, 82, 16, 12);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(camX + 4, 76, 8, 6);
      }
      // Central Flesh-Sandstone Concourse Carpet connecting Mixed Zone into Tunnel (y: 186..336)
      ctx.fillStyle = '#e4b496';
      ctx.fillRect(1838, 186, 164, 150);
      ctx.fillStyle = '#f0cbb2';
      ctx.fillRect(1846, 190, 148, 146);
      ctx.fillStyle = '#b97e5c';
      ctx.fillRect(1844, 186, 4, 150);
      ctx.fillRect(1992, 186, 4, 150);

      // --- 5) AWAY TEAM CHAMPIONSHIP LOCKER ROOM (2034..2466, y: 36..326 -> 432x290!) ---
      ctx.fillStyle = '#101724';
      ctx.fillRect(2034, 36, 432, 290);
      // Away Horseshoe Dressing Hall (2034..2346)
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(2066, 106, 260, 198);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.strokeRect(2066, 106, 260, 198);
      drawPixelCircleStroke(ctx, 2196, 205, 36, 3, '#cbd5e1');
      // Central Away Tactical Island
      ctx.fillStyle = '#05070c';
      ctx.fillRect(2140, 180, 112, 50);
      ctx.fillStyle = '#166534';
      ctx.fillRect(2146, 186, 100, 38);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1;
      ctx.strokeRect(2150, 190, 92, 30);
      // 7 North Lockers + 4 West Lockers
      for (let i = 0; i < 7; i++) {
        const lx = 2048 + i * 42;
        ctx.fillStyle = '#05070c';
        ctx.fillRect(lx, 38, 40, 56);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(lx + 2, 40, 36, 6);
        ctx.fillStyle = '#475569';
        ctx.fillRect(lx + 3, 94, 34, 10);
      }
      for (let i = 0; i < 4; i++) {
        const ly = 112 + i * 48;
        ctx.fillStyle = '#05070c';
        ctx.fillRect(2038, ly, 42, 44);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(2040, ly + 2, 6, 40);
        ctx.fillStyle = '#475569';
        ctx.fillRect(2081, ly + 4, 9, 36);
      }
      // Away Massage Table & Hydration Fridge
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2276, 236, 62, 32);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(2280, 240, 54, 24);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(2284, 276, 54, 34);
      // Large Interactive Away Kit Display Rack Base (2072..2202, y: 108..172)
      ctx.fillStyle = '#090d16';
      ctx.fillRect(2072, 108, 130, 62);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(2076, 112, 122, 54);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.strokeRect(2072, 108, 130, 62);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(2080, 114, 114, 4);
      // Away Hydrotherapy, Whirlpool, Ice-Bath & Showers Suite (2354..2466)
      ctx.fillStyle = '#152232';
      ctx.fillRect(2354, 36, 112, 290);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(2364, 46, 92, 66);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(2370, 52, 80, 54);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(2364, 120, 92, 54);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(2370, 126, 80, 42);
      for (let i = 0; i < 3; i++) {
        const syS = 184 + i * 32;
        ctx.fillStyle = '#090d16';
        ctx.fillRect(2402, syS, 54, 28);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(2414, syS + 5, 36, 18);
      }
      ctx.fillStyle = '#78350f';
      ctx.fillRect(2364, 282, 92, 36);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(2370, 288, 80, 24);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(2346, 36, 8, 160);

      // --- 6) MEDICAL & EMERGENCY TRAUMA CLINIC (2474..2714, y: 36..326 -> 240x290) ---
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(2474, 36, 240, 290);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(2482, 44, 224, 274);
      // Bold Red Medical Cross Emblem
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(2582, 146, 24, 64);
      ctx.fillRect(2562, 166, 64, 24);
      // 2 Motorized Treatment Stretchers + X-Ray Wall + AED Cart
      for (const bx of [2494, 2618]) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(bx, 54, 78, 36);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx + 4, 58, 70, 28);
      }
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2494, 232, 68, 44);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(2500, 238, 56, 32);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(2660, 242, 34, 34);

      // --- 7) UEFA DOPING CONTROL STATION (2722..2968, y: 36..326 -> 246x290) ---
      ctx.fillStyle = '#1b2434';
      ctx.fillRect(2722, 36, 246, 290);
      // Reception Desk & Sealed Sample Refrigerator
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2738, 54, 128, 54);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(2772, 66, 44, 24);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(2738, 124, 48, 62);
      // Waiting Lounge Sofas + TV
      ctx.fillStyle = '#334155';
      ctx.fillRect(2738, 224, 118, 32);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2744, 230, 106, 20);
      // Private Testing Restroom
      ctx.fillStyle = '#334155';
      ctx.fillRect(2888, 42, 72, 98);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(2908, 62, 32, 40);

      // Draw crisp partition & front room walls matching solidRects
      ctx.fillStyle = '#090d16';
      for (const vx of [1106, 1366, 1806, 2026, 2466, 2714]) {
        ctx.fillRect(vx, 36, 8, 300);
      }
      ctx.fillRect(872, 326, 72, 10);
      ctx.fillRect(1026, 326, 80, 10);
      ctx.fillRect(1114, 326, 80, 10);
      ctx.fillRect(1286, 326, 80, 10);
      ctx.fillRect(1374, 326, 210, 10);
      ctx.fillRect(1694, 326, 112, 10);
      ctx.fillRect(2034, 326, 112, 10);
      ctx.fillRect(2256, 326, 210, 10);
      ctx.fillRect(2474, 326, 74, 10);
      ctx.fillRect(2640, 326, 74, 10);
      ctx.fillRect(2722, 326, 74, 10);
      ctx.fillRect(2888, 326, 80, 10);

      // Architectural Room Signboards above doorways
      ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fcd34d';
      ctx.fillText('REFEREES SUITE', 988, 308);
      ctx.fillStyle = '#86efac';
      ctx.fillText('WARM-UP TURF', 1240, 308);
      ctx.fillStyle = '#4ade80';
      ctx.fillText('HOME LOCKER ROOM', 1644, 308);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('MIXED ZONE', 1920, 57);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('AWAY LOCKER ROOM', 2196, 308);
      ctx.fillStyle = '#b91c1c';
      ctx.fillText('MEDICAL CLINIC', 2594, 308);
      ctx.fillStyle = '#fde047';
      ctx.fillText('DOPING CONTROL', 2845, 308);
    }

    // =========================================================================
    // 8b-tunnel. MONUMENTAL PLAYERS' TUNNEL & PITCH WALK-OUT PORTAL (y: 444..880 — FLESH STONE FLOOR!)
    // =========================================================================
    if (vis(1766, 440, 308, 446)) {
      // Grand Warm Flesh-Toned Terrazzo Tunnel Floor & Recessed Lighting Side Channels (x: 1814..2026)
      ctx.fillStyle = '#090d16';
      ctx.fillRect(1814, 444, 212, 434);
      ctx.fillStyle = '#e6b89c';
      ctx.fillRect(1828, 444, 184, 434);
      // Subtle alternating flesh-sandstone tile bands & mortar seams
      for (let ty = 444; ty < 824; ty += 44) {
        ctx.fillStyle = '#efc7ae';
        ctx.fillRect(1832, ty + 4, 176, 36);
        ctx.fillStyle = '#c89172';
        ctx.fillRect(1828, ty, 184, 4);
        // Warm recessed wall sconce uplights
        ctx.fillStyle = '#eab308';
        ctx.fillRect(1830, ty + 14, 5, 14);
        ctx.fillRect(2005, ty + 14, 5, 14);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
        ctx.fillRect(1835, ty + 10, 14, 22);
        ctx.fillRect(1991, ty + 10, 14, 22);
      }

      // Gold Brass Stanchions & Velvet Center Divider (separating Home/Away line-ups)
      ctx.fillStyle = '#b45309';
      ctx.fillRect(1918, 470, 4, 260);
      for (let syP = 470; syP <= 730; syP += 52) {
        ctx.fillStyle = '#05070c';
        ctx.fillRect(1914, syP - 4, 12, 12);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(1916, syP - 2, 8, 8);
      }

      // Inlaid Circular Club Crest Medallion at the Line-Up Threshold (1920, 742)
      ctx.fillStyle = '#b87f5f';
      ctx.fillRect(1884, 712, 72, 60);
      ctx.fillStyle = '#111827';
      ctx.fillRect(1890, 718, 60, 48);
      drawPixelCircleStroke(ctx, 1920, 742, 26, 3, '#22c55e');
      drawPixelCircleStroke(ctx, 1920, 742, 20, 2, '#eab308');
      ctx.font = '700 13px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('PY', 1920, 743);

      // Solid Tunnel Concrete Retaining Walls matching solidRects (y: 444..824)
      ctx.fillStyle = '#05070c';
      ctx.fillRect(1814, 444, 14, 380);
      ctx.fillRect(2012, 444, 14, 380);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(1826, 444, 2, 380);
      ctx.fillRect(2012, 444, 2, 380);

      // Monumental 2.5D Pitch Walk-Out Portal & Flared Stepped Apron (y: 775..880)
      // Flared architectural side wing balustrades opening onto the pitch
      ctx.fillStyle = '#090d16';
      ctx.fillRect(1796, 818, 36, 58);
      ctx.fillRect(2008, 818, 36, 58);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(1802, 824, 24, 46);
      ctx.fillRect(2014, 824, 24, 46);
      // Grand Walk-Out Warm Flesh-Sandstone & Gold Carpet flowing onto Touchline
      ctx.fillStyle = '#c89172';
      ctx.fillRect(1832, 790, 176, 88);
      ctx.fillStyle = '#efc7ae';
      ctx.fillRect(1842, 796, 156, 82);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(1842, 796, 4, 82);
      ctx.fillRect(1994, 796, 4, 82);
      // Illuminated Steel & Green Cantilevered Portal Arch Header (`POTATOLIGA · PY ARENA`)
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.fillRect(1804, 782, 232, 32);
      ctx.fillStyle = '#05070c';
      ctx.fillRect(1804, 774, 232, 30);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(1810, 778, 220, 22);
      ctx.fillStyle = '#0b111c';
      ctx.fillRect(1816, 782, 208, 14);
      ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.fillStyle = '#86efac';
      ctx.fillText('POTATOLIGA · PY ARENA', 1920, 789);

      // Left & Right Pitchside Media Photographer Pits (`PHOTO`)
      for (const pxBay of [1772, 2028]) {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(pxBay, 834, 40, 38);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(pxBay + 4, 838, 32, 30);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(pxBay + 14, 844, 12, 8);
        ctx.font = '700 7px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText('PHOTO', pxBay + 20, 861);
      }

      // Official Match-Ball Golden Plinth at Pitch Threshold (1920, 846)
      ctx.fillStyle = '#05070c';
      ctx.fillRect(1908, 834, 24, 24);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(1911, 837, 18, 18);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(1915, 841, 10, 10);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(1918, 844, 4, 4);
    }

    // -------------------------------------------------------------------------
    // 8b. MONUMENTAL 2.5D SOUTH ARCHITECTURAL FACADE (EXACT PHOTO 4 MEWA ARENA!)
    // -------------------------------------------------------------------------
    const fyTop = 1886;
    const fyH = 174;
    if (vis(sx, fyTop, sw, fyH)) {
      for (const px of [sx, sx + sw - 240]) {
        ctx.fillStyle = '#090d14';
        ctx.fillRect(px, fyTop, 240, fyH);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(px + 6, fyTop + 6, 228, fyH - 12);
        ctx.fillStyle = '#166534';
        for (let seam = px + 18; seam < px + 226; seam += 18) {
          ctx.fillRect(seam, fyTop + 10, 4, fyH - 22);
        }
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(px + 6, fyTop + 6, 228, 8);
        ctx.fillStyle = '#0c273d';
        ctx.fillRect(px + 42, fyTop + 26, 28, fyH - 42);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(px + 46, fyTop + 30, 12, fyH - 50);
      }

      const atrX = sx + 240;
      const atrW = sw - 480;
      ctx.fillStyle = '#15803d';
      ctx.fillRect(atrX, fyTop, atrW, 56);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(atrX, fyTop + 4, atrW, 6);
      ctx.fillStyle = '#0d4a26';
      ctx.fillRect(atrX, fyTop + 50, atrW, 6);

      ctx.fillStyle = '#0b1d2e';
      ctx.fillRect(atrX, fyTop + 56, atrW, fyH - 56);
      for (let gx = atrX; gx < atrX + atrW; gx += 32) {
        const isWarmBay = (Math.floor(gx / 32) % 3) === 0;
        ctx.fillStyle = isWarmBay ? '#163b56' : '#102b40';
        ctx.fillRect(gx + 3, fyTop + 62, 26, fyH - 68);
        ctx.fillStyle = 'rgba(147, 197, 253, 0.28)';
        ctx.fillRect(gx + 3, fyTop + 64, 26, 28);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(gx, fyTop + 56, 3, fyH - 56);
      }
      ctx.fillStyle = '#64748b';
      ctx.fillRect(atrX, fyTop + 98, atrW, 4);
      ctx.fillRect(atrX, fyTop + 134, atrW, 4);

      ctx.fillStyle = '#f8fafc';
      drawPixelCircleStroke(ctx, atrX + 184, fyTop + 28, 16, 3, '#ffffff');
      ctx.font = '700 13px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PY', atrX + 184, fyTop + 29);

      ctx.font = '700 32px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillText('PY ARENA', atrX + 216, fyTop + 31);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('PY ARENA', atrX + 214, fyTop + 29);

      const rightPylonCx = sx + sw - 120;
      ctx.fillStyle = '#090d16';
      ctx.fillRect(rightPylonCx - 30, fyTop + 40, 60, 60);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(rightPylonCx - 26, fyTop + 44, 52, 52);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(rightPylonCx - 22, fyTop + 48, 44, 44);
      ctx.font = '700 18px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('PY', rightPylonCx, fyTop + 71);

      ctx.fillStyle = '#060a10';
      ctx.fillRect(1766, fyTop + 56, 308, fyH - 56);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(1774, fyTop + 62, 292, fyH - 62);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(1782, fyTop + 76, 276, fyH - 76);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(1754, fyTop + 54, 332, 34);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(1760, fyTop + 58, 320, 26);
      ctx.fillStyle = '#0b111c';
      ctx.fillRect(1768, fyTop + 62, 304, 18);
      ctx.font = '700 12px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.fillStyle = '#86efac';
      ctx.fillText('POTATOLIGA · MAIN ENTRANCE', 1920, fyTop + 71);
      for (const tx of [1792, 1852, 1988, 2048]) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(tx - 4, fyTop + 150, 8, 18);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(tx - 3, fyTop + 148, 6, 4);
      }

      // SW (1100..1240) & SE (2600..2740) Dedicated Fan Entrance Portals on South Facade
      for (const fgX of [1100, 2600]) {
        ctx.fillStyle = '#060a10';
        ctx.fillRect(fgX - 4, fyTop + 56, 148, fyH - 56);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(fgX, fyTop + 62, 140, fyH - 62);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(fgX + 6, fyTop + 78, 128, fyH - 78);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(fgX - 8, fyTop + 54, 156, 28);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(fgX - 4, fyTop + 57, 148, 22);
        ctx.fillStyle = '#0b111c';
        ctx.fillRect(fgX, fyTop + 60, 140, 16);
        ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#86efac';
        ctx.fillText('FAN ENTRANCE', fgX + 70, fyTop + 68);
        for (const postX of [fgX + 22, fgX + 70, fgX + 118]) {
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(postX - 3, fyTop + 150, 6, 18);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(postX - 2, fyTop + 148, 4, 4);
        }
      }
    }

    // -------------------------------------------------------------------------
    // 9. HELPER: CONCRETE VOMITORY TUNNEL & UNIFIED BOWL PLINTH
    // -------------------------------------------------------------------------
    const drawVomitory = (vx: number, vy: number, vw: number, vh: number, headerTop: boolean) => {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(vx - 3, vy - 3, vw + 6, vh + 6);
      ctx.fillStyle = '#05070c';
      ctx.fillRect(vx, vy, vw, vh);
      ctx.fillStyle = '#16a34a';
      if (headerTop) ctx.fillRect(vx, vy, vw, 7);
      else ctx.fillRect(vx, vy + vh - 7, vw, 7);
    };

    if (vis(900, 500, 2040, 1380)) {
      ctx.fillStyle = '#090c12';
      ctx.fillRect(900, 500, 2040, 1380);
      ctx.fillStyle = '#1e2634';
      ctx.fillRect(1220, 792, 1400, 932);
    }

    // -------------------------------------------------------------------------
    // 10. FOUR ICONIC OPEN GLASS & STEEL-TRUSS CORNERS + SMALL DEDICATED NW TV BROADCAST BOOTH
    // -------------------------------------------------------------------------
    const cornerBoxes: [number, number, number, number][] = [
      [900, 500, 326, 330],
      [2614, 500, 326, 330],
      [900, 1690, 326, 190],
      [2614, 1690, 326, 190],
    ];
    for (const [cx, cy, cw, ch] of cornerBoxes) {
      if (!vis(cx, cy, cw, ch)) continue;
      ctx.fillStyle = '#0d2233';
      ctx.fillRect(cx, cy, cw, ch);
      for (let gx = cx + 12; gx < cx + cw - 16; gx += 26) {
        ctx.fillStyle = '#1b445e';
        ctx.fillRect(gx, cy + 12, 22, ch - 24);
        ctx.fillStyle = '#60a5fa';
        ctx.fillRect(gx + 2, cy + 14, 18, 10);
        for (let gy = cy + 36; gy < cy + ch - 18; gy += 30) {
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(gx - 2, gy, 26, 3);
        }
      }
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx, cy, cw, 8);
      ctx.fillRect(cx, cy + ch - 8, cw, 8);
      ctx.fillRect(cx, cy, 8, ch);
      ctx.fillRect(cx + cw - 8, cy, 8, ch);
    }

    // In-Stadium NE Corner Jumbotron Frame & Truss Brackets (x: 2624..2924, y: 634..820)
    if (vis(2616, 620, 316, 210)) {
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.fillRect(2630, 640, 300, 186);
      // Steel truss mounting arms
      ctx.fillStyle = '#334155';
      ctx.fillRect(2654, 624, 18, 12);
      ctx.fillRect(2876, 624, 18, 12);
      ctx.fillStyle = '#05070c';
      ctx.fillRect(2624, 634, 300, 186);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(2628, 638, 292, 178);
      // Top emerald LED header bar + bottom soundbar bezel (16:9 inner screen 288x162)
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(2624, 632, 300, 4);
      ctx.fillStyle = '#0b111c';
      ctx.fillRect(2630, 804, 288, 12);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(2638, 806, 26, 8);
      ctx.fillRect(2884, 806, 26, 8);
      ctx.font = '700 7px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#86efac';
      ctx.fillText('PYARENA · CORNER LED', 2774, 810);
    }

    // REAL WALKABLE COMMENTARY BOOTH ROOM (NW Broadcast Suite x: 912..1216, y: 506..746)
    if (vis(904, 498, 322, 258)) {
      const bx = 912;
      const by = 506;
      const bw = 304;
      const bh = 240;

      // Studio acoustic tiled floor
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(bx, by, bw, bh);
      for (let ty = by + 12; ty < by + bh - 12; ty += 16) {
        for (let tx = bx + 12; tx < bx + bw - 12; tx += 16) {
          ctx.fillStyle = ((tx + ty) >> 4) % 2 === 0 ? '#111b2e' : '#16233b';
          ctx.fillRect(tx, ty, 15, 15);
        }
      }

      // Acoustic foam panels on North wall + studio shelf
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx, by, bw, 12);
      ctx.fillStyle = '#1e293b';
      for (let fx = bx + 20; fx < bx + bw - 24; fx += 18) {
        ctx.fillRect(fx, by + 12, 12, 6);
      }
      // West acoustic wall
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx, by, 12, bh);
      ctx.fillStyle = '#334155';
      ctx.fillRect(bx + 2, by + 2, 8, bh - 4);

      // East wall with wide walk-in doorway (y: 540..636)
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(1204, by, 12, 34);
      ctx.fillRect(1204, 636, 12, 110);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(1202, 536, 16, 4);
      ctx.fillRect(1202, 636, 16, 4);
      // Entrance doormat
      ctx.fillStyle = '#14532d';
      ctx.fillRect(1192, 548, 28, 80);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(1195, 552, 22, 72);

      // South Glass Observation Window overlooking the PyArena pitch (y: 734..746)
      ctx.fillStyle = '#090d16';
      ctx.fillRect(bx, 734, bw, 12);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx + 12, 736, bw - 24, 8);
      ctx.fillStyle = '#bae6fd';
      for (let gx = bx + 24; gx < bx + bw - 28; gx += 44) {
        ctx.fillRect(gx, 737, 18, 2);
      }

      // Studio swivel chair behind desk
      ctx.fillStyle = '#05070c';
      ctx.fillRect(1042, 610, 36, 30);
      ctx.fillStyle = '#334155';
      ctx.fillRect(1045, 613, 30, 22);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(1048, 616, 24, 16);

      // Wooden Broadcast Desk (x: 960..1156, y: 656..690)
      ctx.fillStyle = '#05070c';
      ctx.fillRect(956, 652, 204, 42);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(960, 656, 196, 34);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(962, 658, 192, 26);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(964, 658, 188, 6);

      // 1) Broadcast Studio Microphone + Boom Stand & Pop Filter (left desk x: 996, y: 672)
      ctx.fillStyle = '#090b10';
      ctx.fillRect(988, 676, 16, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(994, 662, 4, 18);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(990, 650, 14, 14);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(992, 652, 10, 10);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(1002, 654, 4, 8);

      // 2) Live Pitch Monitor TV Housing (center desk x: 1060, y: 664)
      ctx.fillStyle = '#05070c';
      ctx.fillRect(1028, 643, 64, 42);
      ctx.fillStyle = '#334155';
      ctx.fillRect(1030, 645, 60, 38);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(1053, 683, 14, 5);

      // 3) Open Commentator Spiral Notebook + Pen (right desk x: 1126, y: 672)
      ctx.fillStyle = '#090b10';
      ctx.fillRect(1107, 658, 38, 28);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(1109, 660, 34, 24);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(1111, 662, 14, 20);
      ctx.fillRect(1127, 662, 14, 20);
      // Ruled lines & pen
      ctx.fillStyle = '#93c5fd';
      for (let ly = 665; ly <= 678; ly += 4) {
        ctx.fillRect(1113, ly, 10, 1);
        ctx.fillRect(1129, ly, 10, 1);
      }
      ctx.fillStyle = '#64748b';
      ctx.fillRect(1125, 662, 2, 20);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(1147, 662, 3, 18);

      // Booth header sign
      ctx.fillStyle = '#090b10';
      ctx.fillRect(bx + 22, by + 20, 152, 16);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('COMMENTARY BOOTH', bx + 98, by + 28);
    }

    // -------------------------------------------------------------------------
    // 11. WEST STAND — ULTRAS STEHPLATZ CURVA WITH PROMINENT STEEL CRUSH BARRIERS (الحدائد)
    // -------------------------------------------------------------------------
    if (vis(ultras.x, ultras.y, ultras.w, ultras.h)) {
      ctx.fillStyle = '#090c12';
      ctx.fillRect(ultras.x, ultras.y, ultras.w, ultras.h);

      const uCols = 20;
      const uColW = Math.floor((ultras.w - 36) / uCols);
      const uStairY1 = ultras.y + 190;
      const uStairY2 = ultras.y + ultras.h - 210;

      for (let c = 0; c < uCols; c++) {
        const tx = ultras.x + 8 + c * uColW;
        ctx.fillStyle = c % 2 === 0 ? '#232c3b' : '#1b2230';
        ctx.fillRect(tx, ultras.y + 8, uColW - 1, ultras.h - 16);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(tx + uColW - 2, ultras.y + 8, 2, ultras.h - 16);
      }

      const drawCrushBarrierRail = (rx: number, ryStart: number, ryEnd: number) => {
        if (ryEnd - ryStart < 18) return;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
        ctx.fillRect(rx + 2, ryStart, 4, ryEnd - ryStart);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(rx - 1, ryStart, 5, ryEnd - ryStart);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(rx, ryStart, 3, ryEnd - ryStart);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(rx, ryStart, 1, ryEnd - ryStart);
        for (let py = ryStart + 10; py < ryEnd - 6; py += 26) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(rx - 3, py - 2, 9, 6);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(rx - 2, py - 1, 7, 4);
        }
      };

      for (let c = 1; c < uCols; c += 2) {
        const railX = ultras.x + 8 + c * uColW + Math.floor(uColW * 0.45);
        drawCrushBarrierRail(railX, ultras.y + 18, uStairY1 - 12);
        drawCrushBarrierRail(railX, uStairY1 + 26, uStairY2 - 12);
        drawCrushBarrierRail(railX, uStairY2 + 26, ultras.y + ultras.h - 18);
      }

      for (const vy of [uStairY1, uStairY2]) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(ultras.x + 10, vy, ultras.w - 42, 16);
        for (let st = ultras.x + 14; st < ultras.x + ultras.w - 36; st += 12) {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(st, vy, 3, 16);
        }
        drawVomitory(ultras.x + 92, vy - 10, 44, 38, true);
      }

      ctx.fillStyle = '#05070c';
      ctx.fillRect(ultras.x + ultras.w - 28, ultras.y + 8, 26, ultras.h - 16);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(ultras.x + ultras.w - 24, ultras.y + 16, 18, ultras.h - 32);
      ctx.save();
      ctx.translate(ultras.x + ultras.w - 15, ultras.y + ultras.h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.font = '700 15px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('ULTRAS  PYARENA  STEHPLATZ  1905', 0, 0);
      ctx.restore();

      // Solid Pitchside Steel Fan Containment Guardrails (matching solidRects at x: 1214)
      drawCrushBarrierRail(1217, 786, 1180);
      drawCrushBarrierRail(1217, 1340, 1692);
    }

    // -------------------------------------------------------------------------
    // 12. EAST STAND — REALISTIC LARGE MOLDED BUCKET SEATS & WHITE "PY" CREST
    // -------------------------------------------------------------------------
    const eastX = p.x + p.w + 60;
    const eastW = 300;
    const eastY = ultras.y;
    const eastH = ultras.h;
    const eCols = 14;
    const eRows = 44;
    const eStepX = 19;
    const eStepY = 18;
    const stairY1 = eastY + Math.floor(eastH * 0.28);
    const stairY2 = eastY + Math.floor(eastH * 0.72);
    if (vis(eastX, eastY, eastW, eastH)) {
      ctx.fillStyle = '#090c12';
      ctx.fillRect(eastX, eastY, eastW, eastH);

      for (let c = 0; c < eCols; c++) {
        const tx = eastX + 20 + c * eStepX;
        ctx.fillStyle = c % 2 === 0 ? '#1e293b' : '#16202e';
        ctx.fillRect(tx, eastY + 12, eStepX, eastH - 24);
        ctx.fillStyle = '#334155';
        ctx.fillRect(tx, eastY + 12, 2, eastH - 24);
      }

      const mCxCol = 7;
      const mCyRow = Math.floor(eRows / 2);
      const eastCrestBmp = [
        '000111000111000',
        '001100000001100',
        '011000000000110',
        '110001110101011',
        '100001010101001',
        '100001110111001',
        '100001000010001',
        '100001000010001',
        '110000000000011',
        '011000000000110',
        '001110000011100',
        '000011111110000',
      ];
      const eastGreen = this.getPySeatSprite('east_green');
      const eastDark = this.getPySeatSprite('east_dark');
      const eastWhite = this.getPySeatSprite('east_white');

      for (let c = 0; c < eCols; c++) {
        const sxSeat = eastX + 22 + c * eStepX;
        if (sxSeat + 18 < chunkX - 8 || sxSeat > chunkX + chunkW + 8) continue;
        const bCol = c - mCxCol + 7;
        for (let r = 0; r < eRows; r++) {
          const sySeat = eastY + 22 + r * eStepY;
          if (sySeat + 18 < chunkY - 8 || sySeat > chunkY + chunkH + 8) continue;
          if (Math.abs(sySeat - stairY1) < 14 || Math.abs(sySeat - stairY2) < 14) continue;
          const bRow = Math.round((r - mCyRow) * 0.42) + 6;
          const isCrest =
            bRow >= 0 &&
            bRow < eastCrestBmp.length &&
            bCol >= 0 &&
            bCol < eastCrestBmp[bRow].length &&
            eastCrestBmp[bRow][bCol] === '1';
          const spr = isCrest ? eastWhite : c > 10 ? eastDark : eastGreen;
          ctx.drawImage(spr, sxSeat, sySeat);
        }
      }

      for (const vy of [stairY1 - 8, stairY2 - 8]) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(eastX + 18, vy, eastW - 28, 18);
        for (let st = eastX + 22; st < eastX + eastW - 14; st += 12) {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(st, vy, 2, 18);
        }
        drawVomitory(eastX + 86, vy - 12, 46, 42, true);
      }
      ctx.fillStyle = '#15803d';
      ctx.fillRect(eastX + 4, eastY + 8, 12, eastH - 16);
      // East Stand Pitchside Fan Containment Guardrails (matching solidRects at x: 2616)
      for (const [ryStart, ryEnd] of [
        [786, 1180],
        [1340, 1692],
      ]) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(2614, ryStart, 12, ryEnd - ryStart);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(2617, ryStart, 6, ryEnd - ryStart);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(2619, ryStart, 2, ryEnd - ryStart);
      }
    }

    // -------------------------------------------------------------------------
    // 13. SOUTH STAND — REALISTIC LARGE BUCKET SEATS & WHITE "P Y" MOSAIC
    // -------------------------------------------------------------------------
    const southY = p.y + p.h + 56;
    const southH = 188;
    const sRows = 9;
    const sCols = 64;
    const sStepY = 18;
    const sStepX = 19;
    const stairXs = [p.x + 176, p.x + 410, p.x + p.w - 422, p.x + p.w - 188];
    const pMask = ['11110', '10001', '10001', '11110', '10000', '10000', '10000'];
    const yMask = ['10001', '10001', '01010', '00100', '00100', '00100', '00100'];

    if (vis(p.x, southY, p.w, southH)) {
      ctx.fillStyle = '#090c12';
      ctx.fillRect(p.x, southY, p.w, southH);

      const sTotalW = p.w - 24;
      for (let r = 0; r < sRows; r++) {
        const ry = southY + 14 + r * sStepY;
        ctx.fillStyle = r % 2 === 0 ? '#1e293b' : '#16202e';
        ctx.fillRect(p.x + 12, ry, sTotalW, sStepY);
        ctx.fillStyle = '#334155';
        ctx.fillRect(p.x + 12, ry, sTotalW, 2);
      }

      const southGreen = this.getPySeatSprite('south_green');
      const southDark = this.getPySeatSprite('south_dark');
      const southWhite = this.getPySeatSprite('south_white');

      for (let r = 0; r < sRows; r++) {
        const ry = southY + 15 + r * sStepY;
        if (ry + 18 < chunkY - 8 || ry > chunkY + chunkH + 8) continue;
        const pr = r - 1;
        for (let c = 0; c < sCols; c++) {
          const cxSeat = p.x + 32 + c * sStepX;
          if (cxSeat + 20 < chunkX - 8 || cxSeat > chunkX + chunkW + 8) continue;
          if (cxSeat > 1824 && cxSeat < 2002) continue;
          if (stairXs.some((stx) => Math.abs(cxSeat + 9 - stx) < 12)) continue;
          const pc = Math.floor((c - 10) / 2);
          const yc = Math.floor((c - 44) / 2);
          const isP = pr >= 0 && pr < 7 && pc >= 0 && pc < 5 && pMask[pr][pc] === '1';
          const isY = pr >= 0 && pr < 7 && yc >= 0 && yc < 5 && yMask[pr][yc] === '1';
          const spr = isP || isY ? southWhite : r < 2 ? southDark : southGreen;
          ctx.drawImage(spr, cxSeat, ry);
        }
      }

      for (const stx of stairXs) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(stx - 8, southY + 10, 16, southH - 18);
        for (let sySt = southY + 12; sySt < southY + southH - 10; sySt += 10) {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(stx - 8, sySt, 16, 2);
        }
        drawVomitory(stx - 20, southY + 54, 40, 34, true);
      }
      ctx.fillStyle = '#334155';
      ctx.fillRect(1835, southY, 170, southH + 4);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(1852, southY, 136, southH + 4);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(1852, southY, 6, southH + 4);
      ctx.fillRect(1982, southY, 6, southH + 4);
    }

    // South Front Stand Pitchside Steel Containment Guardrails (matching solidRects at y: 1682)
    if (vis(1214, 1676, 1412, 22)) {
      for (const [rxStart, rxLen] of [
        [1214, 626],
        [2000, 626],
      ]) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(rxStart, 1681, rxLen, 12);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(rxStart, 1684, rxLen, 6);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(rxStart, 1686, rxLen, 2);
        for (let pxRail = rxStart + 18; pxRail < rxStart + rxLen - 12; pxRail += 36) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(pxRail - 2, 1680, 6, 14);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(pxRail - 1, 1682, 4, 10);
        }
      }
    }

    // -------------------------------------------------------------------------
    // 14. NORTH MAIN STAND — GOLD & BLACK VIP LOUNGES + CONTROL ROOM + LOWER BOWL
    // -------------------------------------------------------------------------
    if (vis(vip.x - 10, vip.y - 10, vip.w + 20, vip.h + 130)) {
      // Left VIP Lounge (x: 1240..1652) & Right VIP Lounge (x: 2028..2600) — flanking Central Tunnel
      for (const [wx, ww] of [
        [vip.x, 412],
        [2028, 572],
      ] as [number, number][]) {
        ctx.fillStyle = '#07090e';
        ctx.fillRect(wx, vip.y, ww, vip.h);
        ctx.fillStyle = '#0d111a';
        ctx.fillRect(wx + 6, vip.y + 6, ww - 12, vip.h - 12);
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 2;
        ctx.strokeRect(wx + 8, vip.y + 8, ww - 16, vip.h - 16);
      }

      // Director Control Room Skybox overlooking pitch (x: 1656..1810, y: 500..684)
      ctx.fillStyle = '#07090e';
      ctx.fillRect(1656, vip.y, 154, vip.h);
      ctx.fillStyle = '#0f1723';
      ctx.fillRect(1662, vip.y + 6, 142, vip.h - 12);

      const aisleY = vip.y + 92;
      for (const [ax, aw] of [
        [vip.x + 14, 386],
        [2038, 548],
      ] as [number, number][]) {
        ctx.fillStyle = '#161b26';
        ctx.fillRect(ax, aisleY, aw, 18);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(ax, aisleY, aw, 2);
        ctx.fillRect(ax, aisleY + 16, aw, 2);
      }

      const drawVipLoungeWing = (wingX: number, wingW: number, podCount: number) => {
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 2;
        ctx.strokeRect(wingX, vip.y + 14, wingW, 74);
        ctx.strokeRect(wingX, vip.y + 114, wingW, 56);

        const podW = Math.floor((wingW - (podCount + 1) * 8) / podCount);
        for (let i = 0; i < podCount; i++) {
          const px = wingX + 8 + i * (podW + 8);
          const py = vip.y + 18;
          ctx.strokeStyle = 'rgba(234, 179, 8, 0.55)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, podW, 66);

          ctx.fillStyle = '#eab308';
          ctx.fillRect(px + 8, py + 8, podW - 16, 16);
          ctx.fillStyle = '#111827';
          ctx.fillRect(px + 10, py + 11, podW - 20, 11);
          ctx.fillStyle = '#eab308';
          ctx.fillRect(px + 8, py + 28, 18, 22);
          ctx.fillRect(px + podW - 26, py + 28, 18, 22);
          ctx.fillStyle = '#111827';
          ctx.fillRect(px + 10, py + 31, 14, 16);
          ctx.fillRect(px + podW - 24, py + 31, 14, 16);
          const tblX = px + Math.floor(podW / 2) - 22;
          ctx.fillStyle = '#ca8a04';
          ctx.fillRect(tblX, py + 32, 44, 24);
          ctx.fillStyle = '#05070c';
          ctx.fillRect(tblX + 2, py + 34, 40, 20);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(tblX + 19, py + 41, 6, 6);
        }

        const vipSeat = this.getPySeatSprite('vip_gold');
        for (let row = 0; row < 2; row++) {
          const sySeat = vip.y + 118 + row * 24;
          for (let sxSeat = wingX + 12; sxSeat <= wingX + wingW - 30; sxSeat += 28) {
            ctx.drawImage(vipSeat, sxSeat, sySeat);
          }
        }
      };

      drawVipLoungeWing(vip.x + 14, 386, 2);
      drawVipLoungeWing(2038, 548, 3);

      ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#facc15';
      ctx.fillText('VIP LOUNGE', vip.x + 207, aisleY + 9);
      ctx.fillText('VIP LOUNGE', 2312, aisleY + 9);

      for (const sxW of [1254, 2478]) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(sxW, vip.y + vip.h - 10, 112, 20);
        for (let stY = vip.y + vip.h - 8; stY < vip.y + vip.h + 8; stY += 5) {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(sxW, stY, 112, 2);
        }
      }
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(1380, vip.y + vip.h - 6, 434, 12);
      ctx.fillRect(2026, vip.y + vip.h - 6, 434, 12);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(1380, vip.y + vip.h - 8, 434, 3);
      ctx.fillRect(2026, vip.y + vip.h - 8, 434, 3);

      // Director Control Room Desk (centered at cb = 1742, 554)
      const cbx = cb.x - 74;
      const cby = cb.y - 46;
      ctx.fillStyle = '#05070c';
      ctx.fillRect(cbx - 4, cby - 4, 148, 96);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(cbx, cby, 140, 88);
      ctx.fillStyle = '#0b111c';
      ctx.fillRect(cbx + 5, cby + 5, 130, 78);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cbx + 12, cby + 32, 116, 28);
      for (let kx = 0; kx < 5; kx++) {
        ctx.fillStyle = kx % 3 === 0 ? '#22c55e' : kx % 3 === 1 ? '#facc15' : '#38bdf8';
        ctx.fillRect(cbx + 18 + kx * 21, cby + 37, 14, 18);
      }
      ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.fillStyle = '#4ade80';
      ctx.fillText('CONTROL ROOM', cb.x - 4, cby + 17);

      // Lower North Seating Bowl — Large Realistic Bucket Seats split around Central Players' Tunnel
      const nRows = 5;
      const nStepY = 18;
      const nTotalW = p.w - 24;
      for (let r = 0; r < nRows; r++) {
        const ry = 694 + r * nStepY;
        ctx.fillStyle = r % 2 === 0 ? '#1e293b' : '#16202e';
        ctx.fillRect(p.x + 12, ry, nTotalW, nStepY);
        ctx.fillStyle = '#334155';
        ctx.fillRect(p.x + 12, ry, nTotalW, 2);
      }
      const northGreen = this.getPySeatSprite('south_green');
      const northDark = this.getPySeatSprite('south_dark');
      for (let r = 0; r < nRows; r++) {
        const ry = 695 + r * nStepY;
        if (ry + 18 < chunkY - 8 || ry > chunkY + chunkH + 8) continue;
        for (let c = 0; c < sCols; c++) {
          const cxSeat = p.x + 32 + c * sStepX;
          if (cxSeat + 20 < chunkX - 8 || cxSeat > chunkX + chunkW + 8) continue;
          if (cxSeat > 1806 && cxSeat < 2020) continue; // Skip Grand Central Players' Tunnel
          if (stairXs.some((stx) => Math.abs(cxSeat + 9 - stx) < 12)) continue;
          ctx.drawImage(r > 3 ? northDark : northGreen, cxSeat, ry);
        }
      }
      for (const stx of stairXs) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(stx - 8, 694, 16, 94);
        drawVomitory(stx - 18, 724, 36, 30, false);
      }
    }

    // North Front Stand Pitchside Containment Guardrails (matching solidRects at y: 786)
    if (vis(1214, 780, 1412, 22)) {
      for (const [rxStart, rxLen] of [
        [1214, 40],
        [1370, 444],
        [2026, 448],
        [2590, 36],
      ]) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(rxStart, 785, rxLen, 12);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(rxStart, 788, rxLen, 6);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(rxStart, 790, rxLen, 2);
        for (let pxRail = rxStart + 12; pxRail < rxStart + rxLen - 8; pxRail += 36) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(pxRail - 2, 784, 6, 14);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(pxRail - 1, 786, 4, 10);
        }
      }
    }

    if (!vis(p.x - 65, p.y - 95, p.w + 130, p.h + 160)) {
      return;
    }

    // -------------------------------------------------------------------------
    // 15. TECHNICAL PAVING, SUNKEN RACING-SEAT DUGOUTS & FIFA TURF
    // -------------------------------------------------------------------------
    ctx.fillStyle = '#475569';
    ctx.fillRect(p.x - 58, p.y - 62, p.w + 116, p.h + 118);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(p.x - 42, p.y - 44, p.w + 84, p.h + 84);
    for (let px = p.x - 42; px < p.x + p.w + 42; px += 16) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(px, p.y - 44, 1, 20);
      ctx.fillRect(px, p.y + p.h + 24, 1, 20);
    }

    // Emerald Sponsor Fascia Wall above Dugouts (split cleanly around Players' Tunnel!)
    ctx.fillStyle = '#15803d';
    ctx.fillRect(p.x, p.y - 90, 526, 16);
    ctx.fillRect(2034, p.y - 90, 526, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lx of [p.x + 135, p.x + 370, p.x + p.w - 370, p.x + p.w - 135]) {
      ctx.fillText('PY ARENA', lx, p.y - 82);
    }

    // Recessed Team Dugouts with 8 Detailed Recaro-Style Racing Bucket Seats
    const drawRacingDugout = (dx: number, dy: number, home: boolean) => {
      ctx.fillStyle = '#090d14';
      ctx.fillRect(dx - 4, dy - 4, 240, 32);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(dx, dy, 232, 24);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(dx, dy, 4, 24);
      ctx.fillRect(dx + 228, dy, 4, 24);
      for (let s = 0; s < 8; s++) {
        const sxSeat = dx + 8 + s * 27;
        ctx.fillStyle = '#05070c';
        ctx.fillRect(sxSeat, dy + 2, 22, 20);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sxSeat + 1, dy + 3, 4, 17);
        ctx.fillRect(sxSeat + 17, dy + 3, 4, 17);
        ctx.fillStyle = home ? '#16a34a' : '#334155';
        ctx.fillRect(sxSeat + 4, dy + 3, 14, 16);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(sxSeat + 6, dy + 4, 10, 4);
        ctx.fillStyle = home ? '#4ade80' : '#e2e8f0';
        ctx.fillRect(sxSeat + 9, dy + 10, 4, 7);
      }
    };
    drawRacingDugout(p.x + p.w / 2 - 365, p.y - 72, true);
    drawRacingDugout(p.x + p.w / 2 + 133, p.y - 72, false);

    // Realistic FIFA Mowed Turf (40px bands + subtle penalty box cross-cut sheen!)
    const bandW = 40;
    for (let bx = 0; bx < p.w; bx += bandW) {
      const idx = Math.floor(bx / bandW);
      ctx.fillStyle = idx % 2 === 0 ? '#2e7d32' : '#388e3c';
      ctx.fillRect(p.x + bx, p.y, Math.min(bandW, p.w - bx), p.h);
    }
    // Cross-mow highlight in penalty boxes & center band
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fillRect(p.x, p.y + p.h / 2 - 140, Math.round(p.w * 0.14), 280);
    ctx.fillRect(p.x + p.w - Math.round(p.w * 0.14), p.y + p.h / 2 - 140, Math.round(p.w * 0.14), 280);
    ctx.fillRect(p.x + p.w / 2 - 80, p.y, 160, p.h);

    // Crisp White FIFA Pitch Markings
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.94)';
    ctx.lineWidth = 3;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
    ctx.fillRect(Math.round(p.x + p.w / 2 - 1.5), p.y, 3, p.h);
    drawPixelCircleStroke(ctx, p.x + p.w / 2, p.y + p.h / 2, Math.round(p.h * 0.14), 2, '#f8fafc');
    ctx.fillRect(Math.round(p.x + p.w / 2 - 3), Math.round(p.y + p.h / 2 - 3), 6, 6);

    const boxW = Math.round(p.w * 0.14);
    const boxH = p.goalH + 92;
    const sixW = Math.round(p.w * 0.055);
    const sixH = p.goalH + 28;
    ctx.strokeRect(p.x, Math.round(p.y + p.h / 2 - boxH / 2), boxW, boxH);
    ctx.strokeRect(p.x + p.w - boxW, Math.round(p.y + p.h / 2 - boxH / 2), boxW, boxH);
    ctx.strokeRect(p.x, Math.round(p.y + p.h / 2 - sixH / 2), sixW, sixH);
    ctx.strokeRect(p.x + p.w - sixW, Math.round(p.y + p.h / 2 - sixH / 2), sixW, sixH);
    // Penalty spots
    ctx.fillRect(p.x + Math.round(boxW * 0.68), Math.round(p.y + p.h / 2 - 2), 4, 4);
    ctx.fillRect(p.x + p.w - Math.round(boxW * 0.68), Math.round(p.y + p.h / 2 - 2), 4, 4);

    // Corner Flags with cast shadows
    for (const [fx, fy] of [
      [p.x, p.y],
      [p.x, p.y + p.h],
      [p.x + p.w, p.y],
      [p.x + p.w, p.y + p.h],
    ]) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(fx, fy - 2, 12, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(fx - 1, fy - 14, 3, 15);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(fx + 2, fy - 14, 9, 6);
    }

    // 3D-Depth Box Goals with White Posts & Fine Mesh
    const gy = Math.round(p.y + p.h / 2 - p.goalH / 2);
    const drawGoal3D = (gx: number, isLeft: boolean) => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.fillRect(gx + 3, gy + 4, 40, p.goalH);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(gx, gy, 40, p.goalH);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      for (let nx = gx + 4; nx < gx + 38; nx += 5) ctx.fillRect(nx, gy + 2, 1, p.goalH - 4);
      for (let ny = gy + 4; ny < gy + p.goalH - 2; ny += 5) ctx.fillRect(gx + 2, ny, 36, 1);
      // White frame & back stanchions
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeRect(gx, gy, 40, p.goalH);
      ctx.fillStyle = isLeft ? '#22c55e' : '#f8fafc';
      ctx.fillRect(isLeft ? gx + 38 : gx - 2, gy - 2, 5, 5);
      ctx.fillRect(isLeft ? gx + 38 : gx - 2, gy + p.goalH - 3, 5, 5);
    };
    drawGoal3D(p.x - 40, true);
    drawGoal3D(p.x + p.w, false);
  }

  private drawPyArenaDynamic(
    ctx: CanvasRenderingContext2D,
    sim: GameSimulation,
    viewW: number,
    viewH: number
  ): void {
    const p = sim.world.pitchBounds;
    const pa = sim.pyArena;
    const cb = sim.world.controlBoothPos;
    const ultras = sim.world.ultrasBounds;
    if (!p || !pa) return;

    const nowMs = Date.now();
    const tSec = nowMs * 0.004;
    const blinkPhase = Math.floor(tSec) & 1;
    const camMinX = this.camera.x - 60;
    const camMaxX = this.camera.x + viewW + 60;
    const camMinY = this.camera.y - 60;
    const camMaxY = this.camera.y + viewH + 60;
    const inView = (rx: number, ry: number, rw: number, rh: number) =>
      !(rx + rw < camMinX || rx > camMaxX || ry + rh < camMinY || ry > camMaxY);

    // 1. Cached Animated Multi-Color Stadium LED Advertising Boards around Pitch (no per-frame fillText!)
    const secCycle = Math.floor(nowMs / 1000) % 3;
    const countryBannerText =
      secCycle === 0 ? 'Free Palestine' : secCycle === 1 ? 'Free Yamen' : 'Free suden';

    const getThemedLedSprite = (
      kind: 'join' | 'solidarity' | 'league',
      bw: number,
      bh: number
    ): HTMLCanvasElement => {
      const subState = kind === 'solidarity' ? secCycle : blinkPhase;
      const key = `${kind}|${bw}x${bh}|${subState}`;
      let sprite = this.pyLedCache.get(key);
      if (!sprite) {
        sprite = document.createElement('canvas');
        sprite.width = bw;
        sprite.height = bh;
        const octx = sprite.getContext('2d');
        if (octx) {
          octx.imageSmoothingEnabled = false;
          // Outer dark housing
          octx.fillStyle = '#05070c';
          octx.fillRect(0, 0, bw, bh);

          const isWide = bw >= 320;
          const endW = isWide ? 18 : 8;
          const trimW = isWide ? 4 : 2;
          const safeTextW = bw - (endW + trimW + 14) * 2;

          if (kind === 'join') {
            // Board 1: Green, Black & Gold — "JOINS US!! Pypixelsa.ai.studio"
            octx.fillStyle = '#15803d';
            octx.fillRect(1, 1, bw - 2, bh - 2);
            octx.fillStyle = '#090d16';
            octx.fillRect(3, 3, bw - 6, bh - 6);
            // Gold top/bottom LED strips + Green side accent bars
            octx.fillStyle = '#eab308';
            octx.fillRect(3, 2, bw - 6, 2);
            octx.fillRect(3, bh - 4, bw - 6, 2);
            octx.fillStyle = '#22c55e';
            octx.fillRect(4, 4, endW, bh - 8);
            octx.fillRect(bw - 4 - endW, 4, endW, bh - 8);
            octx.fillStyle = '#fde047';
            octx.fillRect(4 + endW + 2, 5, trimW, bh - 10);
            octx.fillRect(bw - 6 - endW - trimW, 5, trimW, bh - 10);

            octx.font = `700 ${isWide ? 10 : 8}px "Unbounded", "Thmanyah Sans", sans-serif`;
            octx.textAlign = 'center';
            octx.textBaseline = 'middle';
            octx.fillStyle = blinkPhase === 0 ? '#fde047' : '#86efac';
            octx.fillText(
              'JOINS US!! Pypixelsa.ai.studio',
              Math.floor(bw / 2),
              Math.floor(bh / 2) + 1,
              safeTextW
            );
          } else if (kind === 'solidarity') {
            // Board 2: Red, Black, White & Green — rotates every 1s
            const blockW = isWide ? 6 : 3;
            const safeSolW = bw - (blockW * 4 + 12) * 2;
            octx.fillStyle = '#090d16';
            octx.fillRect(1, 1, bw - 2, bh - 2);
            // Red top & Green bottom glowing LED rails + 4-color end blocks
            octx.fillStyle = '#dc2626';
            octx.fillRect(2, 2, bw - 4, 2);
            octx.fillStyle = '#16a34a';
            octx.fillRect(2, bh - 4, bw - 4, 2);
            // Left & right Red/White/Green/Black bars
            for (const baseX of [4, bw - 4 - blockW * 4]) {
              octx.fillStyle = '#dc2626';
              octx.fillRect(baseX, 4, blockW, bh - 8);
              octx.fillStyle = '#f8fafc';
              octx.fillRect(baseX + blockW, 4, blockW, bh - 8);
              octx.fillStyle = '#16a34a';
              octx.fillRect(baseX + blockW * 2, 4, blockW, bh - 8);
              octx.fillStyle = '#0f172a';
              octx.fillRect(baseX + blockW * 3, 4, blockW, bh - 8);
            }

            octx.font = `700 ${isWide ? 11 : 10}px "Unbounded", "Thmanyah Sans", sans-serif`;
            octx.textAlign = 'center';
            octx.textBaseline = 'middle';
            octx.fillStyle = '#ffffff';
            octx.fillText(
              countryBannerText,
              Math.floor(bw / 2),
              Math.floor(bh / 2) + 1,
              safeSolW
            );
          } else {
            // Board 3: Black, Red, White & Gold — "Potatoliga26-27" + "Welcome to our league"
            const redW = isWide ? 14 : 7;
            const whiteW = isWide ? 4 : 2;
            const safeLeagueW = bw - (redW + whiteW + 10) * 2;
            octx.fillStyle = '#dc2626';
            octx.fillRect(1, 1, bw - 2, bh - 2);
            octx.fillStyle = '#090d16';
            octx.fillRect(3, 3, bw - 6, bh - 6);
            // Gold & White side trim + Gold horizontal glow strip
            octx.fillStyle = '#eab308';
            octx.fillRect(3, 2, bw - 6, 2);
            octx.fillRect(3, bh - 4, bw - 6, 2);
            octx.fillStyle = '#dc2626';
            octx.fillRect(4, 4, redW, bh - 8);
            octx.fillRect(bw - 4 - redW, 4, redW, bh - 8);
            octx.fillStyle = '#f8fafc';
            octx.fillRect(4 + redW, 4, whiteW, bh - 8);
            octx.fillRect(bw - 4 - redW - whiteW, 4, whiteW, bh - 8);

            octx.textAlign = 'center';
            octx.textBaseline = 'middle';
            octx.font = `700 ${isWide ? 9 : 7}px "Unbounded", "Thmanyah Sans", sans-serif`;
            octx.fillStyle = '#fde047';
            octx.fillText('Potatoliga26-27', Math.floor(bw / 2), isWide ? 8 : 7, safeLeagueW);
            octx.font = `700 ${isWide ? 8 : 7}px "Unbounded", "Thmanyah Sans", sans-serif`;
            octx.fillStyle = blinkPhase === 0 ? '#ffffff' : '#fca5a5';
            octx.fillText(
              'Welcome to our league',
              Math.floor(bw / 2),
              isWide ? bh - 8 : bh - 7,
              safeLeagueW
            );
          }
        }
        if (this.pyLedCache.size > 36) {
          for (const old of this.pyLedCache.values()) this.releaseCanvas(old);
          this.pyLedCache.clear();
        }
        this.pyLedCache.set(key, sprite);
      }
      return sprite;
    };

    const drawLedBoard = (
      kind: 'join' | 'solidarity' | 'league',
      bx: number,
      by: number,
      bw: number,
      bh: number
    ) => {
      if (!inView(bx, by, bw, bh)) return;
      ctx.drawImage(getThemedLedSprite(kind, bw, bh), bx, by);
    };

    const drawVerticalLedBoard = (
      kind: 'join' | 'solidarity' | 'league',
      cx: number,
      cy: number,
      length: number,
      thickness: number,
      facingRight: boolean
    ) => {
      if (!inView(cx - thickness, cy - length / 2, thickness * 2, length)) return;
      const spr = getThemedLedSprite(kind, length, thickness);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(facingRight ? -Math.PI / 2 : Math.PI / 2);
      ctx.drawImage(spr, -length / 2, -thickness / 2);
      ctx.restore();
    };

    // North Touchline Stadium LED Boards (flanking Central Tunnel Exit)
    drawLedBoard('join', p.x + 8, p.y - 30, 504, 24);
    drawLedBoard('league', p.x + p.w - 512, p.y - 30, 504, 24);

    // South Touchline Stadium LED Ribbon (all 3 themed boards side-by-side)
    drawLedBoard('join', p.x + 8, p.y + p.h + 8, 412, 24);
    drawLedBoard('solidarity', p.x + 434, p.y + p.h + 8, 412, 24);
    drawLedBoard('league', p.x + 860, p.y + p.h + 8, 412, 24);

    // West & East Behind-Goal Stadium LED Ribbons (flanking Goal Boxes)
    drawVerticalLedBoard('solidarity', p.x - 40, p.y + 135, 244, 22, true);
    drawVerticalLedBoard('join', p.x - 40, p.y + p.h - 135, 244, 22, true);
    drawVerticalLedBoard('league', p.x + p.w + 40, p.y + 135, 244, 22, false);
    drawVerticalLedBoard('solidarity', p.x + p.w + 40, p.y + p.h - 135, 244, 22, false);

    // Lobby-identical silver mast + gold finial orb + 2px vertical-strip waving animation
    const waveTime = nowMs * 0.0044;
    const drawFlagpole = (fx: number, fy: number, code: string, phase: number) => {
      if (!inView(fx - 14, fy - 46, 52, 56)) return;
      const poleH = 38;
      const topY = fy - poleH;
      // Pole outline + silver mast + golden finial orb (matching Lobby Monument)
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(fx - 3, fy + 1, 10, 4);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(fx - 1, topY, 4, poleH);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(fx, topY + 2, 2, poleH - 2);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(fx - 2, topY - 4, 6, 5);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(fx - 1, topY - 3, 4, 3);

      const flagSprite = this.getPyCountryFlagSprite(code);
      const startX = fx + 2;
      const stripW = 4;
      for (let col = 0; col < 24; col += stripW) {
        const waveAmp = (col / 24) * 1.9;
        const dy = Math.round(Math.sin(waveTime + phase + col * 0.28) * waveAmp);
        ctx.drawImage(flagSprite, col, 0, stripW, 16, startX + col, topY + 1 + dy, stripW, 16);
      }
    };

    // 2. 102 Unique Arab & World National Flags tightly surrounding all 4 Stadium Perimeters (0 duplicates!)
    for (let i = 0; i < PY_WORLD_FLAGS.length && i < PY_PERIMETER_POLES.length; i++) {
      const [fx, fy] = PY_PERIMETER_POLES[i];
      drawFlagpole(fx, fy, PY_WORLD_FLAGS[i], i * 0.45);
    }

    // 3. Ultras Stand Flags (Saudi Arabia, Palestine, Yemen ONLY — waving in Lobby style) & Flares
    if (ultras && inView(ultras.x, ultras.y, ultras.w, ultras.h)) {
      const flareActive = nowMs < pa.flareActiveUntil;
      const ultrasFlags = ['SA', 'PS', 'YE'] as const;
      let idx = 0;
      for (let row = 0; row < 10; row++) {
        const fy = ultras.y + 56 + row * 80;
        for (let col = 0; col < 2; col++) {
          const fx = ultras.x + 38 + col * 116;
          if (!inView(fx - 30, fy - 46, 74, 72)) {
            idx++;
            continue;
          }
          drawFlagpole(fx, fy, ultrasFlags[idx % ultrasFlags.length], idx * 0.55);

          if (flareActive) {
            const r = 18 + Math.round(Math.sin(tSec * 6 + idx) * 5);
            ctx.fillStyle = idx % 2 === 0 ? 'rgba(34, 197, 94, 0.35)' : 'rgba(250, 204, 21, 0.32)';
            ctx.fillRect(fx - r, fy - r, r * 2, r * 2);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(fx - 3, fy - 3, 6, 6);
          }
          idx++;
        }
      }
    }

    // 4. Live Team-Colored Large Locker Room Jerseys+Shorts, Hero Kit Racks & Tunnel Line-Up Lanes (cached offscreen!)
    const drawPixelJersey = (
      jx: number,
      jy: number,
      bodyCol: string,
      trimCol: string,
      s: number,
      badgeNum?: string,
      secondaryCol?: string,
      kitPattern: PyArenaKitPattern = 'solid'
    ) => {
      const sec = secondaryCol || shiftHex(bodyCol, -36);
      const cacheKey = `${bodyCol}|${trimCol}|${s}|${badgeNum || ''}|${sec}|${kitPattern}`;
      let spr = this.pyJerseyCache.get(cacheKey);
      if (!spr) {
        spr = document.createElement('canvas');
        spr.width = 13 * s;
        spr.height = 16 * s;
        const jctx = spr.getContext('2d')!;
        jctx.imageSmoothingEnabled = false;
        const ox = s;
        const oy = 3 * s;
        // Dark outline frame for shirt & sleeves + matching shorts below
        jctx.fillStyle = '#05070c';
        jctx.fillRect(ox - s, oy - s, 13 * s, 9 * s);
        jctx.fillRect(ox + 2 * s, oy + 8 * s, 9 * s, 5 * s);
        // Chrome hanger hook
        jctx.fillStyle = '#cbd5e1';
        jctx.fillRect(ox + 4 * s, oy - 2 * s, 3 * s, s);
        jctx.fillRect(ox + 5 * s, oy - 3 * s, s, s);
        // Sleeves base
        jctx.fillStyle = kitPattern === 'sleeves' && secondaryCol ? secondaryCol : bodyCol;
        jctx.fillRect(ox, oy + s, 11 * s, 4 * s);
        // Patterned jersey torso (7 columns x 8 rows)
        if (kitPattern === 'solid') {
          jctx.fillStyle = bodyCol;
          jctx.fillRect(ox + 2 * s, oy, 7 * s, 8 * s);
        } else {
          for (let col = 0; col < 7; col++) {
            for (let row = 0; row < 8; row++) {
              jctx.fillStyle = resolvePyArenaKitPixel(col - 4, row - 1, 5, bodyCol, sec, kitPattern);
              jctx.fillRect(ox + (2 + col) * s, oy + row * s, s, s);
            }
          }
        }
        // Collar highlight
        jctx.fillStyle = trimCol;
        jctx.fillRect(ox + 4 * s, oy, 3 * s, 2 * s);
        // Shorts with left/right legs split
        jctx.fillStyle = shiftHex(bodyCol, -26);
        jctx.fillRect(ox + 3 * s, oy + 9 * s, 5 * s, 3 * s);
        jctx.fillStyle = '#05070c';
        jctx.fillRect(ox + 5 * s, oy + 11 * s, s, s);
        if (badgeNum && s >= 3) {
          jctx.fillStyle = trimCol;
          jctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
          jctx.textAlign = 'center';
          jctx.textBaseline = 'middle';
          jctx.fillText(badgeNum, ox + Math.round(5.5 * s), oy + Math.round(6 * s));
        }
        if (this.pyJerseyCache.size >= 64) {
          const oldest = this.pyJerseyCache.keys().next().value;
          if (oldest) {
            const oldCanvas = this.pyJerseyCache.get(oldest);
            if (oldCanvas) this.releaseCanvas(oldCanvas);
            this.pyJerseyCache.delete(oldest);
          }
        }
        this.pyJerseyCache.set(cacheKey, spr);
      }
      ctx.drawImage(spr, jx - s, jy - 3 * s);
    };

    const human = sim.getHuman();
    const nearKit = human ? sim.getNearbyKitRack(human) : null;

    // 4a) Home & Away Large Locker Kits synced live with pa.teamA & pa.teamB color+pattern
    if (inView(1490, 36, 860, 290)) {
      const colA = pa.teamA.color || '#22c55e';
      const secA = pa.teamA.secondaryColor || '#ffffff';
      const patA = pa.teamA.pattern || 'solid';
      const colB = pa.teamB.color || '#e2e8f0';
      const secB = pa.teamB.secondaryColor || '#1e293b';
      const patB = pa.teamB.pattern || 'solid';
      // 7 North Home Lockers (scale 2: 26x26px full kit) + 4 East Home Lockers
      for (let i = 0; i < 7; i++) {
        const lx = 1500 + i * 42;
        drawPixelJersey(lx + 9, 54, i === 0 ? '#facc15' : colA, '#ffffff', 2, undefined, secA, i === 0 ? 'solid' : patA);
      }
      for (let i = 0; i < 4; i++) {
        const ly = 112 + i * 48;
        drawPixelJersey(1770, ly + 12, colA, '#ffffff', 2, undefined, secA, patA);
      }
      // Large Hero Home Kit Display Rack (1638..1768, y: 108..170 — 3 scale-3 full kits!)
      const numsA = ['9', '10', '7'];
      for (let k = 0; k < 3; k++) {
        drawPixelJersey(1650 + k * 39, 122, colA, '#ffffff', 3, numsA[k], secA, patA);
      }
      if (nearKit === 'A' || (human && Math.hypot(human.x - 1703, human.y - 138) < 180)) {
        const pulse = (blinkPhase & 1) === 0;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(1634, 84, 138, 22);
        ctx.strokeStyle = colA;
        ctx.lineWidth = 2;
        ctx.strokeRect(1634, 84, 138, 22);
        ctx.fillStyle = pulse ? '#ffffff' : colA;
        ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`[E] / TAP: ${pa.teamA.name}`, 1703, 95);
      }

      // 7 North Away Lockers (scale 2) + 4 West Away Lockers
      for (let i = 0; i < 7; i++) {
        const lx = 2048 + i * 42;
        drawPixelJersey(lx + 9, 54, i === 0 ? '#38bdf8' : colB, '#0f172a', 2, undefined, secB, i === 0 ? 'solid' : patB);
      }
      for (let i = 0; i < 4; i++) {
        const ly = 112 + i * 48;
        drawPixelJersey(2048, ly + 12, colB, '#0f172a', 2, undefined, secB, patB);
      }
      // Large Hero Away Kit Display Rack (2072..2202, y: 108..170 — 3 scale-3 full kits!)
      const numsB = ['11', '8', '4'];
      for (let k = 0; k < 3; k++) {
        drawPixelJersey(2084 + k * 39, 122, colB, '#0f172a', 3, numsB[k], secB, patB);
      }
      if (nearKit === 'B' || (human && Math.hypot(human.x - 2137, human.y - 138) < 180)) {
        const pulse = (blinkPhase & 1) === 0;
        ctx.fillStyle = '#090d10';
        ctx.fillRect(2068, 84, 138, 22);
        ctx.strokeStyle = colB;
        ctx.lineWidth = 2;
        ctx.strokeRect(2068, 84, 138, 22);
        ctx.fillStyle = pulse ? '#ffffff' : colB;
        ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`[E] / TAP: ${pa.teamB.name}`, 2137, 95);
      }
    }

    // 4a-ref) Adidas-2026-Inspired Referee Kits Rack inside REFEREES SUITE (884..1016, y: 98..152)
    if (inView(874, 80, 152, 88)) {
      const refShowcase = [PY_REF_KITS[0], PY_REF_KITS[1], PY_REF_KITS[3], PY_REF_KITS[2]];
      for (let k = 0; k < refShowcase.length; k++) {
        const rk = refShowcase[k];
        const rx = 895 + k * 28;
        const ry = 112;
        const s = 2;
        ctx.fillStyle = '#05070c';
        ctx.fillRect(rx - s, ry - s, 12 * s, 9 * s);
        ctx.fillRect(rx + 2 * s, ry + 8 * s, 8 * s, 4 * s);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(rx + 4 * s, ry - 2 * s, 3 * s, s);
        ctx.fillStyle = rk.body;
        ctx.fillRect(rx, ry + s, 10 * s, 4 * s);
        ctx.fillRect(rx + 2 * s, ry, 6 * s, 8 * s);
        // Collar, shoulder stripes & twin chest pockets
        ctx.fillStyle = rk.trim;
        ctx.fillRect(rx + 4 * s, ry, 2 * s, s);
        ctx.fillRect(rx + 2 * s, ry + s, s, 2 * s);
        ctx.fillRect(rx + 7 * s, ry + s, s, 2 * s);
        ctx.fillRect(rx + 2 * s, ry + 4 * s, 2 * s, s);
        ctx.fillRect(rx + 6 * s, ry + 4 * s, 2 * s, s);
        // Single "P" letter centered on chest (no Adidas mark)
        ctx.fillStyle = rk.letterColor;
        ctx.fillRect(rx + 4 * s, ry + 3 * s, s, 3 * s);
        ctx.fillRect(rx + 5 * s, ry + 3 * s, s, 2 * s);
        // Dark shorts
        ctx.fillStyle = rk.shorts;
        ctx.fillRect(rx + 3 * s, ry + 8 * s, 4 * s, 3 * s);
      }
      if (human && sim.isNearbyRefRack(human)) {
        const pulse = (blinkPhase & 1) === 0;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(884, 74, 132, 20);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.strokeRect(884, 74, 132, 20);
        ctx.fillStyle = pulse ? '#ffffff' : '#fde047';
        ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('[E] / TAP: REF KITS', 950, 84);
      }
    }

    // 4b) Dynamic Dual Team Line-Up Carpets inside Players' Tunnel (y: 454..738)
    if (inView(1834, 450, 172, 300)) {
      ctx.fillStyle = pa.teamA.color || '#22c55e';
      ctx.fillRect(1844, 456, 6, 276);
      ctx.fillRect(1904, 456, 4, 276);
      ctx.fillStyle = pa.teamB.color || '#e2e8f0';
      ctx.fillRect(1932, 456, 4, 276);
      ctx.fillRect(1990, 456, 6, 276);
    }

    // 4c) Dynamic Lockable Stadium Gate Security Barriers (8 selectable gates!)
    const gatesLocked = pa.gatesLocked;
    for (const g of PYARENA_GATES) {
      const r = g.rect;
      if (!inView(r.x - 16, r.y - 16, r.w + 32, r.h + 32)) continue;
      const isLocked = Boolean(gatesLocked?.[g.id]);
      if (isLocked) {
        ctx.fillStyle = 'rgba(127, 29, 29, 0.52)';
        ctx.fillRect(r.x, r.y, r.w, r.h);
        if (g.orientation === 'h') {
          const barY = r.y + Math.floor(r.h / 2) - 5;
          ctx.fillStyle = '#090b10';
          ctx.fillRect(r.x, barY - 2, r.w, 14);
          for (let sx = r.x; sx < r.x + r.w; sx += 18) {
            ctx.fillStyle = Math.floor(sx / 18) % 2 === 0 ? '#ef4444' : '#facc15';
            ctx.fillRect(sx, barY, Math.min(18, r.x + r.w - sx), 10);
          }
        } else {
          const barX = r.x + Math.floor(r.w / 2) - 5;
          ctx.fillStyle = '#090b10';
          ctx.fillRect(barX - 2, r.y, 14, r.h);
          for (let sy = r.y; sy < r.y + r.h; sy += 18) {
            ctx.fillStyle = Math.floor(sy / 18) % 2 === 0 ? '#ef4444' : '#facc15';
            ctx.fillRect(barX, sy, 10, Math.min(18, r.y + r.h - sy));
          }
        }
        // Clean steel posts & small pixel padlock icon (no "LOCKED" word!)
        const cxLock = Math.round(r.x + r.w / 2);
        const cyLock = Math.round(r.y + r.h / 2);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(cxLock - 7, cyLock - 9, 14, 18);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(cxLock - 4, cyLock - 7, 8, 6);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(cxLock - 2, cyLock - 5, 4, 4);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(cxLock - 5, cyLock - 1, 10, 8);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(cxLock - 1, cyLock + 2, 2, 3);
      } else if (g.isFanGate) {
        // Subtle green open indicator lights flanking unlocked fan portals
        ctx.fillStyle = '#22c55e';
        if (g.orientation === 'h') {
          ctx.fillRect(r.x + 2, r.y + r.h - 6, 8, 4);
          ctx.fillRect(r.x + r.w - 10, r.y + r.h - 6, 8, 4);
        } else {
          ctx.fillRect(r.x + 4, r.y + 4, 6, 8);
          ctx.fillRect(r.x + 4, r.y + r.h - 12, 6, 8);
        }
      }
    }

    // 5. Control Booth Interactive Prompt when player approaches
    if (cb && human && sim.isNearbyControlBooth(human)) {
      ctx.fillStyle = '#090b10';
      ctx.fillRect(cb.x - 24, cb.y + 38, 48, 18);
      ctx.fillStyle = '#4ade80';
      ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('[E] CTRL', cb.x, cb.y + 47);
    }

    // 6. Real Commentary Booth Dynamic Monitor Screen, ON AIR Beacon & Desk Prompts
    if (inView(908, 502, 316, 250)) {
      // Live mini-pitch screen inside the desk TV monitor (1033, 647, 54, 32)
      const sx = 1033;
      const sy = 647;
      const sw = 54;
      const sh = 32;
      ctx.fillStyle = '#0b1f16';
      ctx.fillRect(sx, sy, sw, sh);
      // Scaled pitch turf
      const px0 = sx + 4;
      const py0 = sy + 7;
      const pw = sw - 8;
      const ph = sh - 10;
      ctx.fillStyle = pa.lightsOn ? '#16a34a' : '#14532d';
      ctx.fillRect(px0, py0, pw, ph);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px0 + 0.5, py0 + 0.5, pw - 1, ph - 1);
      ctx.beginPath();
      ctx.moveTo(px0 + pw / 2, py0);
      ctx.lineTo(px0 + pw / 2, py0 + ph);
      ctx.stroke();

      const pb = sim.world.pitchBounds;
      if (pb) {
        // Players on pitch (or nearby pitch surround) shown live on monitor
        for (let i = 0; i < sim.players.length; i++) {
          const pl = sim.players[i];
          if (!pl.alive) continue;
          const nx = (pl.x - pb.x) / pb.w;
          const ny = (pl.y - pb.y) / pb.h;
          if (nx < -0.15 || nx > 1.15 || ny < -0.15 || ny > 1.15) continue;
          const mx = Math.round(px0 + Math.max(0, Math.min(1, nx)) * (pw - 2));
          const my = Math.round(py0 + Math.max(0, Math.min(1, ny)) * (ph - 2));
          ctx.fillStyle = pl.color || '#ffffff';
          ctx.fillRect(mx, my, 2, 2);
        }
        const mainBall = sim.balls[0];
        if (mainBall) {
          const bxN = Math.max(0, Math.min(1, (mainBall.x - pb.x) / pb.w));
          const byN = Math.max(0, Math.min(1, (mainBall.y - pb.y) / pb.h));
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(px0 + bxN * (pw - 2)), Math.round(py0 + byN * (ph - 2)), 2, 2);
        }
      }

      // Tiny live score header inside monitor bezel
      ctx.fillStyle = '#090b10';
      ctx.fillRect(sx, sy, sw, 6);
      ctx.fillStyle = '#ef4444';
      if ((blinkPhase & 1) === 0 || Boolean(pa.commentatorId)) {
        ctx.fillRect(sx + 2, sy + 2, 2, 2);
      }
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 5px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${pa.teamA.score}-${pa.teamB.score}`, sx + sw / 2 + 2, sy + 3.5);

      // ON AIR indicator lamp on North booth wall (x: 1126, y: 522)
      const isLiveComm = Boolean(pa.commentatorId);
      ctx.fillStyle = '#05070c';
      ctx.fillRect(1110, 520, 74, 18);
      ctx.fillStyle = isLiveComm ? ((blinkPhase & 1) === 0 ? '#ef4444' : '#dc2626') : '#334155';
      ctx.fillRect(1112, 522, 70, 14);
      ctx.fillStyle = isLiveComm ? '#ffffff' : '#94a3b8';
      ctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isLiveComm ? 'ON AIR' : 'OFF AIR', 1147, 529);

      // Live mic wave rings when a commentator is on air
      if (isLiveComm) {
        const wave = (Date.now() / 450) % 1;
        ctx.save();
        ctx.globalAlpha = 1 - wave;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(996 - 8 - wave * 10, 658 - 8 - wave * 10, 16 + wave * 20, 16 + wave * 20);
        ctx.restore();
      }

      // Contextual [E] interact prompt when player is standing inside booth near desk items
      if (human) {
        const nearbyBoothItem = sim.getNearbyCommentaryBoothItem(human);
        if (nearbyBoothItem) {
          const itemCoords =
            nearbyBoothItem === 'mic'
              ? { x: 996, label: pa.commentatorId === human.id ? '[E] STOP MIC' : '[E] MIC' }
              : nearbyBoothItem === 'notebook'
              ? { x: 1126, label: '[E] NOTES' }
              : { x: 1060, label: '[E] SCREEN' };
          ctx.fillStyle = '#090b10';
          ctx.fillRect(itemCoords.x - 42, 620, 84, 18);
          ctx.strokeStyle = nearbyBoothItem === 'mic' ? '#ef4444' : nearbyBoothItem === 'notebook' ? '#facc15' : '#38bdf8';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(itemCoords.x - 42, 620, 84, 18);
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(itemCoords.label, itemCoords.x, 629);
        }
      }
    }

    // 7. Fan Store Interactive Badge & Live Scarf/Kit Showcase + Giant Fan Zone LED Screen + Restaurant Prompt
    if (inView(2330, 2095, 250, 175)) {
      // Live Team Scarf Swatches hanging on PY FAN STORE awning
      ctx.fillStyle = pa.teamA.color || '#22c55e';
      ctx.fillRect(2376, 2178, 34, 10);
      ctx.fillStyle = pa.teamA.secondaryColor || '#ffffff';
      ctx.fillRect(2384, 2178, 18, 10);
      ctx.fillStyle = pa.teamB.color || '#e2e8f0';
      ctx.fillRect(2500, 2178, 34, 10);
      ctx.fillStyle = pa.teamB.secondaryColor || '#1e293b';
      ctx.fillRect(2508, 2178, 18, 10);

      if (human && sim.isNearbyFanStore(human)) {
        const pulse = (blinkPhase & 1) === 0;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(2375, 2224, 160, 22);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.strokeRect(2375, 2224, 160, 22);
        ctx.fillStyle = pulse ? '#ffffff' : '#86efac';
        ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('[E] / TAP: FAN STORE', 2455, 2235);
      }
    }

    // Giant Watch-Party Live LED Screen & Merch Kiosk inside Fan Zone Plaza
    if (inView(1600, 2465, 500, 245)) {
      // Live Jumbotron panel at 1802..2038, y: 2494..2524
      ctx.fillStyle = '#05070c';
      ctx.fillRect(1800, 2494, 240, 30);
      ctx.fillStyle = pa.teamA.color || '#22c55e';
      ctx.fillRect(1804, 2498, 70, 22);
      ctx.fillStyle = pa.teamB.color || '#e2e8f0';
      ctx.fillRect(1966, 2498, 70, 22);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(1876, 2498, 88, 22);
      ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${pa.teamA.score} - ${pa.teamB.score}`, 1920, 2506);
      ctx.fillStyle = '#fde047';
      ctx.font = '700 7px "Unbounded", "Thmanyah Sans", sans-serif';
      const mins = String(Math.floor(pa.clockRemaining / 60)).padStart(2, '0');
      const secs = String(Math.floor(pa.clockRemaining % 60)).padStart(2, '0');
      ctx.fillText(`H${pa.half} ${mins}:${secs}`, 1920, 2516);
      ctx.fillStyle = '#090b10';
      ctx.fillText(pa.teamA.name.slice(0, 7), 1839, 2509);
      ctx.fillText(pa.teamB.name.slice(0, 7), 2001, 2509);

      if (human && Math.hypot(human.x - 1680, human.y - 2676) < 95) {
        ctx.fillStyle = '#090b10';
        ctx.fillRect(1612, 2658, 136, 20);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.strokeRect(1612, 2658, 136, 20);
        ctx.fillStyle = '#86efac';
        ctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.fillText('[E] FAN STORE', 1680, 2668);
      }
    }

    // Restaurant Prompt above PY BISTRO Counter
    if (inView(2430, 2540, 340, 120) && human && sim.isNearbyRestaurant(human)) {
      const pulse = (blinkPhase & 1) === 0;
      ctx.fillStyle = '#090b10';
      ctx.fillRect(2520, 2536, 160, 22);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(2520, 2536, 160, 22);
      ctx.fillStyle = pulse ? '#ffffff' : '#fde047';
      ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('[E] / TAP: MENU', 2600, 2547);
    }

    // 8. LIVE IN-STADIUM NE CORNER SCREEN (2648, 690, 244, 102) & EXTERIOR PLAZA SCREEN (1514, 2084, 212, 82)
    const nearbyPyScreen = human ? sim.getNearbyPyScreen(human) : null;

    const drawWrappedScreenText = (
      text: string,
      cx: number,
      cy: number,
      maxW: number,
      maxLines: number,
      lineH: number,
      color: string,
      fontSpec: string
    ) => {
      ctx.font = fontSpec;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const words = (text || '').trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) return;
      const lines: string[] = [];
      let cur = '';
      for (const w of words) {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width <= maxW) {
          cur = test;
        } else {
          if (cur) lines.push(cur);
          cur = w;
          if (lines.length >= maxLines) break;
        }
      }
      if (cur && lines.length < maxLines) lines.push(cur);
      const startY = cy - ((lines.length - 1) * lineH) / 2;
      ctx.fillStyle = color;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], cx, startY + i * lineH, maxW);
      }
    };

    const drawYouTubeTile = (
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      videoId: string | null | undefined
    ) => {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(sx, sy, sw, sh);
      if (videoId) {
        const thumb = this.getPyScreenImg(`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`);
        if (thumb) {
          ctx.drawImage(thumb, sx, sy, sw, sh);
          ctx.fillStyle = 'rgba(5, 7, 12, 0.32)';
          ctx.fillRect(sx, sy, sw, sh);
        } else {
          ctx.fillStyle = '#141c2c';
          ctx.fillRect(sx + 4, sy + 4, sw - 8, sh - 8);
        }
        // Play badge + live equalizer bars
        const cx = sx + Math.floor(sw / 2);
        const cy = sy + Math.floor(sh / 2) - 4;
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(cx - 18, cy - 11, 36, 22);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy - 6);
        ctx.lineTo(cx + 8, cy);
        ctx.lineTo(cx - 5, cy + 6);
        ctx.closePath();
        ctx.fill();
        // Bottom caption strip
        ctx.fillStyle = 'rgba(5, 7, 12, 0.85)';
        ctx.fillRect(sx, sy + sh - 16, sw, 16);
        for (let b = 0; b < 4; b++) {
          const bh = 3 + ((Math.floor(tSec * 9 + b * 2) + b) % 7);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(sx + 6 + b * 4, sy + sh - 4 - bh, 2, bh);
        }
        ctx.font = '700 7px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('YOUTUBE · TAP/E', sx + Math.floor(sw / 2) + 8, sy + sh - 8);
      } else {
        ctx.fillStyle = '#141c2c';
        ctx.fillRect(sx + 4, sy + 4, sw - 8, sh - 8);
        ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f87171';
        ctx.fillText('YOUTUBE', sx + sw / 2, sy + sh / 2 - 8);
        ctx.font = '700 7px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('CLICK / [E]', sx + sw / 2, sy + sh / 2 + 8);
      }
    };

    const drawScoreboardTile = (sx: number, sy: number, sw: number, sh: number) => {
      const colA = pa.teamA.color || '#22c55e';
      const colB = pa.teamB.color || '#e2e8f0';
      const halfW = Math.floor((sw - 78) / 2);
      ctx.fillStyle = '#070b12';
      ctx.fillRect(sx, sy, sw, sh);
      // Left Team A block
      ctx.fillStyle = colA;
      ctx.fillRect(sx + 4, sy + 4, halfW, sh - 8);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(sx + 4, sy + sh - 22, halfW, 18);
      // Right Team B block
      ctx.fillStyle = colB;
      ctx.fillRect(sx + sw - 4 - halfW, sy + 4, halfW, sh - 8);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(sx + sw - 4 - halfW, sy + sh - 22, halfW, 18);
      // Center score well
      const midX = sx + Math.floor(sw / 2);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(midX - 33, sy + 4, 66, sh - 8);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(midX - 33, sy + 4, 66, sh - 8);

      ctx.font = '700 22px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${pa.teamA.score}-${pa.teamB.score}`, midX, sy + Math.floor(sh / 2) - 8);

      const mins = String(Math.floor(pa.clockRemaining / 60)).padStart(2, '0');
      const secs = String(Math.floor(pa.clockRemaining % 60)).padStart(2, '0');
      ctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`H${pa.half} ${mins}:${secs}`, midX, sy + sh - 16);

      ctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(pa.teamA.name.slice(0, 8), sx + 4 + halfW / 2, sy + sh - 13, halfW - 6);
      ctx.fillText(pa.teamB.name.slice(0, 8), sx + sw - 4 - halfW / 2, sy + sh - 13, halfW - 6);
    };

    // 8A) NE Corner Stadium LED Screen (2630, 640, 288, 162)
    if (inView(2616, 620, 316, 232)) {
      const sx = 2630;
      const sy = 640;
      const sw = 288;
      const sh = 162;
      const cs = pa.cornerScreen;
      const goalAnimActive = Boolean(cs && nowMs < (cs.goalAnimUntil || 0));

      if (goalAnimActive && cs) {
        const flashOn = Math.floor(tSec * 10) % 2 === 0;
        const gCol = cs.lastGoalTeamColor || '#facc15';
        ctx.fillStyle = flashOn ? '#090d16' : gCol;
        ctx.fillRect(sx, sy, sw, sh);
        ctx.fillStyle = flashOn ? gCol : '#090d16';
        ctx.fillRect(sx + 5, sy + 5, sw - 10, sh - 10);
        ctx.fillStyle = '#05070c';
        ctx.fillRect(sx + 9, sy + 9, sw - 18, sh - 18);

        // Animated confetti pixels inside screen
        for (let i = 0; i < 12; i++) {
          const cxDot = sx + 14 + ((i * 39 + Math.floor(tSec * 45)) % (sw - 28));
          const cyDot = sy + 14 + ((i * 23 + Math.floor(tSec * 62)) % (sh - 28));
          ctx.fillStyle = i % 2 === 0 ? gCol : '#fde047';
          ctx.fillRect(cxDot, cyDot, 4, 4);
        }

        const scalePulse = Math.floor(tSec * 8) % 2 === 0;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = scalePulse ? '700 22px "Unbounded", "Thmanyah Sans", sans-serif' : '700 20px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.fillStyle = scalePulse ? '#fde047' : '#ffffff';
        ctx.fillText('GOAL! · قول!', sx + sw / 2, sy + Math.floor(sh * 0.4));

        ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.fillStyle = '#86efac';
        const infoLine = cs.lastGoalScorer
          ? `${cs.lastGoalTeamName || pa.teamA.name} · ${cs.lastGoalScorer}`
          : cs.lastGoalTeamName || `${pa.teamA.score} - ${pa.teamB.score}`;
        ctx.fillText(infoLine.slice(0, 26), sx + sw / 2, sy + Math.floor(sh * 0.72), sw - 24);
      } else if (cs?.mode === 'youtube') {
        drawYouTubeTile(sx, sy, sw, sh, cs.youtubeVideoId);
      } else if (cs?.mode === 'text') {
        ctx.fillStyle = '#070b12';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 5, sy + 5, sw - 10, sh - 10);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sx + 7, sy + 7, sw - 14, 16);
        ctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fde047';
        ctx.fillText('PYARENA LIVE', sx + sw / 2, sy + 15);
        drawWrappedScreenText(
          cs.text || 'WELCOME TO PYARENA!',
          sx + sw / 2,
          sy + Math.floor(sh * 0.58),
          sw - 26,
          3,
          20,
          '#ffffff',
          '700 12px "Unbounded", "Thmanyah Sans", sans-serif'
        );
      } else {
        drawScoreboardTile(sx, sy, sw, sh);
      }

      if (nearbyPyScreen === 'corner') {
        const pulse = (blinkPhase & 1) === 0;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(2694, 824, 160, 22);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.strokeRect(2694, 824, 160, 22);
        ctx.fillStyle = pulse ? '#ffffff' : '#86efac';
        ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('[E] / TAP: SCREEN', 2774, 835);
      }
    }

    // 8B) Exterior Forecourt Plaza Screen (1500, 2024, 240, 135)
    if (inView(1486, 2008, 268, 232)) {
      const sx = 1500;
      const sy = 2024;
      const sw = 240;
      const sh = 135;
      const es = pa.exteriorScreen;

      if (es?.mode === 'youtube') {
        drawYouTubeTile(sx, sy, sw, sh, es.youtubeVideoId);
      } else if (es?.mode === 'image') {
        ctx.fillStyle = '#070b12';
        ctx.fillRect(sx, sy, sw, sh);
        const img = this.getPyScreenImg(es.imageDataUrl);
        if (img) {
          const pad = 3;
          const maxW = sw - pad * 2;
          const maxH = sh - pad * 2;
          const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
          const dw = Math.max(1, Math.round(img.naturalWidth * ratio));
          const dh = Math.max(1, Math.round(img.naturalHeight * ratio));
          ctx.drawImage(img, sx + Math.floor((sw - dw) / 2), sy + Math.floor((sh - dh) / 2), dw, dh);
        } else {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(sx + 6, sy + 6, sw - 12, sh - 12);
          ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText('PHOTO SCREEN', sx + sw / 2, sy + sh / 2 - 7);
          ctx.font = '700 7px "Unbounded", "Thmanyah Sans", sans-serif';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('CLICK / [E]', sx + sw / 2, sy + sh / 2 + 9);
        }
      } else if (es?.mode === 'score') {
        drawScoreboardTile(sx, sy, sw, sh);
      } else if (es?.mode === 'text') {
        ctx.fillStyle = '#070b12';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 4, sy + 4, sw - 8, sh - 8);
        drawWrappedScreenText(
          es.text || 'WELCOME FANS!',
          sx + sw / 2,
          sy + sh / 2,
          sw - 22,
          3,
          17,
          '#ffffff',
          '700 11px "Unbounded", "Thmanyah Sans", sans-serif'
        );
      } else {
        // Default Exterior Mode: 'date' (Match Date & Fixture)
        ctx.fillStyle = '#070b12';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(sx + 3, sy + 3, sw - 6, 18);
        ctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#86efac';
        ctx.fillText('MATCHDAY · موعد المبـاراة', sx + sw / 2, sy + 12);

        drawWrappedScreenText(
          es?.dateText || 'FRI 20:00 · PYARENA',
          sx + sw / 2,
          sy + Math.floor(sh * 0.5),
          sw - 18,
          2,
          16,
          '#fde047',
          '700 10px "Unbounded", "Thmanyah Sans", sans-serif'
        );

        ctx.fillStyle = '#111827';
        ctx.fillRect(sx + 3, sy + sh - 18, sw - 6, 15);
        ctx.font = '700 8px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(
          `${pa.teamA.name.slice(0, 7)}  ${pa.teamA.score}-${pa.teamB.score}  ${pa.teamB.name.slice(0, 7)}`,
          sx + sw / 2,
          sy + sh - 10,
          sw - 14
        );
      }

      if (nearbyPyScreen === 'exterior') {
        const pulse = (blinkPhase & 1) === 0;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(1540, 2212, 160, 22);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.strokeRect(1540, 2212, 160, 22);
        ctx.fillStyle = pulse ? '#ffffff' : '#86efac';
        ctx.font = '700 9px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('[E] / TAP: SCREEN', 1620, 2223);
      }
    }
  }

  /**
   * Cantilevered White/Silver Steel Lattice Roof Overhang (Viewport-Culled for 60 FPS):
   */
  private drawPyArenaRoofOverhead(
    ctx: CanvasRenderingContext2D,
    sim: GameSimulation,
    viewW: number,
    viewH: number
  ): void {
    const sx = 840;
    const sy = 460;
    const sw = 2160;
    const sh = 1600;
    const lightsOn = sim.pyArena?.lightsOn ?? true;
    const camMinX = this.camera.x - 60;
    const camMaxX = this.camera.x + viewW + 60;
    const camMinY = this.camera.y - 60;
    const camMaxY = this.camera.y + viewH + 60;
    const inView = (rx: number, ry: number, rw: number, rh: number) =>
      !(rx + rw < camMinX || rx > camMaxX || ry + rh < camMinY || ry > camMaxY);

    ctx.save();
    // 1. Projecting White Steel Space-Frame Truss Crown above the 2.5D South Exterior Facade
    const southTrussY = 1834;
    const southTrussH = 54;
    if (inView(sx, southTrussY, sw, southTrussH)) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(sx + 6, southTrussY + 4, sw - 12, southTrussH);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.lineWidth = 3;
      ctx.strokeRect(sx + 8, southTrussY, sw - 16, southTrussH);
      const startTx = Math.max(sx + 8, Math.floor((camMinX - sx - 8) / 44) * 44 + sx + 8);
      const endTx = Math.min(sx + sw - 48, camMaxX);
      ctx.beginPath();
      for (let tx = startTx; tx < endTx; tx += 44) {
        ctx.moveTo(tx, southTrussY + southTrussH);
        ctx.lineTo(tx + 22, southTrussY);
        ctx.lineTo(tx + 44, southTrussY + southTrussH);
      }
      ctx.stroke();
    }

    // 2. Perimeter Overhead Cantilevered Roof Lattice (viewport-culled, cleanly aligned below North Wing at y=484)
    const drawTrussStrip = (rx: number, ry: number, rw: number, rh: number, horiz: boolean) => {
      if (!inView(rx, ry, rw, rh)) return;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.42)';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.beginPath();
      if (horiz) {
        const xStart = Math.max(rx, Math.floor((camMinX - rx) / 40) * 40 + rx);
        const xEnd = Math.min(rx + rw - 36, camMaxX);
        for (let x = xStart; x < xEnd; x += 40) {
          ctx.moveTo(x, ry);
          ctx.lineTo(x + 20, ry + rh);
          ctx.lineTo(x + 40, ry);
        }
      } else {
        const yStart = Math.max(ry, Math.floor((camMinY - ry) / 40) * 40 + ry);
        const yEnd = Math.min(ry + rh - 36, camMaxY);
        for (let y = yStart; y < yEnd; y += 40) {
          ctx.moveTo(rx, y);
          ctx.lineTo(rx + rw, y + 20);
          ctx.lineTo(rx, y + 40);
        }
      }
      ctx.stroke();
    };
    drawTrussStrip(sx + 16, 484, sw - 32, 52, true);
    drawTrussStrip(sx + 16, 484, 52, sh - 198, false);
    drawTrussStrip(sx + sw - 68, 484, 52, sh - 198, false);

    // 2.5 Monumental Vaulted Steel & Glass Players' Tunnel Canopy Overhead (y: 786..864)
    if (inView(1826, 782, 188, 86)) {
      ctx.fillStyle = 'rgba(20, 83, 45, 0.24)';
      ctx.fillRect(1830, 786, 180, 76);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.62)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1830, 786, 180, 76);
      // Architectural structural arch ribs + warm golden tunnel spotlights
      for (let ry = 798; ry <= 854; ry += 14) {
        ctx.beginPath();
        ctx.moveTo(1830, ry);
        ctx.lineTo(2010, ry);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      ctx.fillRect(1842, 796, 156, 56);
    }

    // 3. Four Corner Floodlight Projector Arrays perched on the Glass Corner Trusses
    const lightSpots: [number, number][] = [
      [1060, 645],
      [2780, 645],
      [1060, 1785],
      [2780, 1785],
    ];
    for (const [fx, fy] of lightSpots) {
      if (!inView(fx - 40, fy - 35, 80, 70)) continue;
      ctx.fillStyle = '#090d16';
      ctx.fillRect(fx - 26, fy - 20, 52, 40);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(fx - 22, fy - 16, 44, 32);
      for (let lx = -16; lx <= 10; lx += 12) {
        for (let ly = -10; ly <= 6; ly += 12) {
          ctx.fillStyle = lightsOn ? '#fef9c3' : '#334155';
          ctx.fillRect(fx + lx, fy + ly, 8, 8);
        }
      }
      if (lightsOn) {
        ctx.fillStyle = 'rgba(254, 249, 195, 0.16)';
        ctx.fillRect(fx - 38, fy - 32, 76, 64);
      }
    }
    ctx.restore();
  }

  private drawPyArenaLightingOverlay(
    ctx: CanvasRenderingContext2D,
    sim: GameSimulation,
    viewW: number,
    viewH: number
  ): void {
    const pa = sim.pyArena;
    const p = sim.world.pitchBounds;
    if (!pa || !p || pa.lightsOn) return;

    ctx.fillStyle = 'rgba(3, 6, 12, 0.72)';
    ctx.fillRect(Math.round(this.camera.x) - 60, Math.round(this.camera.y) - 60, viewW + 120, viewH + 120);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.08)';
    ctx.fillRect(p.x + p.w * 0.25, p.y + p.h * 0.2, p.w * 0.5, p.h * 0.6);
    if (sim.world.controlBoothPos) {
      const cb = sim.world.controlBoothPos;
      ctx.fillStyle = 'rgba(74, 222, 128, 0.14)';
      ctx.fillRect(cb.x - 120, cb.y - 50, 240, 100);
    }
  }

  private spawnGoalFireworkShow(sim: GameSimulation, viewW: number, viewH: number): void {
    const teamCol = sim.goalCelebrationColor || '#fde047';
    const secCol = teamCol === '#fde047' ? '#22c55e' : '#fde047';
    const topBandY = Math.max(82, Math.min(viewH * 0.19, 155));

    this.goalFlashTimer = 0.48;
    this.goalFlashColor = teamCol;
    this.stadiumFireworks = [];

    // 7 custom aerial fireworks bursting across the upper sky above the stadium view
    const screenSpecs: Array<{
      delay: number;
      sx: number;
      syLaunch: number;
      syApex: number;
      pattern: 'crown' | 'ring' | 'willow' | 'crossette';
      c1: string;
      c2: string;
    }> = [
      { delay: 0.02, sx: viewW * 0.2, syLaunch: topBandY + 140, syApex: topBandY + 12, pattern: 'ring', c1: teamCol, c2: '#ffffff' },
      { delay: 0.22, sx: viewW * 0.8, syLaunch: topBandY + 140, syApex: topBandY + 10, pattern: 'willow', c1: '#22c55e', c2: '#fde047' },
      { delay: 0.52, sx: viewW * 0.5, syLaunch: topBandY + 150, syApex: topBandY - 6, pattern: 'crown', c1: '#fde047', c2: teamCol },
      { delay: 0.88, sx: viewW * 0.34, syLaunch: topBandY + 135, syApex: topBandY + 18, pattern: 'crossette', c1: '#38bdf8', c2: '#fde047' },
      { delay: 1.24, sx: viewW * 0.66, syLaunch: topBandY + 135, syApex: topBandY + 14, pattern: 'ring', c1: teamCol, c2: secCol },
      { delay: 1.62, sx: viewW * 0.26, syLaunch: topBandY + 140, syApex: topBandY + 4, pattern: 'willow', c1: '#4ade80', c2: '#fde047' },
      { delay: 1.98, sx: viewW * 0.74, syLaunch: topBandY + 140, syApex: topBandY + 4, pattern: 'crown', c1: '#fde047', c2: '#ffffff' },
    ];
    for (const s of screenSpecs) {
      this.stadiumFireworks.push({
        space: 'screen',
        launchDelay: s.delay,
        launched: false,
        exploded: false,
        x: s.sx,
        y: s.syLaunch,
        vx: (Math.random() - 0.5) * 18,
        vy: -390,
        targetY: s.syApex,
        pattern: s.pattern,
        primaryColor: s.c1,
        secondaryColor: s.c2,
        trail: [],
        sparks: [],
        flashLife: 0,
      });
    }

    // World-space stadium roof & goal-canopy launchers (PyArena & pitch modes)
    const p = sim.world.pitchBounds;
    const roofLaunchers: Array<{ x: number; y: number; apexOffset: number; delay: number; pattern: 'crown' | 'ring' | 'willow' | 'crossette' }> =
      sim.mode === 'POTATOLIGA_PYARENA' && p
        ? [
            { x: 1060, y: 645, apexOffset: 185, delay: 0.08, pattern: 'ring' },
            { x: 2780, y: 645, apexOffset: 185, delay: 0.34, pattern: 'willow' },
            { x: p.x + 120, y: p.y + 40, apexOffset: 150, delay: 0.45, pattern: 'ring' },
            { x: p.x + p.w - 120, y: p.y + 40, apexOffset: 150, delay: 0.65, pattern: 'willow' },
            { x: p.x + p.w * 0.5, y: p.y + 30, apexOffset: 155, delay: 0.85, pattern: 'crown' },
            { x: 1060, y: 1785, apexOffset: 175, delay: 1.12, pattern: 'crossette' },
            { x: 2780, y: 1785, apexOffset: 175, delay: 1.52, pattern: 'crown' },
          ]
        : p
          ? [
              { x: p.x + 80, y: p.y - 20, apexOffset: 120, delay: 0.1, pattern: 'ring' },
              { x: p.x + p.w - 80, y: p.y - 20, apexOffset: 120, delay: 0.48, pattern: 'crown' },
              { x: p.x + p.w * 0.5, y: p.y - 30, apexOffset: 135, delay: 0.95, pattern: 'willow' },
            ]
          : [];

    for (const rl of roofLaunchers) {
      this.stadiumFireworks.push({
        space: 'world',
        launchDelay: rl.delay,
        launched: false,
        exploded: false,
        x: rl.x,
        y: rl.y,
        vx: (Math.random() - 0.5) * 24,
        vy: -430,
        targetY: rl.y - rl.apexOffset,
        pattern: rl.pattern,
        primaryColor: rl.pattern === 'willow' ? '#4ade80' : teamCol,
        secondaryColor: '#fde047',
        trail: [],
        sparks: [],
        flashLife: 0,
      });
    }
  }

  private detonateFireworkShell(fw: (typeof this.stadiumFireworks)[number]): void {
    fw.exploded = true;
    fw.flashLife = 0.24;
    this.localFireworkShake = Math.max(this.localFireworkShake, fw.space === 'screen' ? 3.8 : 2.5);

    const addSpark = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      color: string,
      size: number,
      life: number,
      gravity = 92,
      drag = 0.94,
      canSplit = false
    ) => {
      fw.sparks.push({
        x,
        y,
        vx,
        vy,
        life,
        maxLife: life,
        color,
        size,
        gravity,
        drag,
        twinkle: Math.random() * Math.PI * 2,
        canSplit,
      });
    };

    if (fw.pattern === 'crown') {
      // Custom PotatoLiga Crown silhouette + Gold Starburst
      const crownOffsets: [number, number][] = [
        [-14, 6], [-14, -4], [-7, 0], [0, -9], [7, 0], [14, -4], [14, 6],
        [-7, 6], [0, 6], [7, 6],
      ];
      for (const [ox, oy] of crownOffsets) {
        addSpark(fw.x, fw.y, ox * 6.5, oy * 6.5, '#fde047', 4, 1.25, 38, 0.95);
      }
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const sp = i % 2 === 0 ? 155 : 105;
        addSpark(
          fw.x,
          fw.y,
          Math.cos(a) * sp,
          Math.sin(a) * sp,
          i % 3 === 0 ? '#ffffff' : fw.primaryColor,
          i % 2 === 0 ? 4 : 3,
          1.15,
          82,
          0.935
        );
      }
    } else if (fw.pattern === 'willow') {
      // Cascading emerald & gold willow embers
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
        const sp = 75 + Math.random() * 95;
        addSpark(
          fw.x,
          fw.y,
          Math.cos(a) * sp,
          Math.sin(a) * sp - 20,
          i % 2 === 0 ? '#fde047' : '#4ade80',
          i % 3 === 0 ? 4 : 3,
          1.45,
          132,
          0.955
        );
      }
    } else if (fw.pattern === 'crossette') {
      // Central burst + 4 splitting crossette starlets
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        addSpark(fw.x, fw.y, Math.cos(a) * 145, Math.sin(a) * 145, '#ffffff', 5, 0.95, 55, 0.96, true);
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        addSpark(fw.x, fw.y, Math.cos(a) * 85, Math.sin(a) * 85, fw.primaryColor, 3, 0.9, 85, 0.93);
      }
    } else {
      // Concentric double team-color + white/gold ring
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        addSpark(fw.x, fw.y, Math.cos(a) * 148, Math.sin(a) * 148, fw.primaryColor, 4, 1.12, 85, 0.935);
      }
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + 0.22;
        addSpark(fw.x, fw.y, Math.cos(a) * 86, Math.sin(a) * 86, fw.secondaryColor, 3, 1.0, 68, 0.935);
      }
    }
  }

  private updateStadiumFireworks(sim: GameSimulation, _viewW: number, _viewH: number, dt: number): void {
    if (sim.goalSeq !== this.lastGoalSeq) {
      this.lastGoalSeq = sim.goalSeq;
      // Goal fireworks disabled — sound only
    }
    this.localFireworkShake = Math.max(0, this.localFireworkShake - dt * 14);
    if (this.goalFlashTimer > 0) {
      this.goalFlashTimer = Math.max(0, this.goalFlashTimer - dt);
    }
    if (this.stadiumFireworks.length === 0) return;

    const stepMul = dt * 60;
    for (let i = this.stadiumFireworks.length - 1; i >= 0; i--) {
      const fw = this.stadiumFireworks[i];
      if (!fw.launched) {
        fw.launchDelay -= dt;
        if (fw.launchDelay <= 0) {
          fw.launched = true;
        }
        continue;
      }

      if (!fw.exploded) {
        fw.x += fw.vx * dt;
        fw.y += fw.vy * dt;
        fw.vy += 120 * dt;
        fw.trail.push({ x: fw.x, y: fw.y, life: 0.28 });
        if (fw.y <= fw.targetY || fw.vy >= -40) {
          this.detonateFireworkShell(fw);
        }
      }

      if (fw.flashLife > 0) {
        fw.flashLife = Math.max(0, fw.flashLife - dt);
      }

      for (let t = fw.trail.length - 1; t >= 0; t--) {
        fw.trail[t].life -= dt;
        if (fw.trail[t].life <= 0) fw.trail.splice(t, 1);
      }

      const newSubSparks: typeof fw.sparks = [];
      for (let s = fw.sparks.length - 1; s >= 0; s--) {
        const sp = fw.sparks[s];
        const dragPow = Math.pow(sp.drag, stepMul);
        sp.vx *= dragPow;
        sp.vy = sp.vy * dragPow + sp.gravity * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.canSplit && !sp.splitDone && sp.life <= sp.maxLife * 0.56) {
          sp.splitDone = true;
          for (let j = 0; j < 8; j++) {
            const a = (j / 8) * Math.PI * 2;
            newSubSparks.push({
              x: sp.x,
              y: sp.y,
              vx: Math.cos(a) * 78,
              vy: Math.sin(a) * 78,
              life: 0.55,
              maxLife: 0.55,
              color: j % 2 === 0 ? fw.secondaryColor : fw.primaryColor,
              size: 3,
              gravity: 96,
              drag: 0.93,
              twinkle: Math.random() * Math.PI * 2,
            });
          }
        }
        if (sp.life <= 0) {
          fw.sparks.splice(s, 1);
        }
      }
      if (newSubSparks.length > 0) {
        fw.sparks.push(...newSubSparks);
      }

      if (fw.exploded && fw.sparks.length === 0 && fw.trail.length === 0 && fw.flashLife <= 0) {
        this.stadiumFireworks.splice(i, 1);
      }
    }
  }

  private drawStadiumFireworks(
    ctx: CanvasRenderingContext2D,
    space: 'world' | 'screen',
    offsetX: number,
    offsetY: number
  ): void {
    if (this.stadiumFireworks.length === 0) return;
    const nowSec = performance.now() * 0.001;
    ctx.save();
    if (offsetX !== 0 || offsetY !== 0) {
      ctx.translate(Math.round(offsetX), Math.round(offsetY));
    }

    for (const fw of this.stadiumFireworks) {
      if (fw.space !== space || !fw.launched) continue;

      // Rocket ascending trail
      for (const tr of fw.trail) {
        const a = Math.max(0, tr.life / 0.28);
        ctx.globalAlpha = a * 0.85;
        ctx.fillStyle = '#fde047';
        ctx.fillRect(Math.round(tr.x) - 1, Math.round(tr.y) - 1, 3, 3);
      }
      if (!fw.exploded) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(fw.x) - 2, Math.round(fw.y) - 3, 4, 6);
      }

      // Apex glow halo right on detonation
      if (fw.flashLife > 0) {
        const fa = fw.flashLife / 0.24;
        ctx.globalAlpha = fa * 0.42;
        ctx.fillStyle = fw.primaryColor;
        const r = Math.round((1 - fa) * 56 + 14);
        ctx.fillRect(Math.round(fw.x - r), Math.round(fw.y - r), r * 2, r * 2);
        ctx.globalAlpha = fa * 0.85;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(fw.x - 8), Math.round(fw.y - 8), 16, 16);
      }

      // Starburst ember particles with crisp twinkle
      for (const sp of fw.sparks) {
        const ratio = Math.max(0, sp.life / sp.maxLife);
        const blink = ratio < 0.45 && Math.sin(nowSec * 28 + sp.twinkle) < -0.2 ? 0.35 : 1;
        ctx.globalAlpha = ratio * blink;
        const sx = Math.round(sp.x);
        const sy = Math.round(sp.y);
        const sz = sp.size;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(sx - 1, sy - 1, sz + 2, sz + 2);
        ctx.fillStyle = sp.color;
        ctx.fillRect(sx, sy, sz, sz);
        if (sz >= 4 && ratio > 0.5) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx + 1, sy + 1, 2, 2);
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  private drawPitchTurfAndLines(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    goalH: number,
    drawBothGoals: boolean
  ): void {
    const stripeW = 56;
    for (let sx = 0; sx < w; sx += stripeW) {
      const idx = Math.floor(sx / stripeW);
      ctx.fillStyle = idx % 2 === 0 ? '#3c8033' : '#47903b';
      ctx.fillRect(x + sx, y, Math.min(stripeW, w - sx), h);
    }
    // Crisp pixel grass flecks across pitch
    for (let gx = x + 8; gx < x + w - 8; gx += 32) {
      for (let gy = y + 8; gy < y + h - 8; gy += 32) {
        if (tileHash(gx, gy, 9) > 0.6) {
          ctx.fillStyle = '#58a849';
          ctx.fillRect(gx, gy, 4, 2);
          ctx.fillRect(gx + 2, gy - 2, 2, 2);
        }
      }
    }

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
    ctx.fillRect(Math.round(x + w / 2 - 2), y, 4, h);
    drawPixelCircleStroke(ctx, x + w / 2, y + h / 2, Math.round(Math.min(w, h) * 0.14), 2, '#f8fafc');
    ctx.fillRect(Math.round(x + w / 2 - 3), Math.round(y + h / 2 - 3), 6, 6);

    const boxW = Math.round(w * 0.14);
    const boxH = goalH + 90;
    ctx.strokeRect(x, Math.round(y + h / 2 - boxH / 2), boxW, boxH);
    ctx.strokeRect(x + w - boxW, Math.round(y + h / 2 - boxH / 2), boxW, boxH);

    // Pixel Corner Flags
    for (const [fx, fy, col] of [
      [x, y, '#ef4444'],
      [x, y + h, '#ef4444'],
      [x + w, y, '#3b82f6'],
      [x + w, y + h, '#3b82f6'],
    ] as [number, number, string][]) {
      ctx.fillStyle = '#090b10';
      ctx.fillRect(fx - 2, fy - 12, 4, 14);
      ctx.fillStyle = col;
      ctx.fillRect(fx + 2, fy - 12, 8, 6);
    }

    if (drawBothGoals) {
      const gy = Math.round(y + h / 2 - goalH / 2);
      const drawNet = (gx: number, teamCol: string) => {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.fillRect(gx, gy, 36, goalH);
        // Pixel mesh checkerboard inside goal
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        for (let nx = gx + 4; nx < gx + 34; nx += 6) {
          ctx.fillRect(nx, gy + 2, 2, goalH - 4);
        }
        for (let ny = gy + 4; ny < gy + goalH - 2; ny += 6) {
          ctx.fillRect(gx + 2, ny, 32, 2);
        }
        ctx.strokeStyle = teamCol;
        ctx.lineWidth = 4;
        ctx.strokeRect(gx, gy, 36, goalH);
      };
      drawNet(x - 36, '#ef4444');
      drawNet(x + w, '#3b82f6');
    }
  }

  private bakeOneNetPitch(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const w = sim.world.width;
    const h = sim.world.height;
    ctx.fillStyle = '#252c36';
    ctx.fillRect(0, 0, w, h);

    const pad = 48;
    const pw = w - pad * 2;
    const ph = h - pad * 2;
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(pad - 12, pad - 12, pw + 24, ph + 24);

    const stripeH = 56;
    for (let sy = 0; sy < ph; sy += stripeH) {
      const idx = Math.floor(sy / stripeH);
      ctx.fillStyle = idx % 2 === 0 ? '#3c8033' : '#47903b';
      ctx.fillRect(pad, pad + sy, pw, Math.min(stripeH, ph - sy));
    }

    ctx.strokeStyle = 'rgba(248,250,252,0.9)';
    ctx.lineWidth = 4;
    ctx.strokeRect(pad, pad, pw, ph);

    const g = sim.world.oneNetGoal!;
    ctx.strokeRect(g.x - 60, g.y + g.h, g.w + 120, 120);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    for (let nx = g.x + 6; nx < g.x + g.w - 2; nx += 8) {
      ctx.fillRect(nx, g.y + 2, 2, g.h - 4);
    }
    for (let ny = g.y + 6; ny < g.y + g.h - 2; ny += 8) {
      ctx.fillRect(g.x + 2, ny, g.w - 4, 2);
    }
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(g.x, g.y, g.w, g.h);
  }

  private bakeBallTagArena(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const w = sim.world.width;
    const h = sim.world.height;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const pad = 44;
    const pw = w - pad * 2;
    const ph = h - pad * 2;
    for (let x = pad; x < pad + pw; x += 48) {
      for (let y = pad; y < pad + ph; y += 48) {
        ctx.fillStyle = ((Math.floor(x / 48) + Math.floor(y / 48)) & 1) === 0 ? '#1e293b' : '#172033';
        ctx.fillRect(x, y, Math.min(48, pad + pw - x), Math.min(48, pad + ph - y));
      }
    }
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.strokeRect(pad, pad, pw, ph);

    const cx = w / 2;
    const cy = h / 2;
    // Inner Samaka dodge circle
    ctx.save();
    ctx.fillStyle = 'rgba(6, 182, 212, 0.14)';
    ctx.beginPath();
    ctx.arc(cx, cy, 215, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawPixelCircleStroke(ctx, cx, cy, 215, 3, '#06b6d4');
    drawPixelCircleStroke(ctx, cx, cy, 232, 2, 'rgba(239, 68, 68, 0.45)');
  }

  private drawBallTagDynamic(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const bt = sim.ballTag;
    if (!bt) return;
    if (bt.finalShowdown) {
      const pulse = Math.floor(performance.now() / 180) % 2 === 0;
      drawPixelCircleStroke(
        ctx,
        bt.arenaCenter.x,
        bt.arenaCenter.y,
        bt.arenaRadius + 6,
        3,
        pulse ? '#facc15' : '#ef4444'
      );
    }
  }

  private bakePyBasketArena(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const w = sim.world.width;
    const h = sim.world.height;
    const bc = sim.world.basketballCourtBounds ?? { x: 100, y: 100, w: 1200, h: 680 };

    // 1. Dark slate arena bowl + tiered spectator seating stripes
    ctx.fillStyle = '#060c18';
    ctx.fillRect(0, 0, w, h);

    for (let row = 0; row < 4; row++) {
      const pad = 12 + row * 16;
      ctx.fillStyle = row % 2 === 0 ? '#0d1729' : '#122038';
      ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    }

    // Cool court-side cyan/teal LED apron framing the hardwood
    ctx.fillStyle = '#082f49';
    ctx.fillRect(bc.x - 28, bc.y - 28, bc.w + 56, bc.h + 56);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(bc.x - 28, bc.y - 28, bc.w + 56, bc.h + 56);

    // Subtle colored team-side court apron bars
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bc.x - 28, bc.y + 80, 10, bc.h - 160);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(bc.x + bc.w + 18, bc.y + 80, 10, bc.h - 160);

    // 2. Pro Maple Hardwood Floorboards (crisp alternating honey/amber planks)
    const plankW = 36;
    const plankH = 12;
    for (let bx = 0; bx < bc.w; bx += plankW) {
      for (let by = 0; by < bc.h; by += plankH) {
        const checker = ((Math.floor(bx / plankW) * 3 + Math.floor(by / plankH)) & 3);
        ctx.fillStyle =
          checker === 0
            ? '#d98a36'
            : checker === 1
            ? '#cf7f2e'
            : checker === 2
            ? '#c77527'
            : '#e09440';
        ctx.fillRect(bc.x + bx, bc.y + by, Math.min(plankW, bc.w - bx), Math.min(plankH, bc.h - by));
      }
    }
    // Soft glossy centerline reflection band
    ctx.fillStyle = 'rgba(255, 250, 235, 0.08)';
    ctx.fillRect(bc.x, bc.y + bc.h * 0.18, bc.w, bc.h * 0.18);

    const cx = bc.x + bc.w / 2;
    const cy = bc.y + bc.h / 2;
    const keyW = 200;
    const keyH = 216;
    const leftHoopX = bc.x + 42;
    const rightHoopX = bc.x + bc.w - 42;

    // 3. Team-Colored Paint / Key Zones (Red defends left, Blue defends right)
    ctx.fillStyle = 'rgba(220, 38, 38, 0.78)';
    ctx.fillRect(bc.x, cy - keyH / 2, keyW, keyH);
    ctx.fillStyle = 'rgba(37, 99, 235, 0.78)';
    ctx.fillRect(bc.x + bc.w - keyW, cy - keyH / 2, keyW, keyH);

    // Subtle shaded 3-point zone highlight inside arc so +2 vs +3 is crystal clear
    ctx.save();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(leftHoopX, cy, 230, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rightHoopX, cy, 230, Math.PI * 0.52, Math.PI * 1.48);
    ctx.stroke();
    ctx.restore();

    // 4. Crisp White Court Markings
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(bc.x, bc.y, bc.w, bc.h);
    // Half-court line
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 2, bc.y, 4, bc.h);
    // Key boxes & free-throw semicircles
    ctx.strokeRect(bc.x, cy - keyH / 2, keyW, keyH);
    ctx.strokeRect(bc.x + bc.w - keyW, cy - keyH / 2, keyW, keyH);
    ctx.beginPath();
    ctx.arc(bc.x + keyW, cy, 68, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bc.x + bc.w - keyW, cy, 68, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
    // Free-throw lane hash ticks
    for (const dy of [-86, -42, 42, 86]) {
      ctx.fillRect(bc.x + keyW - 72, cy + dy - 2, 10, 4);
      ctx.fillRect(bc.x + bc.w - keyW + 62, cy + dy - 2, 10, 4);
    }

    // Center Jump-Ball Circle & Bold PY-BASKET Emblem
    ctx.fillStyle = '#0b172a';
    ctx.beginPath();
    ctx.arc(cx, cy, 82, 0, Math.PI * 2);
    ctx.fill();
    drawPixelCircleStroke(ctx, cx, cy, 82, 4, '#ffffff');
    drawPixelCircleStroke(ctx, cx, cy, 72, 2, '#f97316');
    ctx.fillStyle = '#fb923c';
    ctx.font = '700 22px "Unbounded", "Thmanyah Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PY', cx, cy - 12);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 12px "Unbounded", "Thmanyah Sans", sans-serif';
    ctx.fillText('BASKET', cx, cy + 14);

    // Subtle +3 labels outside the three-point arcs
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.font = '700 14px "Unbounded", "Thmanyah Sans", sans-serif';
    ctx.fillText('+3', leftHoopX + 266, cy - 155);
    ctx.fillText('+3', rightHoopX - 266, cy - 155);
    ctx.fillText('+2', bc.x + 122, cy - 72);
    ctx.fillText('+2', bc.x + bc.w - 122, cy - 72);

    // 5. Glass Backboards, Steel Stanchions, Orange Rims & Net Mesh
    for (const isLeft of [true, false]) {
      const stanchX = isLeft ? bc.x - 20 : bc.x + bc.w + 4;
      const rimX = isLeft ? leftHoopX : rightHoopX;
      const boardX = isLeft ? bc.x + 16 : bc.x + bc.w - 24;

      // Support base & arm
      ctx.fillStyle = '#050811';
      ctx.fillRect(stanchX, cy - 16, 16, 32);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(stanchX + 3, cy - 12, 10, 24);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(isLeft ? bc.x - 6 : bc.x + bc.w - 16, cy - 5, 24, 10);

      // Clear Glass Backboard with orange shooter's square
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(boardX, cy - 42, 8, 84);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2;
      ctx.strokeRect(boardX, cy - 42, 8, 84);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(boardX + 1, cy - 12, 6, 24);

      // Net lines underneath rim
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.8)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(rimX + Math.cos(ang) * 16, cy + Math.sin(ang) * 16);
        ctx.lineTo(rimX + Math.cos(ang) * 7, cy + Math.sin(ang) * 7);
        ctx.stroke();
      }
      // Heavy Orange Steel Rim
      ctx.strokeStyle = '#090b10';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(rimX, cy, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rimX, cy, 17, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Court Baseline Sign
    ctx.fillStyle = '#070d18';
    ctx.fillRect(cx - 120, bc.y - 46, 240, 24);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 120, bc.y - 46, 240, 24);
    ctx.fillStyle = '#fb923c';
    ctx.font = '700 11px "Unbounded", "Thmanyah Sans", sans-serif';
    ctx.fillText('PY-BASKET · كرة السلة', cx, bc.y - 34);
  }

  private drawPyBasketDynamic(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const bc = sim.world.basketballCourtBounds;
    if (!bc) return;
    const cy = bc.y + bc.h / 2;
    const pulse = (Math.floor(performance.now() / 360) & 1) === 0;
    const ringCol = pulse ? 'rgba(251, 146, 60, 0.55)' : 'rgba(250, 204, 21, 0.25)';
    drawPixelCircleStroke(ctx, bc.x + 42, cy, 22, 2, ringCol);
    drawPixelCircleStroke(ctx, bc.x + bc.w - 42, cy, 22, 2, ringCol);
  }

  private bakeBrainQuizStage(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const w = sim.world.width;
    const h = sim.world.height;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);
    for (let x = 48; x < w - 48; x += 48) {
      for (let y = 48; y < h - 48; y += 48) {
        ctx.fillStyle = ((Math.floor(x / 48) + Math.floor(y / 48)) & 1) === 0 ? '#111827' : '#0f172a';
        ctx.fillRect(x, y, 48, 48);
      }
    }
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, w - 96, h - 96);
    drawPixelCircleStroke(ctx, w / 2, h / 2, 140, 2, 'rgba(234, 179, 8, 0.25)');
  }

  private bakeLogoBattleStudio(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const w = sim.world.width;
    const h = sim.world.height;
    ctx.fillStyle = '#181024';
    ctx.fillRect(0, 0, w, h);
    // Cozy pastel checkered art gallery floor
    for (let x = 48; x < w - 48; x += 48) {
      for (let y = 48; y < h - 48; y += 48) {
        const even = ((Math.floor(x / 48) + Math.floor(y / 48)) & 1) === 0;
        ctx.fillStyle = even ? '#261a38' : '#201530';
        ctx.fillRect(x, y, 48, 48);
      }
    }
    // Paint splatters decorating the studio corners
    const splats = [
      { x: 120, y: 120, c: 'rgba(236,72,153,0.28)', r: 26 },
      { x: w - 140, y: 130, c: 'rgba(56,189,248,0.26)', r: 30 },
      { x: 160, y: h - 130, c: 'rgba(250,204,21,0.24)', r: 24 },
      { x: w - 150, y: h - 120, c: 'rgba(34,197,94,0.24)', r: 28 },
    ];
    for (const sp of splats) {
      drawPixelCircleFill(ctx, sp.x, sp.y, sp.r, sp.c);
    }
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, w - 96, h - 96);
    drawPixelCircleStroke(ctx, w / 2, h / 2, 130, 2, 'rgba(236, 72, 153, 0.3)');
  }

  private drawSportsCityChunked(
    ctx: CanvasRenderingContext2D,
    sim: GameSimulation,
    viewW: number,
    viewH: number
  ): void {
    const CHUNK_W = 640;
    const CHUNK_H = 480;
    const versionKey = `SPORTS_CITY_V1_${FONTS_READY_VERSION}`;
    if (this.sportsCityChunkVersion !== versionKey) {
      for (const c of this.sportsCityChunks.values()) this.releaseCanvas(c);
      this.sportsCityChunks.clear();
      this.sportsCityChunkVersion = versionKey;
    }

    const cols = Math.ceil(sim.world.width / CHUNK_W);
    const rows = Math.ceil(sim.world.height / CHUNK_H);
    const cMin = Math.max(0, Math.floor((this.camera.x - 40) / CHUNK_W));
    const cMax = Math.min(cols - 1, Math.floor((this.camera.x + viewW + 40) / CHUNK_W));
    const rMin = Math.max(0, Math.floor((this.camera.y - 40) / CHUNK_H));
    const rMax = Math.min(rows - 1, Math.floor((this.camera.y + viewH + 40) / CHUNK_H));

    for (let ry = rMin; ry <= rMax; ry++) {
      for (let cx = cMin; cx <= cMax; cx++) {
        const key = `${cx}_${ry}`;
        let chunk = this.sportsCityChunks.get(key);
        if (chunk) {
          this.sportsCityChunks.delete(key);
          this.sportsCityChunks.set(key, chunk);
        } else {
          const cw = Math.min(CHUNK_W, sim.world.width - cx * CHUNK_W);
          const ch = Math.min(CHUNK_H, sim.world.height - ry * CHUNK_H);
          chunk = document.createElement('canvas');
          chunk.width = cw;
          chunk.height = ch;
          const offCtx = chunk.getContext('2d', { alpha: false });
          if (offCtx) {
            offCtx.imageSmoothingEnabled = false;
            offCtx.save();
            offCtx.translate(-cx * CHUNK_W, -ry * CHUNK_H);
            this.bakeSportsCityRegion(offCtx, sim, cx * CHUNK_W, ry * CHUNK_H, cw, ch);
            offCtx.restore();
          }
          this.sportsCityChunks.set(key, chunk);
          // Cap to 18 chunks for smooth low-RAM mobile GPU performance
          if (this.sportsCityChunks.size > 18) {
            const oldestKey = this.sportsCityChunks.keys().next().value;
            if (oldestKey !== undefined) {
              const old = this.sportsCityChunks.get(oldestKey);
              if (old) this.releaseCanvas(old);
              this.sportsCityChunks.delete(oldestKey);
            }
          }
        }
        ctx.drawImage(chunk, cx * CHUNK_W, ry * CHUNK_H);
      }
    }
  }

  private bakeSportsCityRegion(
    ctx: CanvasRenderingContext2D,
    sim: GameSimulation,
    ox: number,
    oy: number,
    rw: number,
    rh: number
  ): void {
    const w = sim.world.width;
    const h = sim.world.height;

    // 1. Lush city park lawn base with subtle checkerboard tiles
    ctx.fillStyle = '#3b6e35';
    ctx.fillRect(ox, oy, rw, rh);
    const startX = Math.floor(ox / 64) * 64;
    const startY = Math.floor(oy / 64) * 64;
    for (let x = startX; x < ox + rw; x += 64) {
      for (let y = startY; y < oy + rh; y += 64) {
        if (((x / 64 + y / 64) & 1) === 0) {
          ctx.fillStyle = '#41783a';
          ctx.fillRect(x, y, 64, 64);
        }
        if (((x * 13 + y * 7) & 31) === 0) {
          ctx.fillStyle = '#4c8c44';
          ctx.fillRect(x + 12, y + 18, 8, 6);
          ctx.fillRect(x + 42, y + 40, 6, 4);
        }
      }
    }

    // 2. Paved City Boulevards, Sidewalks, Center Dashes & Zebra Crosswalks
    const drawHRoad = (ry: number, rhRoad: number) => {
      if (ry + rhRoad + 22 < oy || ry - 22 > oy + rh) return;
      ctx.fillStyle = '#cbd5e1'; // sidewalks
      ctx.fillRect(0, ry - 18, w, rhRoad + 36);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, ry - 18, w, 4);
      ctx.fillRect(0, ry + rhRoad + 14, w, 4);
      ctx.fillStyle = '#334155'; // asphalt
      ctx.fillRect(0, ry, w, rhRoad);
      ctx.fillStyle = '#facc15'; // dashed centerline
      for (let dx = 20; dx < w; dx += 64) {
        ctx.fillRect(dx, ry + rhRoad / 2 - 3, 34, 6);
      }
    };
    const drawVRoad = (rx: number, rwRoad: number) => {
      if (rx + rwRoad + 22 < ox || rx - 22 > ox + rw) return;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(rx - 18, 0, rwRoad + 36, h);
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx, 0, rwRoad, h);
      ctx.fillStyle = '#facc15';
      for (let dy = 20; dy < h; dy += 64) {
        ctx.fillRect(rx + rwRoad / 2 - 3, dy, 6, 34);
      }
    };

    const hRoads: [number, number][] = [
      [540, 120],
      [1350, 130],
      [2190, 120],
    ];
    const vRoads: [number, number][] = [
      [640, 120],
      [1860, 120],
      [3080, 120],
    ];
    for (const [ry, rhRoad] of hRoads) drawHRoad(ry, rhRoad);
    for (const [rx, rwRoad] of vRoads) drawVRoad(rx, rwRoad);

    // Clean intersections with zebra crosswalk stripes
    for (const [ry, rhRoad] of hRoads) {
      for (const [rx, rwRoad] of vRoads) {
        if (rx + rwRoad + 30 < ox || rx - 30 > ox + rw || ry + rhRoad + 30 < oy || ry - 30 > oy + rh) continue;
        ctx.fillStyle = '#334155';
        ctx.fillRect(rx, ry, rwRoad, rhRoad);
        ctx.fillStyle = '#f8fafc';
        for (let i = 10; i < rwRoad - 10; i += 18) {
          ctx.fillRect(rx + i, ry - 14, 10, 12);
          ctx.fillRect(rx + i, ry + rhRoad + 2, 10, 12);
        }
        for (let i = 10; i < rhRoad - 10; i += 18) {
          ctx.fillRect(rx - 14, ry + i, 12, 10);
          ctx.fillRect(rx + rwRoad + 2, ry + i, 12, 10);
        }
      }
    }

    // 3. Central Spawn Plaza stone courtyard at (1920, 1415)
    if (1920 + 210 >= ox && 1920 - 210 <= ox + rw && 1415 + 160 >= oy && 1415 - 160 <= oy + rh) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(1776, 1280, 288, 270);
      ctx.fillStyle = '#d6d3d1';
      ctx.fillRect(1784, 1288, 272, 254);
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(1796, 1300, 248, 230);
    }

    // 4. All 9 Varied Football Pitches (grass, street, hara, walled)
    for (const cp of CITY_PITCHES) {
      if (cp.x + cp.width + 80 < ox || cp.x - 80 > ox + rw || cp.y + cp.height + 90 < oy || cp.y - 90 > oy + rh) {
        continue;
      }
      // Concrete/wooden apron border
      ctx.fillStyle = cp.surface === 'street' ? '#1e293b' : cp.surface === 'hara' ? '#92400e' : '#0f172a';
      ctx.fillRect(cp.x - 16, cp.y - 16, cp.width + 32, cp.height + 32);

      if (cp.surface === 'grass') {
        this.drawPitchTurfAndLines(ctx, cp.x, cp.y, cp.width, cp.height, cp.goalH, true);
      } else if (cp.surface === 'street') {
        // Street asphalt court with chalk-yellow markings & concrete curb
        ctx.fillStyle = '#334155';
        ctx.fillRect(cp.x, cp.y, cp.width, cp.height);
        for (let sx = cp.x; sx < cp.x + cp.width; sx += 48) {
          ctx.fillStyle = ((sx - cp.x) / 48) % 2 === 0 ? '#3f4b5e' : '#334155';
          ctx.fillRect(sx, cp.y, 48, cp.height);
        }
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 4;
        ctx.strokeRect(cp.x + 2, cp.y + 2, cp.width - 4, cp.height - 4);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(cp.x + cp.width / 2 - 2, cp.y, 4, cp.height);
        drawPixelCircleStroke(ctx, cp.x + cp.width / 2, cp.y + cp.height / 2, Math.min(48, cp.height * 0.2), 2, '#facc15');
        // Penalty boxes
        const boxW = Math.min(72, cp.width * 0.16);
        const boxH = Math.min(150, cp.height * 0.56);
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 3;
        ctx.strokeRect(cp.x, cp.y + (cp.height - boxH) / 2, boxW, boxH);
        ctx.strokeRect(cp.x + cp.width - boxW, cp.y + (cp.height - boxH) / 2, boxW, boxH);
        // Street goal frames
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(cp.x - 14, cp.y + (cp.height - cp.goalH) / 2, 14, cp.goalH);
        ctx.fillRect(cp.x + cp.width, cp.y + (cp.height - cp.goalH) / 2, 14, cp.goalH);
      } else if (cp.surface === 'hara') {
        // Warm sandy dusty neighborhood pitch with chalk lines
        ctx.fillStyle = '#d4a373';
        ctx.fillRect(cp.x, cp.y, cp.width, cp.height);
        for (let sx = cp.x; sx < cp.x + cp.width; sx += 32) {
          for (let sy = cp.y; sy < cp.y + cp.height; sy += 32) {
            if (((sx * 7 + sy * 13) & 15) === 0) {
              ctx.fillStyle = '#c58f59';
              ctx.fillRect(sx + 6, sy + 10, 12, 8);
            }
          }
        }
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 3;
        ctx.strokeRect(cp.x + 2, cp.y + 2, cp.width - 4, cp.height - 4);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(cp.x + cp.width / 2 - 2, cp.y, 4, cp.height);
        drawPixelCircleStroke(ctx, cp.x + cp.width / 2, cp.y + cp.height / 2, Math.min(44, cp.height * 0.2), 2, '#fef3c7');
        // Classic tire / metal Hara goalposts
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cp.x - 12, cp.y + (cp.height - cp.goalH) / 2, 12, 12);
        ctx.fillRect(cp.x - 12, cp.y + (cp.height + cp.goalH) / 2 - 12, 12, 12);
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(cp.x + cp.width, cp.y + (cp.height - cp.goalH) / 2, 12, 12);
        ctx.fillRect(cp.x + cp.width, cp.y + (cp.height + cp.goalH) / 2 - 12, 12, 12);
      } else {
        // Walled indoor futsal blue/teal court
        for (let sx = cp.x; sx < cp.x + cp.width; sx += 40) {
          const idx = Math.floor((sx - cp.x) / 40);
          ctx.fillStyle = idx % 2 === 0 ? '#0284c7' : '#0369a1';
          ctx.fillRect(sx, cp.y, Math.min(40, cp.x + cp.width - sx), cp.height);
        }
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 4;
        ctx.strokeRect(cp.x + 2, cp.y + 2, cp.width - 4, cp.height - 4);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(cp.x + cp.width / 2 - 2, cp.y, 4, cp.height);
        drawPixelCircleStroke(ctx, cp.x + cp.width / 2, cp.y + cp.height / 2, Math.min(42, cp.height * 0.2), 2, '#f8fafc');
        // Goal boxes
        ctx.fillStyle = '#facc15';
        ctx.fillRect(cp.x - 14, cp.y + (cp.height - cp.goalH) / 2, 14, cp.goalH);
        ctx.fillRect(cp.x + cp.width, cp.y + (cp.height - cp.goalH) / 2, 14, cp.goalH);
      }

      // Draw sturdy walled cage perimeter with entry gates
      if (cp.walled) {
        const t = 10;
        const gateW = 76;
        const sideW = Math.max(24, (cp.width - gateW) / 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(cp.x - t, cp.y - t, sideW + t, t);
        ctx.fillRect(cp.x + sideW + gateW, cp.y - t, sideW + t, t);
        ctx.fillRect(cp.x - t, cp.y + cp.height, sideW + t, t);
        ctx.fillRect(cp.x + sideW + gateW, cp.y + cp.height, sideW + t, t);
        // Orange top trim accent on walls
        ctx.fillStyle = '#f97316';
        ctx.fillRect(cp.x - t, cp.y - t, sideW + t, 3);
        ctx.fillRect(cp.x + sideW + gateW, cp.y - t, sideW + t, 3);
        ctx.fillRect(cp.x - t, cp.y + cp.height + t - 3, sideW + t, 3);
        ctx.fillRect(cp.x + sideW + gateW, cp.y + cp.height + t - 3, sideW + t, 3);
      }
    }

    // 5. All 8 Interactive City Buildings (shops, bank, tower, sports centers, souq)
    for (const b of CITY_BUILDINGS) {
      if (b.x + b.w + 40 < ox || b.x - 40 > ox + rw || b.y + b.h + 40 < oy || b.y - 40 > oy + rh) continue;
      // Drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(b.x + 12, b.y + 14, b.w, b.h);
      // Outer dark frame
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
      // Roof deck
      ctx.fillStyle = b.roofColor;
      ctx.fillRect(b.x, b.y, b.w, b.h - 54);
      // Roof skylight/AC details for rich city look
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(b.x + 18, b.y + 16, b.w - 36, 18);
      if (b.kind === 'tower') {
        // Glass skyscraper stepped roof deck + helipad H
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(b.x + 30, b.y + 26, b.w - 60, b.h - 110);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.strokeRect(b.x + 30, b.y + 26, b.w - 60, b.h - 110);
        ctx.fillStyle = '#facc15';
        ctx.font = '700 32px "Unbounded", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('H', b.x + b.w / 2, b.y + (b.h - 54) / 2);
      } else {
        ctx.fillStyle = 'rgba(15,23,42,0.35)';
        ctx.fillRect(b.x + b.w - 76, b.y + 48, 48, 34);
        ctx.fillRect(b.x + 28, b.y + 48, 48, 34);
      }
      // Front storefront wall
      ctx.fillStyle = b.wallColor;
      ctx.fillRect(b.x, b.y + b.h - 54, b.w, 54);
      // Striped shop awning
      for (let ax = b.x; ax < b.x + b.w; ax += 28) {
        ctx.fillStyle = Math.floor((ax - b.x) / 28) % 2 === 0 ? b.awningColor : '#ffffff';
        ctx.fillRect(ax, b.y + b.h - 56, Math.min(28, b.x + b.w - ax), 14);
      }
      // Storefront windows & door
      const doorX = b.x + b.w / 2 - 22;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(doorX, b.y + b.h - 36, 44, 36);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(doorX + 4, b.y + b.h - 32, 16, 28);
      ctx.fillRect(doorX + 24, b.y + b.h - 32, 16, 28);
      if (b.w >= 260) {
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(b.x + 22, b.y + b.h - 34, 62, 22);
        ctx.fillRect(b.x + b.w - 84, b.y + b.h - 34, 62, 22);
      }
      // Crisp Arabic storefront sign banner
      const signW = Math.min(b.w - 24, 290);
      const signX = b.x + (b.w - signW) / 2;
      const signY = b.y + b.h - 86;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(signX - 3, signY - 3, signW + 6, 30);
      ctx.fillStyle = b.signColor;
      ctx.fillRect(signX, signY, signW, 24);
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 12px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.nameAr, b.x + b.w / 2, signY + 12);
    }

    // 6. Parked City Cars along boulevards
    for (const car of CITY_CARS) {
      if (car.x + car.w + 20 < ox || car.x - 20 > ox + rw || car.y + car.h + 20 < oy || car.y - 20 > oy + rh) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(car.x + 4, car.y + 5, car.w, car.h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(car.x - 2, car.y - 2, car.w + 4, car.h + 4);
      ctx.fillStyle = car.color;
      ctx.fillRect(car.x, car.y, car.w, car.h);
      ctx.fillStyle = '#bae6fd';
      if (car.horizontal) {
        ctx.fillRect(car.x + 14, car.y + 5, car.w - 28, car.h - 10);
      } else {
        ctx.fillRect(car.x + 5, car.y + 14, car.w - 10, car.h - 28);
      }
    }

    // 7. Decorative City Trees
    for (const tr of CITY_TREES) {
      if (tr.x + 45 < ox || tr.x - 45 > ox + rw || tr.y + 45 < oy || tr.y - 45 > oy + rh) continue;
      const r = Math.round(24 * tr.size);
      drawPixelCircleFill(ctx, tr.x + 5, tr.y + 8, r, 'rgba(0,0,0,0.26)');
      ctx.fillStyle = '#78350f';
      ctx.fillRect(tr.x - 5, tr.y, 10, r - 2);
      drawPixelCircleFill(ctx, tr.x, tr.y - 8, r, '#166534');
      drawPixelCircleFill(ctx, tr.x - 4, tr.y - 12, Math.round(r * 0.72), '#22c55e');
      drawPixelCircleFill(ctx, tr.x - 8, tr.y - 15, Math.round(r * 0.35), '#4ade80');
    }

    // Outer boundary curb
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 10;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  }

  private drawOpenWorldScoreboards(
    ctx: CanvasRenderingContext2D,
    sim: GameSimulation,
    viewW: number,
    viewH: number
  ): void {
    const pulse = (Math.floor(performance.now() / 360) & 1) === 0;
    for (const st of sim.stadiums) {
      if (
        st.x + st.width + 80 < this.camera.x ||
        st.x - 80 > this.camera.x + viewW ||
        st.y + st.height + 80 < this.camera.y ||
        st.y - 110 > this.camera.y + viewH
      ) {
        continue;
      }
      if (st.index === sim.activeStadiumIndex) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4;
        ctx.strokeRect(st.x - 16, st.y - 16, st.width + 32, st.height + 32);
      }

      // Draw Red & Blue Team Selection Pads outside each pitch
      const cp = CITY_PITCHES[st.index];
      if (cp) {
        const pads: { r: typeof cp.redPad; bg: string; activeBg: string; label: string; team: 'red' | 'blue' }[] = [
          { r: cp.redPad, bg: '#991b1b', activeBg: '#ef4444', label: 'أحمر', team: 'red' },
          { r: cp.bluePad, bg: '#1e3a8a', activeBg: '#3b82f6', label: 'أزرق', team: 'blue' },
        ];
        for (const pad of pads) {
          ctx.fillStyle = '#090b10';
          ctx.fillRect(pad.r.x - 3, pad.r.y - 3, pad.r.w + 6, pad.r.h + 6);
          ctx.fillStyle = pulse ? pad.activeBg : pad.bg;
          ctx.fillRect(pad.r.x, pad.r.y, pad.r.w, pad.r.h);
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 2;
          ctx.strokeRect(pad.r.x + 2, pad.r.y + 2, pad.r.w - 4, pad.r.h - 4);
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pad.label, pad.r.x + pad.r.w / 2, pad.r.y + pad.r.h / 2);
        }
      }

      const title = `${st.nameAr || `#${st.index + 1}`} · ${st.formatLabel || ''}  |  ${st.redScore} - ${st.blueScore}`;
      ctx.font = '700 11px "Unbounded", "Thmanyah Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#090b10';
      ctx.fillText(title, st.x + st.width / 2 + 1, st.y - 74);
      ctx.fillStyle = '#fde047';
      ctx.fillText(title, st.x + st.width / 2, st.y - 75);
    }
  }

  private drawSportsCityDynamic(
    ctx: CanvasRenderingContext2D,
    sim: GameSimulation,
    viewW: number,
    viewH: number
  ): void {
    const human = sim.getHuman();
    const t = performance.now() * 0.001;

    // Animated Central Plaza Fountain at (1920, 1295)
    if (1920 + 60 >= this.camera.x && 1920 - 60 <= this.camera.x + viewW && 1295 + 60 >= this.camera.y && 1295 - 60 <= this.camera.y + viewH) {
      drawPixelCircleFill(ctx, 1920, 1295, 34, '#334155');
      drawPixelCircleFill(ctx, 1920, 1295, 28, '#0284c7');
      drawPixelCircleStroke(ctx, 1920, 1295, 10 + ((t * 14) % 16), 2, 'rgba(224,242,254,0.85)');
      drawPixelCircleFill(ctx, 1920, 1295, 6, '#e0f2fe');
    }

    // Talkable City NPCs with crisp pixel sprites, hats, name badges & [E] talk prompt
    for (const cn of CITY_NPCS) {
      if (
        cn.x + 80 < this.camera.x ||
        cn.x - 80 > this.camera.x + viewW ||
        cn.y + 80 < this.camera.y ||
        cn.y - 90 > this.camera.y + viewH
      ) {
        continue;
      }
      const near = Boolean(human && Math.hypot(human.x - cn.x, human.y - cn.y) < 88);
      // Drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(Math.round(cn.x - 12), Math.round(cn.y + 12), 24, 7);
      // Body & head (pixel art style)
      const px = Math.round(cn.x);
      const py = Math.round(cn.y);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(px - 11, py - 14, 22, 28);
      ctx.fillStyle = cn.color;
      ctx.fillRect(px - 9, py - 2, 18, 14);
      ctx.fillStyle = cn.skinColor;
      ctx.fillRect(px - 8, py - 12, 16, 12);
      // Hat
      ctx.fillStyle = cn.hatColor;
      ctx.fillRect(px - 10, py - 16, 20, 6);
      // Eyes
      ctx.fillStyle = '#090b10';
      ctx.fillRect(px - 5, py - 7, 3, 3);
      ctx.fillRect(px + 2, py - 7, 3, 3);

      // Overhead name badge
      ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
      const label = `${cn.nameAr} · ${cn.roleAr}`;
      const lw = Math.min(200, ctx.measureText(label).width + 14);
      ctx.fillStyle = 'rgba(9,11,16,0.9)';
      ctx.fillRect(px - lw / 2, py - 42, lw, 19);
      ctx.strokeStyle = near ? '#facc15' : cn.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(px - lw / 2, py - 42, lw, 19);
      ctx.fillStyle = near ? '#fde047' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px, py - 32.5);

      if (near) {
        const bounce = Math.sin(t * 6) * 2;
        ctx.fillStyle = '#facc15';
        ctx.fillRect(px - 34, py + 18 + bounce, 68, 17);
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = 2;
        ctx.strokeRect(px - 34, py + 18 + bounce, 68, 17);
        ctx.fillStyle = '#090b10';
        ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.fillText('[E] تكلّم', px, py + 26.5 + bounce);
      }
    }
  }

  private drawVoidWorld(
    ctx: CanvasRenderingContext2D,
    sim: GameSimulation,
    viewW: number,
    viewH: number
  ): void {
    const cacheKey = `VOID_BLK_${sim.mode}_${sim.blocksVersion}`;
    if (this.voidCacheKey && this.voidCacheKey !== cacheKey) {
      this.cache.delete(this.voidCacheKey);
    }
    this.voidCacheKey = cacheKey;
    const blocksLayer = this.getOrBuildCache(cacheKey, sim.world.width, sim.world.height, (c) => {
      for (const blk of sim.blocks.values()) {
        c.drawImage(this.getBlockTile(blk.kind), blk.gx * TILE_SIZE, blk.gy * TILE_SIZE);
      }
    });
    this.drawBlitSlice(ctx, blocksLayer, viewW, viewH);

    if (sim.world.bridgePortals) {
      const portals: { p: { x: number; y: number; r: number }; col: string }[] = [
        { p: sim.world.bridgePortals.red, col: '#ef4444' },
        { p: sim.world.bridgePortals.blue, col: '#3b82f6' },
      ];
      const pulse = Math.floor(performance.now() / 180) % 2 === 0;
      for (const item of portals) {
        const px = Math.round(item.p.x - item.p.r);
        const py = Math.round(item.p.y - item.p.r);
        const sz = Math.round(item.p.r * 2);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(px - 2, py - 2, sz + 4, sz + 4);
        ctx.fillStyle = item.col;
        ctx.fillRect(px, py, sz, sz);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(px + 6, py + 6, sz - 12, sz - 12);
        ctx.fillStyle = pulse ? '#38bdf8' : '#a855f7';
        ctx.fillRect(px + 10, py + 10, sz - 20, sz - 20);
      }
    }

    for (const bed of sim.beds) {
      if (!bed.alive) continue;
      const bx = bed.gx * TILE_SIZE;
      const by = bed.gy * TILE_SIZE;
      ctx.fillStyle = '#090b10';
      ctx.fillRect(bx, by, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#5c391c';
      ctx.fillRect(bx + 2, by + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx + 4, by + 4, TILE_SIZE - 8, 8);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(bx + 6, by + 10, TILE_SIZE - 12, 2);
      ctx.fillStyle = bed.color;
      ctx.fillRect(bx + 4, by + 12, TILE_SIZE - 8, TILE_SIZE - 16);
      ctx.fillStyle = shiftHex(bed.color, -32);
      ctx.fillRect(bx + 4, by + TILE_SIZE - 6, TILE_SIZE - 8, 2);
    }

    const genPulse = Math.floor(performance.now() / 260) % 2 === 0;
    for (const gen of sim.generators) {
      const gx = Math.round(gen.x - 12);
      const gy = Math.round(gen.y - 12);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(gx, gy, 24, 24);
      ctx.fillStyle = '#475569';
      ctx.fillRect(gx + 2, gy + 2, 20, 20);
      const coreCol =
        gen.kind === 'diamond' ? '#38bdf8' : gen.kind === 'gold' ? '#facc15' : '#e2e8f0';
      ctx.fillStyle = genPulse ? shiftHex(coreCol, 22) : coreCol;
      ctx.fillRect(gx + 6, gy + 6, 12, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx + 8, gy + 8, 4, 4);
      if (gen.stored > 0) {
        ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#090b10';
        ctx.fillText(String(gen.stored), gen.x + 1, gen.y - 15);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(String(gen.stored), gen.x, gen.y - 16);
      }
    }

    const human = sim.getHuman();
    if (sim.world.shopPositions) {
      for (const sp of sim.world.shopPositions) {
        ctx.fillStyle = '#090b10';
        ctx.fillRect(sp.x - 18, sp.y - 18, 36, 36);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(sp.x - 16, sp.y - 16, 32, 32);
        drawCharacter(ctx, sp.x, sp.y, Math.PI / 2, '#92400e', '#dfb48c', 0, 'SHOP', {
          scale: 0.85,
          hideNumber: true,
        });
        if (human && human.alive && Math.hypot(human.x - sp.x, human.y - sp.y) < 72) {
          ctx.fillStyle = '#090b10';
          ctx.fillRect(Math.round(sp.x - 26), Math.round(sp.y + 18), 52, 14);
          ctx.fillStyle = '#fde047';
          ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('[E] SHOP', Math.round(sp.x), Math.round(sp.y + 25));
        }
      }
    }

    for (const ch of sim.chests) {
      const cx = Math.round(ch.x - 12);
      const cy = Math.round(ch.y - 12);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(cx, cy, 24, 24);
      ctx.fillStyle = ch.opened ? '#4b3621' : '#9c662e';
      ctx.fillRect(cx + 2, cy + 2, 20, 20);
      ctx.fillStyle = '#2d1c0c';
      ctx.fillRect(cx + 2, cy + 10, 20, 2);
      ctx.fillStyle = ch.isMid ? '#38bdf8' : '#facc15';
      if (!ch.opened) {
        ctx.fillRect(cx + 9, cy + 8, 6, 6);
        if (human && human.alive && Math.hypot(human.x - ch.x, human.y - ch.y) < 58) {
          ctx.fillStyle = '#090b10';
          ctx.fillRect(Math.round(ch.x - 13), cy - 16, 26, 13);
          ctx.fillStyle = '#fde047';
          ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('[E]', Math.round(ch.x), cy - 9);
        }
      }
    }
  }

  private bakeWaitingDiamond(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const cx = w / 2;
    const cy = h / 2;
    const tile = TILE_SIZE;
    const woodSprite = this.getBlockTile('wood');

    for (let dx = -7; dx <= 7; dx++) {
      for (let dy = -7; dy <= 7; dy++) {
        const manhattan = Math.abs(dx) + Math.abs(dy);
        if (manhattan > 7) continue;

        const px = Math.round(cx + dx * tile - tile / 2);
        const py = Math.round(cy + dy * tile - tile / 2);

        if (manhattan >= 6) {
          ctx.drawImage(woodSprite, px, py);
        } else if (manhattan === 5) {
          const isPillar = dx === 0 || dy === 0 || Math.abs(dx) === 3 || Math.abs(dy) === 3;
          if (isPillar) {
            ctx.fillStyle = '#3f2814';
            ctx.fillRect(px, py, tile, tile);
            ctx.fillStyle = '#9c7144';
            ctx.fillRect(px + 4, py + 4, tile - 8, tile - 8);
            ctx.fillStyle = '#c4965d';
            ctx.fillRect(px + 8, py + 8, tile - 16, tile - 16);
          } else {
            ctx.drawImage(woodSprite, px, py);
          }
        } else {
          const isCrossBeam = dx === 0 || dy === 0;
          if (isCrossBeam) {
            ctx.fillStyle = '#5e3f23';
            ctx.fillRect(px, py, tile, tile);
            ctx.fillStyle = '#8b6239';
            ctx.fillRect(px + 4, py + 4, tile - 8, tile - 8);
            ctx.fillStyle = '#a4764c';
            ctx.fillRect(px + 6, py + 6, tile - 12, 4);
          } else {
            // Crisp pixel-art translucent glass pane
            ctx.fillStyle = 'rgba(42, 63, 88, 0.65)';
            ctx.fillRect(px, py, tile, tile);
            ctx.fillStyle = 'rgba(148, 178, 214, 0.72)';
            ctx.fillRect(px, py, tile, 2);
            ctx.fillRect(px, py, 2, tile);
            ctx.fillStyle = 'rgba(226, 238, 255, 0.55)';
            ctx.fillRect(px + 6, py + 6, 4, 2);
            ctx.fillRect(px + 4, py + 8, 4, 2);
          }
        }
      }
    }
  }

  private bakeRocketGhalabaArena(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const w = sim.world.width;
    const h = sim.world.height;
    const p = sim.world.pitchBounds!;
    // Dark industrial neon-stadium outer surround
    ctx.fillStyle = '#090e1a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111b2e';
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 32) {
        if ((x + y) % 64 === 0) ctx.fillRect(x, y, 30, 30);
      }
    }
    // Outer wall bevel
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(p.x - 16, p.y - 16, p.w + 32, p.h + 32);
    // Metallic night-turf pitch stripes
    const stripes = 12;
    const sw = p.w / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#113a36' : '#0f312e';
      ctx.fillRect(p.x + i * sw, p.y, sw + 1, p.h);
    }
    // Subtle corner chamfer bumpers matching ball physics
    const ch = 68;
    ctx.fillStyle = '#334155';
    const corners: [number, number, number, number][] = [
      [p.x, p.y, 1, 1],
      [p.x + p.w, p.y, -1, 1],
      [p.x, p.y + p.h, 1, -1],
      [p.x + p.w, p.y + p.h, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + sx * ch, cy);
      ctx.lineTo(cx, cy + sy * ch);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + sx * ch, cy);
      ctx.lineTo(cx, cy + sy * ch);
      ctx.stroke();
    }
    // Glowing pitch lines
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 4;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    ctx.beginPath();
    ctx.moveTo(p.x + p.w / 2, p.y);
    ctx.lineTo(p.x + p.w / 2, p.y + p.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 92, 0, Math.PI * 2);
    ctx.stroke();
    // Goal pockets (Red defends left, Blue defends right)
    const gTop = p.y + p.h / 2 - p.goalH / 2;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
    ctx.fillRect(p.x - 56, gTop, 56, p.goalH);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 6;
    ctx.strokeRect(p.x - 56, gTop, 56, p.goalH);
    ctx.fillStyle = 'rgba(59, 130, 246, 0.25)';
    ctx.fillRect(p.x + p.w, gTop, 56, p.goalH);
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 6;
    ctx.strokeRect(p.x + p.w, gTop, 56, p.goalH);
    // Goal boxes
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(p.x, p.y + p.h / 2 - 140, 130, 280);
    ctx.strokeRect(p.x + p.w - 130, p.y + p.h / 2 - 140, 130, 280);
  }

  private drawRocketGhalabaDynamic(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const pads = sim.rocketState?.boostPads;
    if (!pads) return;
    const pulse = 0.72 + Math.sin(performance.now() * 0.0055) * 0.28;
    for (const pad of pads) {
      ctx.save();
      ctx.translate(Math.round(pad.x), Math.round(pad.y));
      // Base socket
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      if (pad.active) {
        ctx.fillStyle = `rgba(250, 204, 21, ${0.28 * pulse})`;
        ctx.beginPath();
        ctx.arc(0, 0, 25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-4, -4, 8, 8);
      } else {
        const pct = Math.max(0, Math.min(1, 1 - pad.respawnTimer / 8));
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, 0, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private bakeAhlamAlAsrArena(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const w = sim.world.width;
    const h = sim.world.height;
    // Surreal fever-dream twilight sunset sky-floor checkerboard
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#2e1065');
    grad.addColorStop(0.5, '#701a75');
    grad.addColorStop(1, '#9a3412');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const tile = 48;
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        if (((x / tile + y / tile) & 1) === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.045)';
          ctx.fillRect(x, y, tile - 2, tile - 2);
        }
      }
    }
    // Dreamy outer border
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    // Soft center dream ring
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 130, 0, Math.PI * 2);
    ctx.stroke();

    // Floating pastel cover blocks from solidRects
    const solids = sim.world.solidRects || [];
    for (let i = 0; i < solids.length; i++) {
      const r = solids[i];
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(r.x + 6, r.y + 8, r.w, r.h);
      ctx.fillStyle = i === 0 ? '#f59e0b' : i % 2 === 0 ? '#38bdf8' : '#f43f5e';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, 8);
      ctx.strokeStyle = '#090b10';
      ctx.lineWidth = 4;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
  }

  private bakeShroomRushArena(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const w = sim.world.width;
    const h = sim.world.height;
    for (let x = 0; x < w; x += TILE_SIZE) {
      for (let y = 0; y < h; y += TILE_SIZE) {
        const tx = x / TILE_SIZE;
        const ty = y / TILE_SIZE;
        const alt = ((tx + ty) & 1) === 0;
        ctx.fillStyle = alt ? '#2d5a34' : '#356a3c';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        if (tileHash(tx, ty, 7) > 0.78) {
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(x + 12, y + 14, 3, 3);
        }
      }
    }
    drawPixelCircleStroke(ctx, w / 2, h / 2, 130, 4, 'rgba(253, 224, 71, 0.35)');
    ctx.fillStyle = '#3f220f';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillRect(0, h - 24, w, 24);
    ctx.fillRect(0, 0, 24, h);
    ctx.fillRect(w - 24, 0, 24, h);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(8, 8, w - 16, 12);
    ctx.fillRect(8, h - 20, w - 16, 12);
    ctx.fillRect(8, 8, 12, h - 16);
    ctx.fillRect(w - 20, 8, 12, h - 16);

    for (const r of sim.world.solidRects || []) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(r.x + 4, r.y + 8, r.w, r.h);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(r.x + 12, r.y + 14, 12, 10);
      ctx.fillRect(r.x + r.w - 24, r.y + r.h - 24, 10, 10);
    }
  }

  private drawShroomRushDynamic(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const items = sim.shroomRushState?.items;
    if (!items) return;
    const tSec = performance.now() * 0.001;
    for (const it of items) {
      const bob = Math.round(Math.sin(tSec * 4 + it.bobPhase) * 3);
      const x = Math.round(it.x);
      const y = Math.round(it.y) + bob;
      const cap =
        it.kind === 'gold'
          ? '#facc15'
          : it.kind === 'blue'
            ? '#38bdf8'
            : it.kind === 'poison'
              ? '#a855f7'
              : '#ef4444';
      const spot =
        it.kind === 'poison' ? '#e9d5ff' : it.kind === 'gold' ? '#fffbeb' : '#ffffff';

      // Soft ground glow aura
      ctx.fillStyle =
        it.kind === 'gold'
          ? 'rgba(250, 204, 21, 0.28)'
          : it.kind === 'blue'
            ? 'rgba(56, 189, 248, 0.24)'
            : it.kind === 'poison'
              ? 'rgba(168, 85, 247, 0.24)'
              : 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.arc(x, Math.round(it.y) + 8, it.kind === 'gold' ? 17 : 13, 0, Math.PI * 2);
      ctx.fill();

      // Stalk
      ctx.fillStyle = '#090b10';
      ctx.fillRect(x - 6, y + 1, 12, 10);
      ctx.fillStyle = '#f5ebd6';
      ctx.fillRect(x - 4, y + 1, 8, 8);
      // Cap
      ctx.fillStyle = '#090b10';
      ctx.fillRect(x - 12, y - 9, 24, 12);
      ctx.fillRect(x - 9, y - 13, 18, 5);
      ctx.fillStyle = cap;
      ctx.fillRect(x - 10, y - 7, 20, 8);
      ctx.fillRect(x - 7, y - 11, 14, 5);
      // Spots
      ctx.fillStyle = spot;
      ctx.fillRect(x - 6, y - 7, 4, 4);
      ctx.fillRect(x + 3, y - 6, 4, 3);
      if (it.kind === 'gold') {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x - 1, y - 17, 2, 3);
      }
    }
  }

  private bakeHotPotatoArena(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const w = sim.world.width;
    const h = sim.world.height;
    for (let x = 0; x < w; x += TILE_SIZE) {
      for (let y = 0; y < h; y += TILE_SIZE) {
        const alt = (((x / TILE_SIZE) + (y / TILE_SIZE)) & 1) === 0;
        ctx.fillStyle = alt ? '#7c3f23' : '#6f381f';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(255,237,213,0.06)';
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, 2);
      }
    }
    drawPixelCircleStroke(ctx, w / 2, h / 2, 180, 4, 'rgba(251, 146, 60, 0.35)');
    ctx.fillStyle = '#2a120a';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillRect(0, h - 24, w, 24);
    ctx.fillRect(0, 0, 24, h);
    ctx.fillRect(w - 24, 0, 24, h);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(6, 6, w - 12, 10);
    ctx.fillRect(6, h - 16, w - 12, 10);
    ctx.fillRect(6, 6, 10, h - 12);
    ctx.fillRect(w - 16, 6, 10, h - 12);

    for (const r of sim.world.solidRects || []) {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(r.x + 5, r.y + 7, r.w, r.h);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
      ctx.fillStyle = '#4a2511';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 10);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(r.x + 8, r.y + 8, 8, 6);
    }
  }

  private drawHotPotatoDynamic(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const st = sim.hotPotatoState;
    if (!st || !st.carrierId) return;
    const carrier = sim.players.find((p) => p.id === st.carrierId && p.alive);
    if (!carrier) return;
    const urgency = 1 - Math.max(0, Math.min(1, st.fuseLeft / Math.max(1, st.fuseMax)));
    const pulse = 0.55 + Math.abs(Math.sin(performance.now() * (0.006 + urgency * 0.018))) * 0.45;
    ctx.save();
    ctx.strokeStyle = `rgba(239, 68, 68, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(Math.round(carrier.x), Math.round(carrier.y), 28 + urgency * 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(249, 115, 22, ${(0.18 * pulse).toFixed(2)})`;
    ctx.fill();
    ctx.restore();
  }

  private drawHotPotatoOverlay(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
    const st = sim.hotPotatoState;
    if (!st) return;
    if (st.carrierId) {
      const carrier = sim.players.find((p) => p.id === st.carrierId && p.alive);
      if (carrier) {
        const bx = Math.round(carrier.x);
        const by = Math.round(carrier.y) - 42 + Math.round(Math.sin(performance.now() * 0.012) * 3);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(bx - 12, by - 9, 24, 18);
        ctx.fillStyle = st.fuseLeft < 3 ? '#ef4444' : '#d97706';
        ctx.fillRect(bx - 10, by - 7, 20, 14);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(bx - 2, by - 14, 4, 6);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(bx - 1, by - 12, 2, 3);
        ctx.font = '800 12px "Unbounded", "Thmanyah Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.fillText(Math.ceil(st.fuseLeft).toString(), bx, by + 4);
      }
    }
    if (st.explosion) {
      const prog = 1 - st.explosion.timer / Math.max(0.01, st.explosion.maxTimer);
      const rad = 28 + prog * 180;
      const alpha = Math.max(0, 1 - prog);
      ctx.save();
      ctx.strokeStyle = `rgba(250, 204, 21, ${alpha.toFixed(2)})`;
      ctx.lineWidth = Math.max(2, 18 * alpha);
      ctx.beginPath();
      ctx.arc(Math.round(st.explosion.x), Math.round(st.explosion.y), rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(239, 68, 68, ${(alpha * 0.45).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(Math.round(st.explosion.x), Math.round(st.explosion.y), rad * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawPixelCircleFill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(Math.round(cx), Math.round(cy), radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw a stepped pixel-art circle outline on a P=2 grid */
function drawPixelCircleStroke(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  pixelSize: number,
  color: string
): void {
  ctx.fillStyle = color;
  const r = Math.round(radius / pixelSize);
  let x = r;
  let y = 0;
  let err = 1 - x;
  const plot = (px: number, py: number) => {
    ctx.fillRect(
      Math.round(cx + px * pixelSize),
      Math.round(cy + py * pixelSize),
      pixelSize,
      pixelSize
    );
  };
  while (x >= y) {
    plot(x, y);
    plot(y, x);
    plot(-y, x);
    plot(-x, y);
    plot(-x, -y);
    plot(-y, -x);
    plot(y, -x);
    plot(x, -y);
    y++;
    if (err < 0) {
      err += 2 * y + 1;
    } else {
      x--;
      err += 2 * (y - x + 1);
    }
  }
}

/** Shared crisp pixel-art sports ball sprite renderer */
export function drawPixelBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  spin = 0,
  squash = 0,
  kind: 'soccer' | 'basketball' | 'tennis' | 'futsal' = 'soccer'
): void {
  const p = Math.max(2, Math.round((radius * 2) / 10));
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Pixel shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.fillRect(-4 * p, 3 * p, 8 * p, 2 * p);

  if (squash > 0.05) {
    ctx.scale(1 + squash * 0.25, 1 - squash * 0.2);
  }

  const rows: [number, number][] = [
    [-5, 2],
    [-4, 4],
    [-3, 4],
    [-2, 5],
    [-1, 5],
    [0, 5],
    [1, 5],
    [2, 4],
    [3, 4],
    [4, 2],
  ];

  const px = (gx: number, gy: number, gw: number, gh: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(gx * p, gy * p, gw * p, gh * p);
  };

  const baseLight =
    kind === 'basketball'
      ? '#f97316'
      : kind === 'tennis'
      ? '#bef264'
      : kind === 'futsal'
      ? '#e0f2fe'
      : '#f8fafc';
  const baseDark =
    kind === 'basketball'
      ? '#c2410c'
      : kind === 'tennis'
      ? '#84cc16'
      : kind === 'futsal'
      ? '#7dd3fc'
      : '#cbd5e1';

  for (const [gy, hw] of rows) {
    px(-hw, gy, hw * 2, 1, '#090b10');
    if (gy > -5 && gy < 4) {
      px(-(hw - 1), gy, (hw - 1) * 2, 1, gy >= 2 ? baseDark : baseLight);
    }
  }

  const phase = Math.round((spin / (Math.PI / 2)) % 4);
  const shift = ((phase % 2) + 2) % 2 === 0 ? 0 : 1;

  if (kind === 'basketball') {
    px(-4, -1, 8, 1, '#111827');
    px(0, -4, 1, 8, '#111827');
    px(-2 + shift, -3, 1, 6, '#111827');
  } else if (kind === 'tennis') {
    px(-3 + shift, -3, 2, 1, '#ffffff');
    px(-2 + shift, -2, 2, 3, '#ffffff');
    px(-3 + shift, 1, 2, 2, '#ffffff');
  } else {
    const patchCol = kind === 'futsal' ? '#0284c7' : '#0f172a';
    px(-1 + shift, -2, 2, 2, patchCol);
    px(-3 + shift, 0, 1, 2, patchCol);
    px(2 - shift, -1, 1, 2, patchCol);
    px(-1, 2, 2, 1, patchCol);
  }

  ctx.restore();
}

/** Draw a chunky pixel-art Rocket Ghalaba car facing `angle` */
function drawPixelRocketCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  color: string,
  name: string,
  opts: { isHuman?: boolean; flipping?: boolean; boosting?: boolean; boostPct?: number }
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(-20, -10, 40, 26);

  ctx.save();
  ctx.rotate(angle);
  if (opts.flipping) {
    ctx.scale(1.24, 0.86);
  }
  // Exhaust boost flame
  if (opts.boosting) {
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-34, -6, 14, 12);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-28, -3, 8, 6);
  }
  // 4 chunky pixel wheels
  ctx.fillStyle = '#090b10';
  ctx.fillRect(-16, -16, 12, 6);
  ctx.fillRect(6, -16, 12, 6);
  ctx.fillRect(-16, 10, 12, 6);
  ctx.fillRect(6, 10, 12, 6);
  // Car chassis outline
  ctx.fillStyle = '#090b10';
  ctx.fillRect(-22, -13, 44, 26);
  // Main painted body
  ctx.fillStyle = color;
  ctx.fillRect(-20, -11, 40, 22);
  // Center racing stripe
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(-18, -2, 36, 4);
  // Windshield + rear spoiler
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(2, -8, 10, 16);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(4, -6, 6, 12);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-22, -11, 5, 22);
  // Bright headlights
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(19, -9, 3, 5);
  ctx.fillRect(19, 4, 3, 5);
  ctx.restore();

  // Compact name tag + mini boost strip for human car
  ctx.font = '700 10px "Unbounded", "Thmanyah Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#090b10';
  ctx.fillText(name, 1, -26);
  ctx.fillStyle = opts.isHuman ? '#fde047' : '#f8fafc';
  ctx.fillText(name, 0, -27);
  if (opts.isHuman) {
    const bw = 34;
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-bw / 2 - 1, -23, bw + 2, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-bw / 2, -22, Math.round(bw * (opts.boostPct ?? 1)), 3);
  }
  ctx.restore();
}

/** Exclusive Rocket Ghalaba Goal Explosion animation */
function drawRocketGoalExplosion(
  ctx: CanvasRenderingContext2D,
  exp: { x: number; y: number; color: string; timer: number; maxTimer: number }
): void {
  const prog = Math.max(0, Math.min(1, 1 - exp.timer / Math.max(0.01, exp.maxTimer)));
  const fade = 1 - prog;
  ctx.save();
  ctx.translate(Math.round(exp.x), Math.round(exp.y));

  // Core blinding flash
  if (prog < 0.35) {
    const r = 40 + prog * 260;
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, r);
    g.addColorStop(0, `rgba(255,255,255,${(1 - prog / 0.35) * 0.95})`);
    g.addColorStop(0.5, exp.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dual expanding shockwave rings
  const ring1 = 35 + prog * 360;
  ctx.strokeStyle = exp.color;
  ctx.globalAlpha = fade * 0.92;
  ctx.lineWidth = Math.max(2, 18 * fade);
  ctx.beginPath();
  ctx.arc(0, 0, ring1, 0, Math.PI * 2);
  ctx.stroke();

  const ring2 = 20 + prog * 260;
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = Math.max(2, 10 * fade);
  ctx.beginPath();
  ctx.arc(0, 0, ring2, 0, Math.PI * 2);
  ctx.stroke();

  // Radial exploding pixel shards
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + prog * 0.9;
    const d = 28 + prog * (220 + (i % 3) * 55);
    const sz = Math.max(4, Math.round(14 * fade));
    ctx.fillStyle = i % 2 === 0 ? '#facc15' : exp.color;
    ctx.fillRect(Math.round(Math.cos(a) * d - sz / 2), Math.round(Math.sin(a) * d - sz / 2), sz, sz);
  }
  ctx.restore();
}

/** Custom recognizable pixel-art sprites for all 18 Ahlam Al-Asr weapons! */
function drawAhlamProjectile(
  ctx: CanvasRenderingContext2D,
  weaponId: string,
  x: number,
  y: number,
  angle: number,
  radius: number,
  color: string,
  accent: string
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  const r = Math.max(5, radius);

  if (weaponId === 'watermelon') {
    ctx.fillStyle = '#090b10';
    ctx.beginPath();
    ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-4, -3, 2, 3);
    ctx.fillRect(3, 1, 2, 3);
  } else if (weaponId === 'snowball') {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0f9ff';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (weaponId === 'shibshib') {
    // Classic flying flip-flop!
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-13, -7, 26, 14);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(-11, -5, 22, 10);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, -5, 3, 10);
    ctx.fillRect(-2, -1, 10, 2);
  } else if (weaponId === 'pan') {
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-18, -3, 14, 6);
    ctx.beginPath();
    ctx.arc(4, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(4, 0, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (weaponId === 'banana') {
    ctx.strokeStyle = '#090b10';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 6, 11, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 6, 11, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();
  } else if (weaponId === 'chicken') {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-11, -6, 20, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(9, -4, 5, 8);
    ctx.fillStyle = '#090b10';
    ctx.fillRect(5, -3, 3, 3);
  } else if (weaponId === 'shawarma') {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-12, -5, 24, 10);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-8, -3, 16, 6);
  } else if (weaponId === 'plunger') {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-14, -2, 16, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(2, -9, 9, 18);
  } else if (weaponId === 'pizza') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-4, -3, 4, 4);
    ctx.fillRect(-6, 3, 4, 4);
  } else if (weaponId === 'brick') {
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-14, -9, 28, 18);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-12, -7, 24, 14);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(-8, -3, 6, 3);
  } else if (weaponId === 'cactus') {
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-6, -12, 12, 24);
    ctx.fillRect(-12, -4, 6, 8);
    ctx.fillRect(6, -6, 6, 8);
  } else {
    // Crisp glowing bullet / dallah / keyboard / ladle fallback
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-r - 1, -r + 1, (r + 1) * 2, (r - 1) * 2);
    ctx.fillStyle = color;
    ctx.fillRect(-r + 1, -r + 2, (r - 1) * 2, (r - 2) * 2);
    ctx.fillStyle = accent;
    ctx.fillRect(0, -2, r - 1, 4);
  }
  ctx.restore();
}
