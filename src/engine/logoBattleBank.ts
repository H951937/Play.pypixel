import type { LogoBattlePrompt, LogoVoteRating } from '../types/game';

export const LOGO_GRID_SIZE = 16;
export const LOGO_GRID_LEN = LOGO_GRID_SIZE * LOGO_GRID_SIZE; // 256
export const EMPTY_LOGO_GRID = '.'.repeat(LOGO_GRID_LEN);

export interface LogoPaletteEntry {
  key: string;
  hex: string;
  labelAr: string;
  labelEn: string;
}

export const LOGO_PALETTE: LogoPaletteEntry[] = [
  { key: '0', hex: '#111827', labelAr: 'أسود', labelEn: 'Black' },
  { key: '1', hex: '#ffffff', labelAr: 'أبيض', labelEn: 'White' },
  { key: '2', hex: '#dc2626', labelAr: 'أحمر', labelEn: 'Red' },
  { key: '3', hex: '#1d4ed8', labelAr: 'أزرق ملكي', labelEn: 'Royal Blue' },
  { key: '4', hex: '#38bdf8', labelAr: 'سماوي', labelEn: 'Sky Blue' },
  { key: '5', hex: '#16a34a', labelAr: 'أخضر', labelEn: 'Green' },
  { key: '6', hex: '#facc15', labelAr: 'أصفر', labelEn: 'Yellow' },
  { key: '7', hex: '#f59e0b', labelAr: 'ذهبي', labelEn: 'Gold' },
  { key: '8', hex: '#7f1d1d', labelAr: 'عنابي', labelEn: 'Maroon' },
  { key: '9', hex: '#1e3a8a', labelAr: 'كحلي', labelEn: 'Navy' },
  { key: 'a', hex: '#f97316', labelAr: 'برتقالي', labelEn: 'Orange' },
  { key: 'b', hex: '#9333ea', labelAr: 'بنفسجي', labelEn: 'Purple' },
  { key: 'c', hex: '#94a3b8', labelAr: 'فضي', labelEn: 'Silver' },
  { key: 'd', hex: '#d9a066', labelAr: 'بيج', labelEn: 'Tan' },
];

export const LOGO_COLOR_MAP: Record<string, string> = Object.fromEntries(
  LOGO_PALETTE.map((p) => [p.key, p.hex])
);

const VALID_GRID_CHARS = new Set(['.', ...LOGO_PALETTE.map((p) => p.key)]);

export interface LogoVoteOption {
  rating: LogoVoteRating;
  labelAr: string;
  labelEn: string;
  points: number;
  bg: string;
  activeBg: string;
  border: string;
  text: string;
}

/** Exact 5 ratings requested by the user: أسطورية، حلوه، جيده، ميه، سيئه */
export const LOGO_VOTE_RATINGS: LogoVoteOption[] = [
  {
    rating: 'legendary',
    labelAr: 'أسطورية',
    labelEn: 'Legendary',
    points: 5,
    bg: '#422006',
    activeBg: '#f59e0b',
    border: '#fbbf24',
    text: '#fef3c7',
  },
  {
    rating: 'great',
    labelAr: 'حلوه',
    labelEn: 'Great',
    points: 4,
    bg: '#052e16',
    activeBg: '#22c55e',
    border: '#4ade80',
    text: '#dcfce7',
  },
  {
    rating: 'good',
    labelAr: 'جيده',
    labelEn: 'Good',
    points: 3,
    bg: '#172554',
    activeBg: '#3b82f6',
    border: '#60a5fa',
    text: '#dbeafe',
  },
  {
    rating: 'meh',
    labelAr: 'ميه',
    labelEn: 'Meh',
    points: 2,
    bg: '#3f1d06',
    activeBg: '#f97316',
    border: '#fb923c',
    text: '#ffedd5',
  },
  {
    rating: 'bad',
    labelAr: 'سيئه',
    labelEn: 'Bad',
    points: 1,
    bg: '#450a0a',
    activeBg: '#ef4444',
    border: '#f87171',
    text: '#fee2e2',
  },
];

export const LOGO_VOTE_POINTS: Record<LogoVoteRating, number> = {
  legendary: 5,
  great: 4,
  good: 3,
  meh: 2,
  bad: 1,
};

