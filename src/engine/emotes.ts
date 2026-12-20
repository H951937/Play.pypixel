import type { EmoteId } from '../types/game.ts';

export type EmoteCategory = 'normal' | 'cheer';

export type EmoteAnimKind =
  | 'VICTORY_JUMP'
  | 'SPIN'
  | 'HOP'
  | 'WOBBLE'
  | 'RING_PULSE'
  | 'HEART_FLOAT'
  | 'FLAG_WAVE'
  | 'SCARF_WAVE'
  | 'SCARF_TWIRL'
  | 'BOCA_WAVE'
  | 'TERRACE_CLAP';

export interface PixelEmoteDef {
  id: EmoteId;
  category: EmoteCategory;
  shortText: string;
  labelEn: string;
  labelAr: string;
  color: string;
  accentColor: string;
  anim: EmoteAnimKind;
  duration: number;
  bitmap: readonly string[];
  particleColors: readonly string[];
}

export const NORMAL_EMOTE_LIST: readonly PixelEmoteDef[] = [
  {
    id: 'GG',
    category: 'normal',
    shortText: 'GG!',
    labelEn: 'Good Game',
    labelAr: 'لعب رائع',
    color: '#22c55e',
    accentColor: '#fde047',
    anim: 'HOP',
    duration: 2.6,
    bitmap: [
      '..0000..',
      '.011110.',
      '01211210',
      '01111110',
      '01211210',
      '01122110',
      '.011110.',
      '..0000..',
    ],
    particleColors: ['#22c55e', '#86efac', '#fde047'],
  },
  {
    id: 'GOAL',
    category: 'normal',
    shortText: 'GOAL!',
    labelEn: 'Goal Celebration',
    labelAr: 'احتفال الهدف',
    color: '#facc15',
    accentColor: '#ffffff',
    anim: 'VICTORY_JUMP',
    duration: 2.6,
    bitmap: [
      '.000000.',
      '01122110',
      '01111110',
      '.011110.',
      '..0110..',
      '..0110..',
      '.011110.',
      '00000000',
    ],
    particleColors: ['#facc15', '#fde047', '#ffffff', '#f97316'],
  },
  {
    id: 'NICE',
    category: 'normal',
    shortText: 'NICE!',
    labelEn: 'Nice Shot',
    labelAr: 'تسديدة حلوة',
    color: '#38bdf8',
    accentColor: '#e0f2fe',
    anim: 'RING_PULSE',
    duration: 2.6,
    bitmap: [
      '...00...',
      '..0210..',
      '..0110..',
      '0001100.',
      '02111110',
      '02111110',
      '0001110.',
      '..0000..',
    ],
    particleColors: ['#38bdf8', '#7dd3fc', '#ffffff'],
  },
  {
    id: 'SIUUU',
    category: 'normal',
    shortText: 'SIUU!',
    labelEn: 'Spin Celebration',
    labelAr: 'احتفال الدوران',
    color: '#f97316',
    accentColor: '#fef08a',
    anim: 'SPIN',
    duration: 2.6,
    bitmap: [
      '..0220..',
      '.011110.',
      '02111120',
      '01122110',
      '.011110.',
      '..0110..',
      '.010010.',
      '010..010',
    ],
    particleColors: ['#f97316', '#facc15', '#fb7185', '#ffffff'],
  },
  {
    id: 'LOL',
    category: 'normal',
    shortText: 'HAHA!',
    labelEn: 'Laugh',
    labelAr: 'ضحك',
    color: '#a855f7',
    accentColor: '#f5d0fe',
    anim: 'HOP',
    duration: 2.6,
    bitmap: [
      '..0000..',
      '.011110.',
      '01011010',
      '01111110',
      '01222210',
      '01022010',
      '.011110.',
      '..0000..',
    ],
    particleColors: ['#a855f7', '#d8b4fe', '#facc15'],
  },
  {
    id: 'OOPS',
    category: 'normal',
    shortText: 'OOPS!',
    labelEn: 'Whoops!',
    labelAr: 'أوبس!',
    color: '#fb7185',
    accentColor: '#fecdd3',
    anim: 'WOBBLE',
    duration: 2.6,
    bitmap: [
      '..0000..',
      '.011110.',
      '01211210',
      '01111110',
      '01100110',
      '01100110',
      '.011110.',
      '..0000..',
    ],
    particleColors: ['#fb7185', '#fda4af', '#facc15'],
  },
  {
    id: 'PASS',
    category: 'normal',
    shortText: 'PASS!',
    labelEn: 'Pass Here!',
    labelAr: 'مرر لي!',
    color: '#34d399',
    accentColor: '#ecfdf5',
    anim: 'RING_PULSE',
    duration: 2.6,
    bitmap: [
      '..0000..',
      '.021120.',
      '02100120',
      '01022010',
      '01022010',
      '02100120',
      '.021120.',
      '..0000..',
    ],
    particleColors: ['#34d399', '#6ee7b7', '#ffffff'],
  },
  {
    id: 'GLHF',
    category: 'normal',
    shortText: 'GLHF!',
    labelEn: 'Good Luck',
    labelAr: 'حظاً موفقاً',
    color: '#ec4899',
    accentColor: '#fbcfe8',
    anim: 'HEART_FLOAT',
    duration: 2.6,
    bitmap: [
      '.00..00.',
      '01200110',
      '02111110',
      '01111110',
      '.011110.',
      '..0110..',
      '...00...',
      '........',
    ],
    particleColors: ['#ec4899', '#f472b6', '#ffffff'],
  },
];

