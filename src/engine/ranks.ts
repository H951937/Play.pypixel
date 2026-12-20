export interface RankDefinition {
  id: string;
  label: string;
  colors: string[]; // 1 to 3 blended hex colors
  builtIn?: boolean;
}

export const BUILT_IN_RANKS: RankDefinition[] = [
  { id: 'owner', label: 'OWNER', colors: ['#22c55e'], builtIn: true },
  { id: 'admin', label: 'ADMIN', colors: ['#ef4444'], builtIn: true },
  { id: 'staff', label: 'STAFF', colors: ['#14b8a6'], builtIn: true },
  { id: 'mod', label: 'MOD', colors: ['#3b82f6'], builtIn: true },
  { id: 'youtuber_plus', label: 'YOUTUBER+', colors: ['#ef4444', '#f8fafc', '#facc15'], builtIn: true },
  { id: 'youtuber', label: 'YOUTUBER', colors: ['#ef4444', '#f8fafc'], builtIn: true },
  { id: 'media', label: 'MEDIA', colors: ['#ec4899', '#ef4444'], builtIn: true },
  { id: 'vip', label: 'VIP', colors: ['#facc15'], builtIn: true },
  { id: 'player', label: '', colors: ['#94a3b8'], builtIn: true },
];

export const BUILT_IN_RANK_MAP: Record<string, RankDefinition> = BUILT_IN_RANKS.reduce(
  (acc, r) => {
    acc[r.id] = r;
    return acc;
  },
  {} as Record<string, RankDefinition>
);

export const RANK_ALIASES: Record<string, string> = {
  owner: 'owner',
  'اونر': 'owner',
  'أونر': 'owner',
  admin: 'admin',
  'ادمن': 'admin',
  'أدمن': 'admin',
  mod: 'mod',
  moderator: 'mod',
  'مود': 'mod',
  'مشرف': 'mod',
  staff: 'staff',
  'ستاف': 'staff',
  vip: 'vip',
  media: 'media',
  'ميديا': 'media',
  youtuber: 'youtuber',
  youtube: 'youtuber',
  yt: 'youtuber',
  'يوتيوبر': 'youtuber',
  'youtuber+': 'youtuber_plus',
  youtuber_plus: 'youtuber_plus',
  youtuberplus: 'youtuber_plus',
  'youtube+': 'youtuber_plus',
  'yt+': 'youtuber_plus',
  'يوتيوبر+': 'youtuber_plus',
  'يوتيوبر_بلص': 'youtuber_plus',
  player: 'player',
  default: 'player',
  none: 'player',
  'لاعب': 'player',
};

const NAMED_COLOR_MAP: Record<string, string> = {
  // English names
  red: '#ef4444',
  crimson: '#dc2626',
  green: '#22c55e',
  emerald: '#10b981',
  lime: '#84cc16',
  blue: '#3b82f6',
  darkblue: '#1d4ed8',
  navy: '#1e3a8a',
  sky: '#38bdf8',
  cyan: '#06b6d4',
  aqua: '#22d3ee',
  turquoise: '#14b8a6',
  teal: '#14b8a6',
  yellow: '#facc15',
  gold: '#f59e0b',
  amber: '#f59e0b',
  orange: '#f97316',
  pink: '#ec4899',
  rose: '#fb7185',
  magenta: '#d946ef',
  purple: '#a855f7',
  violet: '#8b5cf6',
  white: '#f8fafc',
  silver: '#cbd5e1',
  gray: '#94a3b8',
  grey: '#94a3b8',
  black: '#1e293b',
  // Arabic color names
  'احمر': '#ef4444',
  'أحمر': '#ef4444',
  'اخضر': '#22c55e',
  'أخضر': '#22c55e',
  'ازرق': '#3b82f6',
  'أزرق': '#3b82f6',
  'سماوي': '#38bdf8',
  'تركواز': '#14b8a6',
  'تركوازي': '#14b8a6',
  'اصفر': '#facc15',
  'أصفر': '#facc15',
  'ذهبي': '#f59e0b',
  'برتقالي': '#f97316',
  'وردي': '#ec4899',
  'زهري': '#ec4899',
  'بنفسجي': '#a855f7',
  'ابيض': '#f8fafc',
  'أبيض': '#f8fafc',
  'فضي': '#cbd5e1',
  'رمادي': '#94a3b8',
  'اسود': '#1e293b',
  'أسود': '#1e293b',
};