function makeGrid(rows: string[]): string {
  const joined = rows
    .slice(0, LOGO_GRID_SIZE)
    .map((r) => (r + '.'.repeat(LOGO_GRID_SIZE)).slice(0, LOGO_GRID_SIZE))
    .join('');
  return (joined + '.'.repeat(LOGO_GRID_LEN)).slice(0, LOGO_GRID_LEN);
}

export const LOGO_PROMPTS: LogoBattlePrompt[] = [
  {
    id: 'al_hilal',
    nameAr: 'شعار الهلال',
    nameEn: 'Al-Hilal Crest',
    category: 'club',
    grid: makeGrid([
      '....33333333....',
      '...3111111113...',
      '..313333333313..',
      '.31331111333313.',
      '.31311133333313.',
      '.31311333333313.',
      '.31311333113313.',
      '.31311333113313.',
      '.31311333333313.',
      '.31311133333313.',
      '..313311113313..',
      '..313333333313..',
      '...3133333313...',
      '....31133113....',
      '.....331133.....',
      '......3333......',
    ]),
  },
  {
    id: 'al_nassr',
    nameAr: 'شعار النصر',
    nameEn: 'Al-Nassr Crest',
    category: 'club',
    grid: makeGrid([
      '.....666666.....',
      '...6633333366...',
      '..633366663336..',
      '.63366333366336.',
      '.63633366333636.',
      '6336336666336336',
      '6363366336633636',
      '6363663333663636',
      '6363663333663636',
      '6363366336633636',
      '6336336666336336',
      '.63633366333636.',
      '.63366333366336.',
      '..633366663336..',
      '...6633333366...',
      '.....666666.....',
    ]),
  },
  {
    id: 'al_ittihad',
    nameAr: 'شعار الاتحاد',
    nameEn: 'Al-Ittihad Crest',
    category: 'club',
    grid: makeGrid([
      '....66666666....',
      '..660000000066..',
      '..606060060606..',
      '..606060060606..',
      '..606060060606..',
      '..600006600006..',
      '..606001100606..',
      '..606010010606..',
      '..606001100606..',
      '...6060000606...',
      '...6060606066...',
      '....60066006....',
      '....60600606....',
      '.....600006.....',
      '......6666......',
      '.......66.......',
    ]),
  },
  {
    id: 'al_ahli',
    nameAr: 'شعار الأهلي',
    nameEn: 'Al-Ahli Crest',
    category: 'club',
    grid: makeGrid([
      '.....155551.....',
      '...5511111155...',
      '..515555555515..',
      '.51551111115515.',
      '.51511555511515.',
      '.51555111155515.',
      '.51551511515515.',
      '.51555511555515.',
      '.51555111155515.',
      '..515515515515..',
      '..515551155515..',
      '...5155555515...',
      '....51155115....',
      '.....551155.....',
      '......5555......',
      '.......55.......',
    ]),
  },
  {
    id: 'barcelona',
    nameAr: 'شعار برشلونة',
    nameEn: 'FC Barcelona',
    category: 'club',
    grid: makeGrid([
      '..77..7777..77..',
      '.77777777777777.',
      '.71121177626267.',
      '.71121177626267.',
      '.72222277626267.',
      '.71121177626267.',
      '.71121177626267.',
      '.77777777777777.',
      '.76666666666667.',
      '.73388338833887.',
      '.73388377333887.',
      '..738876673887..',
      '..738837733887..',
      '...7388338837...',
      '....77388377....',
      '......7777......',
    ]),
  },
  {
    id: 'real_madrid',
    nameAr: 'شعار ريال مدريد',
    nameEn: 'Real Madrid',
    category: 'club',
    grid: makeGrid([
      '.....66..66.....',
      '....62666626....',
      '....66666666....',
      '...7777777777...',
      '..711111111117..',
      '.71111113311117.',
      '.71111331111117.',
      '.71133177771117.',
      '.71331171171117.',
      '.71111171171117.',
      '.71111177771117.',
      '.71111331111117.',
      '..713311111117..',
      '...7311111117...',
      '....77111177....',
      '......7777......',
    ]),
  },
  {
    id: 'liverpool',
    nameAr: 'شعار ليفربول',
    nameEn: 'Liverpool Crest',
    category: 'club',
    grid: makeGrid([
      '..222222222222..',
      '.21111111111112.',
      '.21222222222212.',
      '.21222211222212.',
      '.21222111222212.',
      '.21222211122212.',
      '.21222221112212.',
      '.21222111112212.',
      '.21221121122212.',
      '.21222221122212.',
      '..212221111212..',
      '..212222222212..',
      '...2122222212...',
      '....21122112....',
      '.....221122.....',
      '......2222......',
    ]),
  },
  {
    id: 'man_city',
    nameAr: 'شعار مانشستر سيتي',
    nameEn: 'Man City Crest',
    category: 'club',
    grid: makeGrid([
      '.....444444.....',
      '...4411111144...',
      '..414444444414..',
      '.41441111114414.',
      '.41411177111414.',
      '4141177777711414',
      '4141117777111414',
      '4141177777711414',
      '4141111221111414',
      '4141122662211414',
      '.41412266221414.',
      '.41441222214414.',
      '..414441144414..',
      '...4411111144...',
      '.....444444.....',
      '................',
    ]),
  },
  {
    id: 'bayern',
    nameAr: 'شعار بايرن ميونخ',
    nameEn: 'Bayern Munich',
    category: 'club',
    grid: makeGrid([
      '.....222222.....',
      '...2211111122...',
      '..212222222212..',
      '.21221144112212.',
      '.21211441144212.',
      '2121144114411212',
      '2124411441144212',
      '2124114411441212',
      '2121144114411212',
      '2121441144114212',
      '.21224411442212.',
      '.21221144112212.',
      '..212222222212..',
      '...2211111122...',
      '.....222222.....',
      '................',
    ]),
  },
  {
    id: 'ac_milan',
    nameAr: 'شعار ميلان',
    nameEn: 'AC Milan',
    category: 'club',
    grid: makeGrid([
      '......0000......',
      '....00111100....',
      '...0111111110...',
      '..010202112110..',
      '..010202112110..',
      '.01020202222210.',
      '.01020202222210.',
      '.01020201121110.',
      '.01020201121110.',
      '.01020201121110.',
      '..010202112110..',
      '..010202112110..',
      '...0111111110...',
      '....00111100....',
      '......0000......',
      '................',
    ]),
  },
  {
    id: 'juventus',
    nameAr: 'شعار يوفنتوس J',
    nameEn: 'Juventus J',
    category: 'club',
    grid: makeGrid([
      '................',
      '..000000000000..',
      '..011111111110..',
      '..010000000010..',
      '..010001100010..',
      '..010001100010..',
      '..010001100010..',
      '..010001100010..',
      '..010001100010..',
      '..010001100010..',
      '..010111100010..',
      '..010111000010..',
      '...0100000010...',
      '....01111110....',
      '.....000000.....',
      '................',
    ]),
  },
  {
    id: 'psg',
    nameAr: 'شعار باريس PSG',
    nameEn: 'Paris SG',
    category: 'club',
    grid: makeGrid([
      '.....999999.....',
      '...9911111199...',
      '..919999999919..',
      '.91999922999919.',
      '.91999922999919.',
      '9199992112999919',
      '9199992222999919',
      '9199922112299919',
      '9199921111299919',
      '9199221991229919',
      '.91922999922919.',
      '.91929966992919.',
      '..919996699919..',
      '...9911111199...',
      '.....999999.....',
      '................',
    ]),
  },
  {
    id: 'arsenal',
    nameAr: 'مدفع أرسنال',
    nameEn: 'Arsenal Crest',
    category: 'club',
    grid: makeGrid([
      '....77777777....',
      '..772222222277..',
      '.72222222222227.',
      '.72111111111127.',
      '.72222222222227.',
      '.72222777777227.',
      '.72277777777727.',
      '.72277777777227.',
      '.72222277222227.',
      '.72222777722227.',
      '..722277772227..',
      '..722227722227..',
      '...7222222227...',
      '....77222277....',
      '.....772277.....',
      '......7777......',
    ]),
  },
  {
    id: 'saudi_nt',
    nameAr: 'شعار الأخضر السعودي',
    nameEn: 'Saudi NT',
    category: 'nation',
    grid: makeGrid([
      '.....555555.....',
      '...5511111155...',
      '..515555555515..',
      '.51555111155515.',
      '.51551555515515.',
      '.51555511555515.',
      '.51555155155515.',
      '.51555555555515.',
      '.51511111111515.',
      '.51551111115515.',
      '..515555555515..',
      '..515111111515..',
      '...5155555515...',
      '....51155115....',
      '.....551155.....',
      '......5555......',
    ]),
  },
  {
    id: 'cr7_jersey',
    nameAr: 'قميص رونالدو 7',
    nameEn: 'CR7 #7 Jersey',
    category: 'player',
    grid: makeGrid([
      '...0000..0000...',
      '..011110011110..',
      '.01111111111110.',
      '0111111111111110',
      '0111011111101110',
      '0000011111100000',
      '....01000010....',
      '....01111010....',
      '....01110110....',
      '....01101110....',
      '....01011110....',
      '....01011110....',
      '....01111110....',
      '....06666660....',
      '....00000000....',
      '................',
    ]),
  },
  {
    id: 'messi_jersey',
    nameAr: 'قميص ميسي 10',
    nameEn: 'Messi #10 Jersey',
    category: 'player',
    grid: makeGrid([
      '...0000..0000...',
      '..044110011440..',
      '.04411444411440.',
      '0441144114411440',
      '0441044114401440',
      '0000044114400000',
      '....04994990....',
      '....01909090....',
      '....04909090....',
      '....04909090....',
      '....04909990....',
      '....04411440....',
      '....04411440....',
      '....00000000....',
      '................',
      '................',
    ]),
  },
  {
    id: 'world_cup',
    nameAr: 'كأس العالم',
    nameEn: 'World Cup Trophy',
    category: 'trophy',
    grid: makeGrid([
      '......6776......',
      '.....677776.....',
      '.....676676.....',
      '.....677776.....',
      '......7777......',
      '......6776......',
      '.....776677.....',
      '.....777777.....',
      '......7777......',
      '......6776......',
      '.....677776.....',
      '.....777777.....',
      '....77555577....',
      '....77777777....',
      '....05500550....',
      '...0000000000...',
    ]),
  },
  {
    id: 'classic_ball',
    nameAr: 'كرة القدم الكلاسيكية',
    nameEn: 'Classic Football',
    category: 'trophy',
    grid: makeGrid([
      '.....000000.....',
      '...0011111100...',
      '..011100001110..',
      '.01100000000110.',
      '.01101111110110.',
      '0100111001110010',
      '0111110000111110',
      '0111100000011110',
      '0111100000011110',
      '0100110000110010',
      '.01001111110010.',
      '.01100111100110.',
      '..011100001110..',
      '...0011111100...',
      '.....000000.....',
      '................',
    ]),
  },
];