export const CHEER_EMOTE_LIST: readonly PixelEmoteDef[] = [
  {
    id: 'CHEER_FLAG',
    category: 'cheer',
    shortText: 'FLAG',
    labelEn: 'Wave Flag',
    labelAr: 'رفرفة العلم',
    color: '#22c55e',
    accentColor: '#ffffff',
    anim: 'FLAG_WAVE',
    duration: 3.4,
    bitmap: [
      '02111110',
      '02122110',
      '02111110',
      '02000000',
      '02......',
      '02......',
      '02......',
      '00......',
    ],
    particleColors: ['#22c55e', '#ffffff', '#facc15'],
  },
  {
    id: 'CHEER_SCARF',
    category: 'cheer',
    shortText: 'SCARF',
    labelEn: 'Raise Scarf',
    labelAr: 'رفع الشال',
    color: '#38bdf8',
    accentColor: '#f8fafc',
    anim: 'SCARF_WAVE',
    duration: 3.4,
    bitmap: [
      '........',
      '00000000',
      '01211210',
      '01211210',
      '00000000',
      '02....20',
      '01....10',
      '........',
    ],
    particleColors: ['#38bdf8', '#ffffff', '#facc15'],
  },
  {
    id: 'CHEER_SCARF_TWIRL',
    category: 'cheer',
    shortText: 'TWIRL',
    labelEn: 'Twirl Scarf',
    labelAr: 'رفرفة الشال',
    color: '#06b6d4',
    accentColor: '#ffffff',
    anim: 'SCARF_TWIRL',
    duration: 3.4,
    bitmap: [
      '..0000..',
      '.012120.',
      '010..020',
      '02....10',
      '010..020',
      '.021210.',
      '..0000..',
      '........',
    ],
    particleColors: ['#06b6d4', '#ffffff', '#facc15'],
  },
  {
    id: 'CHEER_BOCA',
    category: 'cheer',
    shortText: 'SHAKE!',
    labelEn: 'Hand Shake',
    labelAr: 'هز يد',
    color: '#facc15',
    accentColor: '#1d4ed8',
    anim: 'BOCA_WAVE',
    duration: 3.4,
    bitmap: [
      '02....20',
      '010..010',
      '.010010.',
      '..0220..',
      '.011110.',
      '.022220.',
      '.01..10.',
      '.00..00.',
    ],
    particleColors: ['#facc15', '#1d4ed8', '#ffffff'],
  },
  {
    id: 'CHEER_CLAP',
    category: 'cheer',
    shortText: 'CHANT!',
    labelEn: 'Terrace Clap',
    labelAr: 'تشجيع المدرج',
    color: '#f97316',
    accentColor: '#fef08a',
    anim: 'TERRACE_CLAP',
    duration: 3.2,
    bitmap: [
      '.2.00.2.',
      '01022010',
      '.011110.',
      '..0110..',
      '.012210.',
      '.011110.',
      '..0110..',
      '.00..00.',
    ],
    particleColors: ['#f97316', '#fde047', '#ffffff'],
  },
];

export const EMOTE_LIST: readonly PixelEmoteDef[] = [...NORMAL_EMOTE_LIST, ...CHEER_EMOTE_LIST];

export const EMOTE_BY_ID: Record<EmoteId, PixelEmoteDef> = Object.fromEntries(
  EMOTE_LIST.map((e) => [e.id, e])
) as Record<EmoteId, PixelEmoteDef>;

export const VALID_EMOTE_IDS = new Set<string>(EMOTE_LIST.map((e) => e.id));
