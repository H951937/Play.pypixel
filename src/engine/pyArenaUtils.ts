import type {
  PyArenaGateId,
  PyArenaKitPattern,
  PyArenaLineupEntry,
  PyArenaState,
  PyRefKitColorId,
} from '../types/game.ts';

export interface PyArenaKitPatternDef {
  id: PyArenaKitPattern;
  labelAr: string;
  labelEn: string;
}

export const PYARENA_KIT_PATTERN_LIST: PyArenaKitPatternDef[] = [
  { id: 'solid', labelAr: 'سادة', labelEn: 'Solid' },
  { id: 'vstripes', labelAr: 'خطوط طولية', labelEn: 'Vertical Stripes' },
  { id: 'hoops', labelAr: 'خطوط عرضية', labelEn: 'Hoops' },
  { id: 'sash', labelAr: 'خط مائل نازل', labelEn: 'Diagonal Sash' },
  { id: 'center_band', labelAr: 'خط وسط نازل', labelEn: 'Center Band' },
  { id: 'checkers', labelAr: 'مربعات', labelEn: 'Checkers' },
  { id: 'halves', labelAr: 'نصفين', labelEn: 'Half & Half' },
  { id: 'sleeves', labelAr: 'أكمام بلون', labelEn: 'Contrast Sleeves' },
  { id: 'chevron', labelAr: 'حرف V', labelEn: 'Chevron V' },
];

export const VALID_PYARENA_KIT_PATTERNS = new Set<PyArenaKitPattern>(
  PYARENA_KIT_PATTERN_LIST.map((p) => p.id)
);

export function resolvePyArenaKitPixel(
  gx: number,
  gy: number,
  hw: number,
  primary: string,
  secondary: string,
  pattern: PyArenaKitPattern = 'solid'
): string {
  const isSideEdge = gx === -(hw - 1) || gx === hw - 2;
  switch (pattern) {
    case 'vstripes':
      return (gx + 10) % 2 === 0 ? primary : secondary;
    case 'hoops':
      return Math.floor((gy + 1) / 2) % 2 === 0 ? primary : secondary;
    case 'sash': {
      const diag = gx + 4 - (gy + 1);
      return Math.abs(diag) <= 1 ? secondary : primary;
    }
    case 'center_band':
      return gx === -1 || gx === 0 ? secondary : primary;
    case 'checkers': {
      const bx = Math.floor((gx + 4) / 2);
      const by = Math.floor((gy + 1) / 2);
      return (bx + by) % 2 === 0 ? primary : secondary;
    }
    case 'halves':
      return gx < 0 ? primary : secondary;
    case 'sleeves':
      return isSideEdge && gy <= 3 ? secondary : primary;
    case 'chevron': {
      const distCenter = Math.abs(gx + 0.5);
      const chevy = Math.floor(distCenter);
      return gy === chevy || gy === chevy + 1 ? secondary : primary;
    }
    case 'solid':
    default:
      return primary;
  }
}

export interface PyArenaMenuItem {
  id: string;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  boostSeconds: number;
  accentColor: string;
  icon: 'burger' | 'shawarma' | 'popcorn' | 'juice' | 'espresso';
}

export const PYARENA_FAN_MENU_ITEMS: PyArenaMenuItem[] = [
  {
    id: 'py_burger',
    labelAr: 'برجر أرينا الدبل',
    labelEn: 'Double Arena Burger',
    descAr: 'وجبة مشجّع كلاسيكية — طاقة وسرعة 12 ثانية',
    descEn: 'Classic stadium double burger — 12s speed boost',
    boostSeconds: 12,
    accentColor: '#f59e0b',
    icon: 'burger',
  },
  {
    id: 'shawarma_wrap',
    labelAr: 'شاورما الألتراس',
    labelEn: 'Ultras Shawarma',
    descAr: 'مشوية على الفحم بالثوم — سرعة 14 ثانية',
    descEn: 'Charcoal stadium shawarma — 14s speed boost',
    boostSeconds: 14,
    accentColor: '#ef4444',
    icon: 'shawarma',
  },
  {
    id: 'match_popcorn',
    labelAr: 'بوب كورن المباراة',
    labelEn: 'Matchday Popcorn',
    descAr: 'خفيف وسريع للمدرجات والفان زون — 8 ثوانٍ',
    descEn: 'Fresh butter popcorn for the Fan Zone — 8s boost',
    boostSeconds: 8,
    accentColor: '#fde047',
    icon: 'popcorn',
  },
  {
    id: 'mango_juice',
    labelAr: 'عصير مانجو طازج',
    labelEn: 'Fresh Mango Juice',
    descAr: 'انتعاش بارد بعد التحديات — سرعة 10 ثوانٍ',
    descEn: 'Chilled tropical refresher — 10s speed boost',
    boostSeconds: 10,
    accentColor: '#fb923c',
    icon: 'juice',
  },
  {
    id: 'espresso_shot',
    labelAr: 'إسبريسو الشوطين',
    labelEn: 'Kickoff Espresso',
    descAr: 'انفجار سرعة فوري للجري في الملعب — 15 ثانية',
    descEn: 'Double shot match turbo — 15s speed boost',
    boostSeconds: 15,
    accentColor: '#38bdf8',
    icon: 'espresso',
  },
];