const RECENT_PROMPT_IDS: string[] = [];

export function pickRandomLogoPrompt(): LogoBattlePrompt {
  const fresh = LOGO_PROMPTS.filter((p) => !RECENT_PROMPT_IDS.includes(p.id));
  const pool = fresh.length > 0 ? fresh : LOGO_PROMPTS;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  RECENT_PROMPT_IDS.push(chosen.id);
  if (RECENT_PROMPT_IDS.length > Math.min(12, LOGO_PROMPTS.length - 1)) {
    RECENT_PROMPT_IDS.shift();
  }
  return chosen;
}

export function sanitizeLogoGrid(raw: unknown): string {
  if (typeof raw !== 'string') return EMPTY_LOGO_GRID;
  let out = '';
  const n = Math.min(raw.length, LOGO_GRID_LEN);
  for (let i = 0; i < n; i++) {
    const ch = raw[i].toLowerCase();
    out += VALID_GRID_CHARS.has(ch) ? ch : '.';
  }
  if (out.length < LOGO_GRID_LEN) {
    out += '.'.repeat(LOGO_GRID_LEN - out.length);
  }
  return out;
}

export function isValidLogoVoteRating(val: unknown): val is LogoVoteRating {
  return (
    val === 'legendary' ||
    val === 'great' ||
    val === 'good' ||
    val === 'meh' ||
    val === 'bad'
  );
}