export function parseRankColor(raw: string): string | null {
  const token = raw.trim().toLowerCase().replace(/^&/, '');
  if (!token) return null;
  if (NAMED_COLOR_MAP[token]) return NAMED_COLOR_MAP[token];
  if (/^#[0-9a-f]{6}$/i.test(token)) return token.toLowerCase();
  if (/^[0-9a-f]{6}$/i.test(token)) return `#${token.toLowerCase()}`;
  if (/^#[0-9a-f]{3}$/i.test(token)) {
    const r = token[1];
    const g = token[2];
    const b = token[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return null;
}

export function normalizeRankId(raw: string): string {
  const clean = raw.trim().toLowerCase();
  if (RANK_ALIASES[clean]) return RANK_ALIASES[clean];
  return clean.replace(/[^a-z0-9_\u0600-\u06ff+]/g, '');
}

export function resolveRank(
  rankId: string | undefined,
  customRanks?: Record<string, RankDefinition>
): RankDefinition {
  const norm = rankId ? normalizeRankId(rankId) : 'player';
  if (customRanks && customRanks[norm]) return customRanks[norm];
  if (BUILT_IN_RANK_MAP[norm]) return BUILT_IN_RANK_MAP[norm];
  return BUILT_IN_RANK_MAP.player;
}

export function interpolateHexColor(colors: string[], t: number): string {
  if (!colors || colors.length === 0) return '#f8fafc';
  if (colors.length === 1) return colors[0];
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (colors.length - 1);
  const idx = Math.min(colors.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const c1 = colors[idx];
  const c2 = colors[idx + 1];
  if (!/^#[0-9a-fA-F]{6}$/.test(c1) || !/^#[0-9a-fA-F]{6}$/.test(c2)) return c1;
  const r1 = parseInt(c1.slice(1, 3), 16);
  const g1 = parseInt(c1.slice(3, 5), 16);
  const b1 = parseInt(c1.slice(5, 7), 16);
  const r2 = parseInt(c2.slice(1, 3), 16);
  const g2 = parseInt(c2.slice(3, 5), 16);
  const b2 = parseInt(c2.slice(5, 7), 16);
  const r = Math.round(r1 + (r2 - r1) * localT);
  const g = Math.round(g1 + (g2 - g1) * localT);
  const b = Math.round(b1 + (b2 - b1) * localT);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b
    .toString(16)
    .padStart(2, '0')}`;
}

export interface CommandSpec {
  cmd: string;
  usage: string;
  descEn: string;
  descAr: string;
}

export const OP_COMMANDS: CommandSpec[] = [
  {
    cmd: '/setrank',
    usage: '/setrank <player> <rank>',
    descEn: 'Assign a rank to a player',
    descAr: 'إعطاء رتبة للاعب',
  },
  {
    cmd: '/newsgroup',
    usage: '/newsgroup <name> <c1> [c2] [c3]',
    descEn: 'Create a custom rank with 1-3 blended colors',
    descAr: 'إنشاء رتبة جديدة ودمج حتى 3 ألوان',
  },
  {
    cmd: '/delgroup',
    usage: '/delgroup <name>',
    descEn: 'Delete a custom rank',
    descAr: 'حذف رتبة مخصصة',
  },
  {
    cmd: '/ranks',
    usage: '/ranks',
    descEn: 'Show all built-in and custom ranks',
    descAr: 'عرض جميع الرتب المتاحة',
  },
  {
    cmd: '/op',
    usage: '/op <player>',
    descEn: 'Grant OP command access to a player',
    descAr: 'إعطاء صلاحية المشرف OP للاعب',
  },
  {
    cmd: '/deop',
    usage: '/deop <player>',
    descEn: 'Remove OP command access from a player',
    descAr: 'سحب صلاحية OP من اللاعب',
  },
  {
    cmd: '/setmoney',
    usage: '/setmoney <player> <amount>',
    descEn: 'Set exact coin balance for a player',
    descAr: 'تحديد رصيد عملات اللاعب',
  },
  {
    cmd: '/givemoney',
    usage: '/givemoney <player> <amount>',
    descEn: 'Add coins to a player',
    descAr: 'إضافة عملات لرصيد اللاعب',
  },
  {
    cmd: '/kick',
    usage: '/kick <player> [reason]',
    descEn: 'Kick a player from the server',
    descAr: 'طرد لاعب من السيرفر',
  },
  {
    cmd: '/mute',
    usage: '/mute <player>',
    descEn: 'Mute or unmute a player in chat',
    descAr: 'كتم لاعب في الشات',
  },
  {
    cmd: '/unmute',
    usage: '/unmute <player>',
    descEn: 'Unmute a player in chat',
    descAr: 'فك كتم لاعب في الشات',
  },
  {
    cmd: '/tp',
    usage: '/tp <player> [target]',
    descEn: 'Teleport to a player in the room',
    descAr: 'الانتقال إلى لاعب في نفس الغرفة',
  },
  {
    cmd: '/broadcast',
    usage: '/broadcast <message>',
    descEn: 'Send announcement to all rooms',
    descAr: 'إرسال إعلان عام لجميع الغرف',
  },
  {
    cmd: '/help',
    usage: '/help',
    descEn: 'Show available OP commands',
    descAr: 'عرض قائمة الأوامر',
  },
];