export interface PyRefKitDef {
  id: PyRefKitColorId;
  labelAr: string;
  labelEn: string;
  body: string;
  trim: string;
  shorts: string;
  letterColor: string;
}

export const PY_REF_KITS: PyRefKitDef[] = [
  {
    id: 'black',
    labelAr: 'أسود رسمي',
    labelEn: 'Obsidian Black',
    body: '#181c24',
    trim: '#cbd5e1',
    shorts: '#090b10',
    letterColor: '#ffffff',
  },
  {
    id: 'volt',
    labelAr: 'أصفر فوسفوري',
    labelEn: 'Volt Neon',
    body: '#bef264',
    trim: '#111827',
    shorts: '#0f172a',
    letterColor: '#090b10',
  },
  {
    id: 'orange',
    labelAr: 'برتقالي طاقة',
    labelEn: 'Signal Orange',
    body: '#fb923c',
    trim: '#111827',
    shorts: '#0f172a',
    letterColor: '#090b10',
  },
  {
    id: 'sky',
    labelAr: 'أزرق سماوي',
    labelEn: 'Cyan Sky',
    body: '#38bdf8',
    trim: '#0f172a',
    shorts: '#0f172a',
    letterColor: '#090b10',
  },
  {
    id: 'lavender',
    labelAr: 'بنفسجي باستيل',
    labelEn: 'Lavender',
    body: '#c4b5fd',
    trim: '#1e1b4b',
    shorts: '#0f172a',
    letterColor: '#1e1b4b',
  },
  {
    id: 'mint',
    labelAr: 'نعناعي فاتح',
    labelEn: 'Glacier Mint',
    body: '#6ee7b7',
    trim: '#064e3b',
    shorts: '#0f172a',
    letterColor: '#064e3b',
  },
  {
    id: 'pink',
    labelAr: 'وردي ألترا',
    labelEn: 'Pulse Pink',
    body: '#f472b6',
    trim: '#111827',
    shorts: '#0f172a',
    letterColor: '#090b10',
  },
  {
    id: 'coralred',
    labelAr: 'أحمر مرجاني',
    labelEn: 'Crimson Coral',
    body: '#f87171',
    trim: '#111827',
    shorts: '#0f172a',
    letterColor: '#ffffff',
  },
];

export const PY_REF_KIT_BY_ID: Record<PyRefKitColorId, PyRefKitDef> = PY_REF_KITS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PyRefKitColorId, PyRefKitDef>
);

export interface PyArenaGateDef {
  id: PyArenaGateId;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  orientation: 'h' | 'v';
  isFanGate: boolean;
  rect: { x: number; y: number; w: number; h: number };
}

export const PYARENA_GATES: PyArenaGateDef[] = [
  {
    id: 'main',
    labelAr: 'المدخل الرئيسي',
    labelEn: 'Main Entrance',
    descAr: 'البوابة الجنوبية الرئيسية للجميع (جماهير ولاعبين)',
    descEn: 'Central South gate open to all fans & visitors',
    orientation: 'h',
    isFanGate: true,
    rect: { x: 1770, y: 2012, w: 300, h: 48 },
  },
  {
    id: 'fan_sw',
    labelAr: 'مدخل المشجعين الغربي',
    labelEn: 'SW Fan Entrance',
    descAr: 'بوابة المشجعين الجنوبية الغربية',
    descEn: 'South-West dedicated fan concourse gate',
    orientation: 'h',
    isFanGate: true,
    rect: { x: 1100, y: 2012, w: 140, h: 48 },
  },
  {
    id: 'fan_se',
    labelAr: 'مدخل المشجعين الشرقي',
    labelEn: 'SE Fan Entrance',
    descAr: 'بوابة المشجعين الجنوبية الشرقية',
    descEn: 'South-East dedicated fan concourse gate',
    orientation: 'h',
    isFanGate: true,
    rect: { x: 2600, y: 2012, w: 140, h: 48 },
  },
  {
    id: 'south_pitch',
    labelAr: 'بوابة مدرج الواجهة الجنوبي',
    labelEn: 'South Front Stand Gate',
    descAr: 'حاجز مدرج الواجهة الجنوبي باتجاه أرضية الملعب',
    descEn: 'Front South Stand aisle barrier opening onto the pitch',
    orientation: 'h',
    isFanGate: true,
    rect: { x: 1840, y: 1682, w: 160, h: 14 },
  },
  {
    id: 'north_w',
    labelAr: 'بوابة مدرج الواجهة الشمالي (غرب)',
    labelEn: 'North Front Stand Gate (W)',
    descAr: 'حاجز مدرج الواجهة الشمالي الغربي باتجاه الملعب',
    descEn: 'North Stand West stairway barrier onto the pitch',
    orientation: 'h',
    isFanGate: true,
    rect: { x: 1254, y: 786, w: 116, h: 14 },
  },
  {
    id: 'north_e',
    labelAr: 'بوابة مدرج الواجهة الشمالي (شرق)',
    labelEn: 'North Front Stand Gate (E)',
    descAr: 'حاجز مدرج الواجهة الشمالي الشرقي باتجاه الملعب',
    descEn: 'North Stand East stairway barrier onto the pitch',
    orientation: 'h',
    isFanGate: true,
    rect: { x: 2474, y: 786, w: 116, h: 14 },
  },
  {
    id: 'ultras_w',
    labelAr: 'بوابة الأولتراس الخارجية',
    labelEn: 'Ultras West Gate',
    descAr: 'المدخل الغربي المباشر لمدرج الأولتراس',
    descEn: 'West exterior archway into the Ultras Stehplatz',
    orientation: 'v',
    isFanGate: true,
    rect: { x: 840, y: 1150, w: 32, h: 220 },
  },
  {
    id: 'ultras_pitch',
    labelAr: 'حاجز الأولتراس على الملعب',
    labelEn: 'Ultras Pitch Barrier',
    descAr: 'ممر مدرج الأولتراس باتجاه أرضية الملعب',
    descEn: 'Inner steel barrier opening from Ultras stand to pitch',
    orientation: 'v',
    isFanGate: true,
    rect: { x: 1214, y: 1180, w: 10, h: 160 },
  },
  {
    id: 'east_pitch',
    labelAr: 'حاجز المدرج الشرقي على الملعب',
    labelEn: 'East Stand Pitch Barrier',
    descAr: 'ممر المدرج الشرقي باتجاه أرضية الملعب',
    descEn: 'Inner barrier opening from East Stand to pitch',
    orientation: 'v',
    isFanGate: true,
    rect: { x: 2616, y: 1180, w: 10, h: 160 },
  },
  {
    id: 'reserve_e',
    labelAr: 'بوابة الملعب الرديف الشرقية',
    labelEn: 'East Reserve Gate',
    descAr: 'البوابة الشرقية باتجاه ملعب التدريب الرديف',
    descEn: 'East stadium exit toward Reserve Training Pitch',
    orientation: 'v',
    isFanGate: true,
    rect: { x: 2968, y: 1150, w: 32, h: 220 },
  },
  {
    id: 'tunnel',
    labelAr: 'بوابة نفق اللاعبين',
    labelEn: 'Players Tunnel Gate',
    descAr: 'مدخل غرف الملابس ونفق اللاعبين الرئيسي',
    descEn: 'Competition wing to main pitch players tunnel',
    orientation: 'h',
    isFanGate: false,
    rect: { x: 1814, y: 444, w: 212, h: 24 },
  },
];

export function createDefaultGatesLocked(): Record<PyArenaGateId, boolean> {
  return {
    main: false,
    fan_sw: false,
    fan_se: false,
    south_pitch: false,
    north_w: false,
    north_e: false,
    ultras_w: false,
    ultras_pitch: false,
    east_pitch: false,
    reserve_e: false,
    tunnel: false,
  };
}

export const ADVANCED_CONTROL_RANKS = new Set<string>([
  'owner',
  'admin',
  'staff',
  'mod',
  'media',
  'youtuber',
  'youtuber_plus',
]);

export const VIP_OR_HIGHER_RANKS = new Set<string>([
  'vip',
  'owner',
  'admin',
  'staff',
  'mod',
  'media',
  'youtuber',
  'youtuber_plus',
]);

export function canAccessPyArenaControl(rank?: string, isOp?: boolean): boolean {
  if (isOp) return true;
  if (!rank) return false;
  return ADVANCED_CONTROL_RANKS.has(rank.toLowerCase());
}

export function canAccessPyArenaVip(rank?: string, isOp?: boolean): boolean {
  if (isOp) return true;
  if (!rank) return false;
  return VIP_OR_HIGHER_RANKS.has(rank.toLowerCase());
}

const YOUTUBE_ALLOWED_HOSTS = new Set<string>([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
]);

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Strictly validates a YouTube URL and extracts its 11-character video ID.
 * Rejects any non-YouTube host, script scheme, or malformed ID.
 */
export function extractYouTubeVideoId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 300) return null;

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return null;
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!YOUTUBE_ALLOWED_HOSTS.has(host)) {
    return null;
  }

  if (host === 'youtu.be') {
    const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
    return YOUTUBE_ID_REGEX.test(seg) ? seg : null;
  }

  const vParam = parsed.searchParams.get('v');
  if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
    return vParam;
  }

  const parts = parsed.pathname.split('/').filter(Boolean);
  if (
    parts.length >= 2 &&
    (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'v')
  ) {
    const seg = parts[1];
    return YOUTUBE_ID_REGEX.test(seg) ? seg : null;
  }

  return null;
}

export function buildSafeYouTubeEmbedUrl(
  videoId: string,
  origin?: string,
  options?: { muted?: boolean; hideControls?: boolean }
): string | null {
  if (!YOUTUBE_ID_REGEX.test(videoId)) return null;
  const params = new URLSearchParams({
    autoplay: '1',
    playsinline: '1',
    enablejsapi: '1',
    loop: '1',
    playlist: videoId,
    rel: '0',
    iv_load_policy: '3',
  });
  if (options?.muted) {
    params.set('mute', '1');
  }
  if (options?.hideControls) {
    params.set('controls', '0');
  }
  if (origin && /^https?:\/\//i.test(origin)) {
    params.set('origin', origin);
  }
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
}

export function sanitizePyArenaImageInput(raw: unknown): { ok: boolean; value: string | null } {
  if (raw === null || raw === undefined || raw === '') {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { ok: false, value: null };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: null };
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    if (trimmed.length > 130_000) {
      return { ok: false, value: null };
    }
    return { ok: true, value: trimmed };
  }
  if (trimmed.length <= 450 && /^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return { ok: true, value: parsed.toString() };
      }
    } catch {
      return { ok: false, value: null };
    }
  }
  return { ok: false, value: null };
}

export interface FormationSlotDef {
  roleLabel: string;
  xPct: number;
  yPct: number;
}

export const PYARENA_FORMATIONS: Record<PyArenaState['lineupFormation'], FormationSlotDef[]> = {
  '1-2-1': [
    { roleLabel: 'GK', xPct: 50, yPct: 86 },
    { roleLabel: 'DF', xPct: 50, yPct: 66 },
    { roleLabel: 'LM', xPct: 24, yPct: 46 },
    { roleLabel: 'RM', xPct: 76, yPct: 46 },
    { roleLabel: 'ST', xPct: 50, yPct: 22 },
  ],
  '4-3-3': [
    { roleLabel: 'GK', xPct: 50, yPct: 88 },
    { roleLabel: 'LB', xPct: 16, yPct: 68 },
    { roleLabel: 'LCB', xPct: 38, yPct: 71 },
    { roleLabel: 'RCB', xPct: 62, yPct: 71 },
    { roleLabel: 'RB', xPct: 84, yPct: 68 },
    { roleLabel: 'LCM', xPct: 28, yPct: 48 },
    { roleLabel: 'CDM', xPct: 50, yPct: 52 },
    { roleLabel: 'RCM', xPct: 72, yPct: 48 },
    { roleLabel: 'LW', xPct: 20, yPct: 23 },
    { roleLabel: 'ST', xPct: 50, yPct: 18 },
    { roleLabel: 'RW', xPct: 80, yPct: 23 },
  ],
  '4-4-2': [
    { roleLabel: 'GK', xPct: 50, yPct: 88 },
    { roleLabel: 'LB', xPct: 16, yPct: 69 },
    { roleLabel: 'LCB', xPct: 38, yPct: 71 },
    { roleLabel: 'RCB', xPct: 62, yPct: 71 },
    { roleLabel: 'RB', xPct: 84, yPct: 69 },
    { roleLabel: 'LM', xPct: 16, yPct: 46 },
    { roleLabel: 'LCM', xPct: 39, yPct: 49 },
    { roleLabel: 'RCM', xPct: 61, yPct: 49 },
    { roleLabel: 'RM', xPct: 84, yPct: 46 },
    { roleLabel: 'LST', xPct: 37, yPct: 21 },
    { roleLabel: 'RST', xPct: 63, yPct: 21 },
  ],
  '3-5-2': [
    { roleLabel: 'GK', xPct: 50, yPct: 88 },
    { roleLabel: 'LCB', xPct: 26, yPct: 71 },
    { roleLabel: 'CB', xPct: 50, yPct: 73 },
    { roleLabel: 'RCB', xPct: 74, yPct: 71 },
    { roleLabel: 'LWB', xPct: 14, yPct: 48 },
    { roleLabel: 'LCM', xPct: 34, yPct: 52 },
    { roleLabel: 'CAM', xPct: 50, yPct: 40 },
    { roleLabel: 'RCM', xPct: 66, yPct: 52 },
    { roleLabel: 'RWB', xPct: 86, yPct: 48 },
    { roleLabel: 'LST', xPct: 37, yPct: 20 },
    { roleLabel: 'RST', xPct: 63, yPct: 20 },
  ],
};

export function createDefaultPyArenaState(): PyArenaState {
  const defaultSlots: PyArenaLineupEntry[] = PYARENA_FORMATIONS['1-2-1'].map((s, idx) => ({
    slotIndex: idx,
    roleLabel: s.roleLabel,
    playerId: null,
    name: `PY #${idx + 1}`,
    number: idx === 0 ? 1 : idx * 3 + 4,
    color: '#16a34a',
  }));
  return {
    lightsOn: true,
    youtubeVideoId: null,
    youtubeUrl: '',
    scoreboardVisible: true,
    teamA: { name: 'PY ARENA', color: '#22c55e', secondaryColor: '#ffffff', pattern: 'solid', score: 0 },
    teamB: { name: 'GUEST FC', color: '#e2e8f0', secondaryColor: '#1e293b', pattern: 'solid', score: 0 },
    halfDurationSec: 600,
    clockRemaining: 600,
    clockRunning: false,
    half: 1,
    lineupVisible: false,
    lineupFormation: '1-2-1',
    lineupPlayers: defaultSlots,
    lineupSeq: 1,
    flareActiveUntil: 0,
    camZoom: 1,
    gatesLocked: createDefaultGatesLocked(),
    commentatorId: null,
    commentatorName: null,
    cornerScreen: {
      mode: 'score',
      youtubeVideoId: null,
      youtubeUrl: '',
      text: 'مرحباً بكم في ملعب PyArena',
      goalAnimUntil: 0,
      lastGoalScorer: '',
      lastGoalTeamName: '',
      lastGoalTeamColor: '#22c55e',
    },
    exteriorScreen: {
      mode: 'date',
      dateText: 'السبت · 20:45 بتوقيت مكة',
      youtubeVideoId: null,
      youtubeUrl: '',
      imageDataUrl: null,
      imageRev: 1,
      text: 'مرحباً بالجماهير في PyArena',
    },
    version: 1,
  };
}
