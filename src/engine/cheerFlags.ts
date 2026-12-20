import type { CheerFlagId } from '../types/game.ts';

export interface CheerFlagDef {
  id: CheerFlagId;
  kind: 'club' | 'national';
  en: string;
  ar: string;
  scarfColors: readonly [string, string, string];
}

export const CHEER_FLAGS: readonly CheerFlagDef[] = [
  // Clubs (26 iconic clubs)
  {
    id: 'club_ahli_ksa',
    kind: 'club',
    en: 'Al-Ahli Saudi',
    ar: 'الأهلي السعودي',
    scarfColors: ['#15803d', '#ffffff', '#14532d'],
  },
  {
    id: 'club_hilal',
    kind: 'club',
    en: 'Al-Hilal',
    ar: 'الهلال',
    scarfColors: ['#1d4ed8', '#ffffff', '#60a5fa'],
  },
  {
    id: 'club_ittihad',
    kind: 'club',
    en: 'Al-Ittihad',
    ar: 'الاتحاد',
    scarfColors: ['#facc15', '#111827', '#ffffff'],
  },
  {
    id: 'club_nassr',
    kind: 'club',
    en: 'Al-Nassr',
    ar: 'النصر',
    scarfColors: ['#facc15', '#1e3a8a', '#ffffff'],
  },
  {
    id: 'club_shabab',
    kind: 'club',
    en: 'Al-Shabab',
    ar: 'الشباب',
    scarfColors: ['#111827', '#ffffff', '#f97316'],
  },
  {
    id: 'club_ahly_egy',
    kind: 'club',
    en: 'Al Ahly EG',
    ar: 'الأهلي المصري',
    scarfColors: ['#dc2626', '#ffffff', '#facc15'],
  },
  {
    id: 'club_zamalek',
    kind: 'club',
    en: 'Zamalek',
    ar: 'الزمالك',
    scarfColors: ['#ffffff', '#dc2626', '#111827'],
  },
  {
    id: 'club_raja',
    kind: 'club',
    en: 'Raja CA',
    ar: 'الرجاء المغربي',
    scarfColors: ['#16a34a', '#ffffff', '#facc15'],
  },
  {
    id: 'club_wydad',
    kind: 'club',
    en: 'Wydad AC',
    ar: 'الوداد المغربي',
    scarfColors: ['#dc2626', '#ffffff', '#facc15'],
  },
  {
    id: 'club_boca',
    kind: 'club',
    en: 'Boca Juniors',
    ar: 'بوكا جونيورز',
    scarfColors: ['#1e3a8a', '#facc15', '#ffffff'],
  },
  {
    id: 'club_river',
    kind: 'club',
    en: 'River Plate',
    ar: 'ريفر بليت',
    scarfColors: ['#ffffff', '#dc2626', '#111827'],
  },
  {
    id: 'club_flamengo',
    kind: 'club',
    en: 'Flamengo',
    ar: 'فلامنغو',
    scarfColors: ['#dc2626', '#111827', '#ffffff'],
  },
  {
    id: 'club_madrid',
    kind: 'club',
    en: 'Real Madrid',
    ar: 'ريال مدريد',
    scarfColors: ['#ffffff', '#eab308', '#6d28d9'],
  },
  {
    id: 'club_barca',
    kind: 'club',
    en: 'Barcelona',
    ar: 'برشلونة',
    scarfColors: ['#1d4ed8', '#a21caf', '#facc15'],
  },
  {
    id: 'club_atletico',
    kind: 'club',
    en: 'Atletico Madrid',
    ar: 'أتلتيكو مدريد',
    scarfColors: ['#dc2626', '#ffffff', '#1e3a8a'],
  },
  {
    id: 'club_liverpool',
    kind: 'club',
    en: 'Liverpool',
    ar: 'ليفربول',
    scarfColors: ['#dc2626', '#ffffff', '#facc15'],
  },
  {
    id: 'club_city',
    kind: 'club',
    en: 'Man City',
    ar: 'مانشستر سيتي',
    scarfColors: ['#38bdf8', '#ffffff', '#1e3a8a'],
  },
  {
    id: 'club_manutd',
    kind: 'club',
    en: 'Man United',
    ar: 'مانشستر يونايتد',
    scarfColors: ['#dc2626', '#111827', '#facc15'],
  },
  {
    id: 'club_arsenal',
    kind: 'club',
    en: 'Arsenal',
    ar: 'أرسنال',
    scarfColors: ['#dc2626', '#ffffff', '#eab308'],
  },
  {
    id: 'club_chelsea',
    kind: 'club',
    en: 'Chelsea',
    ar: 'تشيلسي',
    scarfColors: ['#1d4ed8', '#ffffff', '#facc15'],
  },
  {
    id: 'club_milan',
    kind: 'club',
    en: 'AC Milan',
    ar: 'ميلان',
    scarfColors: ['#dc2626', '#111827', '#ffffff'],
  },
  {
    id: 'club_inter',
    kind: 'club',
    en: 'Inter Milan',
    ar: 'إنتر ميلان',
    scarfColors: ['#1d4ed8', '#111827', '#facc15'],
  },
  {
    id: 'club_juve',
    kind: 'club',
    en: 'Juventus',
    ar: 'يوفنتوس',
    scarfColors: ['#111827', '#ffffff', '#facc15'],
  },
  {
    id: 'club_bayern',
    kind: 'club',
    en: 'Bayern Munich',
    ar: 'بايرن ميونخ',
    scarfColors: ['#dc2626', '#ffffff', '#2563eb'],
  },
  {
    id: 'club_psg',
    kind: 'club',
    en: 'PSG',
    ar: 'باريس سان جيرمان',
    scarfColors: ['#1e3a8a', '#dc2626', '#ffffff'],
  },
  {
    id: 'club_dortmund',
    kind: 'club',
    en: 'Dortmund',
    ar: 'بوروسيا دورتموند',
    scarfColors: ['#facc15', '#111827', '#ffffff'],
  },
  {
    id: 'club_taawoun',
    kind: 'club',
    en: 'Al-Taawoun',
    ar: 'التعاون',
    scarfColors: ['#facc15', '#1d4ed8', '#ffffff'],
  },
  {
    id: 'club_ettifaq',
    kind: 'club',
    en: 'Al-Ettifaq',
    ar: 'الاتفاق',
    scarfColors: ['#15803d', '#dc2626', '#ffffff'],
  },
  {
    id: 'club_fateh',
    kind: 'club',
    en: 'Al-Fateh',
    ar: 'الفتح',
    scarfColors: ['#1d4ed8', '#15803d', '#ffffff'],
  },
  {
    id: 'club_qadsiah',
    kind: 'club',
    en: 'Al-Qadsiah',
    ar: 'القادسية',
    scarfColors: ['#dc2626', '#facc15', '#111827'],
  },
  {
    id: 'club_ain',
    kind: 'club',
    en: 'Al-Ain',
    ar: 'العين الإماراتي',
    scarfColors: ['#6d28d9', '#ffffff', '#facc15'],
  },
  {
    id: 'club_sadd',
    kind: 'club',
    en: 'Al-Sadd',
    ar: 'السد القطري',
    scarfColors: ['#ffffff', '#111827', '#facc15'],
  },
  {
    id: 'club_rayyan',
    kind: 'club',
    en: 'Al-Rayyan',
    ar: 'الريان القطري',
    scarfColors: ['#dc2626', '#111827', '#ffffff'],
  },
  {
    id: 'club_esperance',
    kind: 'club',
    en: 'Esperance ST',
    ar: 'الترجي التونسي',
    scarfColors: ['#facc15', '#dc2626', '#111827'],
  },
  {
    id: 'club_farrabat',
    kind: 'club',
    en: 'AS FAR',
    ar: 'الجيش الملكي',
    scarfColors: ['#111827', '#dc2626', '#15803d'],
  },
  {
    id: 'club_sundowns',
    kind: 'club',
    en: 'Sundowns',
    ar: 'صن داونز',
    scarfColors: ['#facc15', '#15803d', '#1e3a8a'],
  },
  {
    id: 'club_palmeiras',
    kind: 'club',
    en: 'Palmeiras',
    ar: 'بالميراس',
    scarfColors: ['#15803d', '#ffffff', '#dc2626'],
  },
  {
    id: 'club_corinthians',
    kind: 'club',
    en: 'Corinthians',
    ar: 'كورينثيانز',
    scarfColors: ['#ffffff', '#111827', '#dc2626'],
  },
  {
    id: 'club_inter_miami',
    kind: 'club',
    en: 'Inter Miami',
    ar: 'إنتر ميامي',
    scarfColors: ['#f472b6', '#111827', '#ffffff'],
  },
  {
    id: 'club_tottenham',
    kind: 'club',
    en: 'Tottenham',
    ar: 'توتنهام',
    scarfColors: ['#ffffff', '#1e3a8a', '#38bdf8'],
  },
  {
    id: 'club_newcastle',
    kind: 'club',
    en: 'Newcastle',
    ar: 'نيوكاسل',
    scarfColors: ['#111827', '#ffffff', '#38bdf8'],
  },
  {
    id: 'club_villa',
    kind: 'club',
    en: 'Aston Villa',
    ar: 'أستون فيلا',
    scarfColors: ['#7f1d1d', '#38bdf8', '#facc15'],
  },
  {
    id: 'club_napoli',
    kind: 'club',
    en: 'Napoli',
    ar: 'نابولي',
    scarfColors: ['#0284c7', '#ffffff', '#1e3a8a'],
  },
  {
    id: 'club_roma',
    kind: 'club',
    en: 'AS Roma',
    ar: 'روما',
    scarfColors: ['#881337', '#f59e0b', '#ffffff'],
  },
  {
    id: 'club_leverkusen',
    kind: 'club',
    en: 'Leverkusen',
    ar: 'باير ليفركوزن',
    scarfColors: ['#111827', '#dc2626', '#ffffff'],
  },
  {
    id: 'club_leipzig',
    kind: 'club',
    en: 'RB Leipzig',
    ar: 'لايبزيغ',
    scarfColors: ['#ffffff', '#dc2626', '#1e3a8a'],
  },
  {
    id: 'club_marseille',
    kind: 'club',
    en: 'Marseille',
    ar: 'مارسيليا',
    scarfColors: ['#ffffff', '#38bdf8', '#facc15'],
  },
  {
    id: 'club_lyon',
    kind: 'club',
    en: 'Olympique Lyon',
    ar: 'أولمبيك ليون',
    scarfColors: ['#ffffff', '#1d4ed8', '#dc2626'],
  },
  {
    id: 'club_benfica',
    kind: 'club',
    en: 'Benfica',
    ar: 'بنفيكا',
    scarfColors: ['#dc2626', '#ffffff', '#facc15'],
  },
  {
    id: 'club_porto',
    kind: 'club',
    en: 'FC Porto',
    ar: 'بورتو',
    scarfColors: ['#1d4ed8', '#ffffff', '#facc15'],
  },
  {
    id: 'club_sporting',
    kind: 'club',
    en: 'Sporting CP',
    ar: 'سبورتينغ لشبونة',
    scarfColors: ['#15803d', '#ffffff', '#facc15'],
  },
  {
    id: 'club_ajax',
    kind: 'club',
    en: 'Ajax',
    ar: 'أياكس',
    scarfColors: ['#ffffff', '#dc2626', '#111827'],
  },
  {
    id: 'club_galatasaray',
    kind: 'club',
    en: 'Galatasaray',
    ar: 'غلطة سراي',
    scarfColors: ['#b91c1c', '#f59e0b', '#111827'],
  },
  {
    id: 'club_fenerbahce',
    kind: 'club',
    en: 'Fenerbahce',
    ar: 'فنربخشة',
    scarfColors: ['#1e3a8a', '#facc15', '#ffffff'],
  },

  // National Teams (45 iconic nations)
  {
    id: 'nt_ksa',
    kind: 'national',
    en: 'Saudi Arabia',
    ar: 'السعودية',
    scarfColors: ['#15803d', '#ffffff', '#14532d'],
  },
  {
    id: 'nt_egy',
    kind: 'national',
    en: 'Egypt',
    ar: 'مصر',
    scarfColors: ['#dc2626', '#ffffff', '#111827'],
  },
  {
    id: 'nt_mar',
    kind: 'national',
    en: 'Morocco',
    ar: 'المغرب',
    scarfColors: ['#b91c1c', '#15803d', '#ffffff'],
  },
  {
    id: 'nt_dza',
    kind: 'national',
    en: 'Algeria',
    ar: 'الجزائر',
    scarfColors: ['#15803d', '#ffffff', '#dc2626'],
  },
  {
    id: 'nt_tun',
    kind: 'national',
    en: 'Tunisia',
    ar: 'تونس',
    scarfColors: ['#dc2626', '#ffffff', '#991b1b'],
  },
  {
    id: 'nt_irq',
    kind: 'national',
    en: 'Iraq',
    ar: 'العراق',
    scarfColors: ['#dc2626', '#ffffff', '#15803d'],
  },
  {
    id: 'nt_jor',
    kind: 'national',
    en: 'Jordan',
    ar: 'الأردن',
    scarfColors: ['#111827', '#ffffff', '#dc2626'],
  },
  {
    id: 'nt_qat',
    kind: 'national',
    en: 'Qatar',
    ar: 'قطر',
    scarfColors: ['#7f1d1d', '#ffffff', '#450a0a'],
  },
  {
    id: 'nt_uae',
    kind: 'national',
    en: 'UAE',
    ar: 'الإمارات',
    scarfColors: ['#dc2626', '#15803d', '#ffffff'],
  },
  {
    id: 'nt_kwt',
    kind: 'national',
    en: 'Kuwait',
    ar: 'الكويت',
    scarfColors: ['#15803d', '#ffffff', '#dc2626'],
  },
  {
    id: 'nt_omn',
    kind: 'national',
    en: 'Oman',
    ar: 'عُمان',
    scarfColors: ['#dc2626', '#ffffff', '#15803d'],
  },
  {
    id: 'nt_bhr',
    kind: 'national',
    en: 'Bahrain',
    ar: 'البحرين',
    scarfColors: ['#dc2626', '#ffffff', '#991b1b'],
  },
  {
    id: 'nt_ps',
    kind: 'national',
    en: 'Palestine',
    ar: 'فلسطين',
    scarfColors: ['#111827', '#15803d', '#dc2626'],
  },
  {
    id: 'nt_ye',
    kind: 'national',
    en: 'Yemen',
    ar: 'اليمن',
    scarfColors: ['#dc2626', '#ffffff', '#111827'],
  },
  {
    id: 'nt_syr',
    kind: 'national',
    en: 'Syria',
    ar: 'سوريا',
    scarfColors: ['#15803d', '#ffffff', '#111827'],
  },
  {
    id: 'nt_lbn',
    kind: 'national',
    en: 'Lebanon',
    ar: 'لبنان',
    scarfColors: ['#dc2626', '#ffffff', '#15803d'],
  },
  {
    id: 'nt_lby',
    kind: 'national',
    en: 'Libya',
    ar: 'ليبيا',
    scarfColors: ['#dc2626', '#111827', '#15803d'],
  },
  {
    id: 'nt_sdn',
    kind: 'national',
    en: 'Sudan',
    ar: 'السودان',
    scarfColors: ['#dc2626', '#ffffff', '#15803d'],
  },
  {
    id: 'nt_arg',
    kind: 'national',
    en: 'Argentina',
    ar: 'الأرجنتين',
    scarfColors: ['#38bdf8', '#ffffff', '#facc15'],
  },
  {
    id: 'nt_bra',
    kind: 'national',
    en: 'Brazil',
    ar: 'البرازيل',
    scarfColors: ['#16a34a', '#facc15', '#1d4ed8'],
  },
  {
    id: 'nt_fra',
    kind: 'national',
    en: 'France',
    ar: 'فرنسا',
    scarfColors: ['#1d4ed8', '#ffffff', '#dc2626'],
  },
  {
    id: 'nt_esp',
    kind: 'national',
    en: 'Spain',
    ar: 'إسبانيا',
    scarfColors: ['#dc2626', '#facc15', '#7f1d1d'],
  },
  {
    id: 'nt_por',
    kind: 'national',
    en: 'Portugal',
    ar: 'البرتغال',
    scarfColors: ['#15803d', '#dc2626', '#facc15'],
  },
  {
    id: 'nt_ger',
    kind: 'national',
    en: 'Germany',
    ar: 'ألمانيا',
    scarfColors: ['#111827', '#dc2626', '#facc15'],
  },
  {
    id: 'nt_eng',
    kind: 'national',
    en: 'England',
    ar: 'إنجلترا',
    scarfColors: ['#ffffff', '#dc2626', '#1e3a8a'],
  },
  {
    id: 'nt_ita',
    kind: 'national',
    en: 'Italy',
    ar: 'إيطاليا',
    scarfColors: ['#15803d', '#ffffff', '#dc2626'],
  },
  {
    id: 'nt_ned',
    kind: 'national',
    en: 'Netherlands',
    ar: 'هولندا',
    scarfColors: ['#f97316', '#ffffff', '#1d4ed8'],
  },
  {
    id: 'nt_bel',
    kind: 'national',
    en: 'Belgium',
    ar: 'بلجيكا',
    scarfColors: ['#111827', '#facc15', '#dc2626'],
  },
  {
    id: 'nt_cro',
    kind: 'national',
    en: 'Croatia',
    ar: 'كرواتيا',
    scarfColors: ['#dc2626', '#ffffff', '#1d4ed8'],
  },
  {
    id: 'nt_sui',
    kind: 'national',
    en: 'Switzerland',
    ar: 'سويسرا',
    scarfColors: ['#dc2626', '#ffffff', '#991b1b'],
  },
  {
    id: 'nt_tur',
    kind: 'national',
    en: 'Turkey',
    ar: 'تركيا',
    scarfColors: ['#dc2626', '#ffffff', '#991b1b'],
  },
  {
    id: 'nt_col',
    kind: 'national',
    en: 'Colombia',
    ar: 'كولومبيا',
    scarfColors: ['#facc15', '#1d4ed8', '#dc2626'],
  },
  {
    id: 'nt_uru',
    kind: 'national',
    en: 'Uruguay',
    ar: 'أوروغواي',
    scarfColors: ['#38bdf8', '#ffffff', '#facc15'],
  },
  {
    id: 'nt_mex',
    kind: 'national',
    en: 'Mexico',
    ar: 'المكسيك',
    scarfColors: ['#15803d', '#ffffff', '#dc2626'],
  },
  {
    id: 'nt_usa',
    kind: 'national',
    en: 'USA',
    ar: 'أمريكا',
    scarfColors: ['#1e3a8a', '#dc2626', '#ffffff'],
  },
  {
    id: 'nt_can',
    kind: 'national',
    en: 'Canada',
    ar: 'كندا',
    scarfColors: ['#dc2626', '#ffffff', '#991b1b'],
  },
  {
    id: 'nt_jpn',
    kind: 'national',
    en: 'Japan',
    ar: 'اليابان',
    scarfColors: ['#ffffff', '#dc2626', '#1e3a8a'],
  },
  {
    id: 'nt_kor',
    kind: 'national',
    en: 'South Korea',
    ar: 'كوريا الجنوبية',
    scarfColors: ['#dc2626', '#1d4ed8', '#ffffff'],
  },
  {
    id: 'nt_irn',
    kind: 'national',
    en: 'Iran',
    ar: 'إيران',
    scarfColors: ['#15803d', '#ffffff', '#dc2626'],
  },
  {
    id: 'nt_sen',
    kind: 'national',
    en: 'Senegal',
    ar: 'السنغال',
    scarfColors: ['#15803d', '#facc15', '#dc2626'],
  },
  {
    id: 'nt_nga',
    kind: 'national',
    en: 'Nigeria',
    ar: 'نيجيريا',
    scarfColors: ['#15803d', '#ffffff', '#14532d'],
  },
  {
    id: 'nt_civ',
    kind: 'national',
    en: 'Ivory Coast',
    ar: 'ساحل العاج',
    scarfColors: ['#f97316', '#ffffff', '#15803d'],
  },
  {
    id: 'nt_cmr',
    kind: 'national',
    en: 'Cameroon',
    ar: 'الكاميرون',
    scarfColors: ['#15803d', '#dc2626', '#facc15'],
  },
  {
    id: 'nt_gha',
    kind: 'national',
    en: 'Ghana',
    ar: 'غانا',
    scarfColors: ['#dc2626', '#facc15', '#15803d'],
  },
  {
    id: 'nt_aus',
    kind: 'national',
    en: 'Australia',
    ar: 'أستراليا',
    scarfColors: ['#1e3a8a', '#facc15', '#ffffff'],
  },
];

export const DEFAULT_CHEER_FLAG_ID: CheerFlagId = 'club_ahli_ksa';

export const CHEER_FLAG_BY_ID: Record<CheerFlagId, CheerFlagDef> = Object.fromEntries(
  CHEER_FLAGS.map((f) => [f.id, f])
) as Record<CheerFlagId, CheerFlagDef>;

export const VALID_CHEER_FLAG_IDS = new Set<string>(CHEER_FLAGS.map((f) => f.id));

/**
 * Draws an authentic 28x18 pixel-art club or national flag onto a 2D canvas context.
 * Uses integer pixel coordinates (1x1 base grid scaled cleanly to target size).
 */
export function drawCheerFlagToCanvas(
  c: CanvasRenderingContext2D,
  id: CheerFlagId,
  width = 28,
  height = 18
): void {
  const sx = width / 28;
  const sy = height / 18;
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x * sx), Math.round(y * sy), Math.max(1, Math.round(w * sx)), Math.max(1, Math.round(h * sy)));
  };
  const tri = (col: string, maxW: number) => {
    for (let y = 0; y < 16; y++) {
      const span = Math.min(maxW, Math.min(y + 1, 16 - y));
      px(1, 1 + y, span, 1, col);
    }
  };
  const diagBand = (col: string, thickness: number) => {
    for (let x = 1; x <= 26; x++) {
      const cy = Math.round(1 + ((x - 1) / 25) * 15);
      for (let dy = -thickness; dy <= thickness; dy++) {
        const py = cy + dy;
        if (py >= 1 && py <= 16) px(x, py, 1, 1, col);
      }
    }
  };

  // Crisp 1px obsidian pixel outline
  px(0, 0, 28, 18, '#090b10');
  const iw = 26;
  const ih = 16;

  switch (id) {
    // --- SAUDI & ARAB CLUBS ---
    case 'club_ahli_ksa': {
      // Green & white quarters + white center shield crest with green palm & crossed swords
      px(1, 1, 13, 8, '#15803d');
      px(14, 1, 13, 8, '#f8fafc');
      px(1, 9, 13, 8, '#f8fafc');
      px(14, 9, 13, 8, '#15803d');
      // Center crest shield
      px(10, 4, 8, 10, '#090b10');
      px(11, 5, 6, 8, '#ffffff');
      px(12, 6, 4, 6, '#15803d');
      // Palm tree + crossed swords silhouette
      px(13, 6, 2, 1, '#ffffff');
      px(12, 7, 4, 1, '#facc15');
      px(13, 8, 2, 3, '#ffffff');
      px(12, 10, 4, 1, '#facc15');
      break;
    }
    case 'club_hilal': {
      // Royal blue & white vertical stripes + white Hilal crescent moon in center
      for (let i = 0; i < 6; i++) {
        px(1 + i * 4, 1, 4, ih, i % 2 === 0 ? '#1d4ed8' : '#f8fafc');
      }
      px(25, 1, 2, ih, '#1d4ed8');
      // Center cobalt circle + white crescent
      px(9, 4, 10, 10, '#090b10');
      px(10, 5, 8, 8, '#1e3a8a');
      px(11, 6, 5, 6, '#ffffff');
      px(13, 7, 4, 4, '#1e3a8a');
      px(11, 6, 2, 6, '#ffffff');
      break;
    }
    case 'club_ittihad': {
      // Bold yellow & black vertical tiger stripes + central "1" crest
      for (let i = 0; i < 7; i++) {
        px(1 + i * 4, 1, i === 6 ? 2 : 4, ih, i % 2 === 0 ? '#facc15' : '#111827');
      }
      px(10, 4, 8, 10, '#090b10');
      px(11, 5, 6, 8, '#facc15');
      px(12, 6, 4, 6, '#111827');
      px(13, 6, 2, 5, '#ffffff');
      px(12, 10, 4, 1, '#facc15');
      break;
    }
    case 'club_nassr': {
      // Bright yellow field + royal blue circular badge + gold peninsula + crown
      px(1, 1, iw, ih, '#facc15');
      px(1, 1, iw, 2, '#1e3a8a');
      px(1, 15, iw, 2, '#1e3a8a');
      px(9, 4, 10, 10, '#1e3a8a');
      px(10, 5, 8, 8, '#facc15');
      px(11, 6, 6, 6, '#1d4ed8');
      px(12, 8, 4, 3, '#facc15');
      px(12, 5, 4, 1, '#fde047');
      break;
    }
    case 'club_shabab': {
      // Black & white vertical halves with bold orange & white diagonal sash
      px(1, 1, 13, ih, '#111827');
      px(14, 1, 13, ih, '#f8fafc');
      diagBand('#f97316', 1);
      px(10, 5, 8, 8, '#090b10');
      px(11, 6, 6, 6, '#f97316');
      px(12, 7, 4, 4, '#ffffff');
      break;
    }
    case 'club_ahly_egy': {
      // Deep red field + central white/black eagle shield + gold championship stars
      px(1, 1, iw, ih, '#b91c1c');
      px(1, 1, iw, 2, '#dc2626');
      px(10, 4, 8, 9, '#090b10');
      px(11, 5, 6, 7, '#f8fafc');
      px(12, 6, 4, 4, '#111827');
      px(12, 10, 4, 2, '#dc2626');
      // 4 gold stars across top
      for (const sxStar of [4, 7, 20, 23]) {
        px(sxStar, 3, 2, 2, '#facc15');
      }
      break;
    }
    case 'club_zamalek': {
      // Pure crisp white field + iconic twin horizontal red bands
      px(1, 1, iw, ih, '#f8fafc');
      px(1, 6, iw, 2, '#dc2626');
      px(1, 10, iw, 2, '#dc2626');
      px(12, 7, 4, 4, '#111827');
      px(13, 8, 2, 2, '#facc15');
      break;
    }
    case 'club_raja': {
      px(1, 1, iw, ih, '#15803d');
      diagBand('#f8fafc', 1);
      px(10, 5, 8, 8, '#090b10');
      px(11, 6, 6, 6, '#facc15');
      px(12, 7, 4, 4, '#15803d');
      break;
    }
    case 'club_wydad': {
      px(1, 1, iw, ih, '#dc2626');
      px(1, 1, iw, 3, '#991b1b');
      px(10, 5, 8, 8, '#f8fafc');
      px(11, 6, 5, 6, '#dc2626');
      px(13, 7, 3, 4, '#f8fafc');
      px(14, 8, 2, 2, '#facc15');
      break;
    }

    // --- SOUTH AMERICAN CLUBS ---
    case 'club_boca': {
      // Deep royal/navy blue + iconic bold horizontal gold-yellow band + 3 gold stars
      px(1, 1, iw, 5, '#1e3a8a');
      px(1, 6, iw, 6, '#facc15');
      px(1, 12, iw, 5, '#1e3a8a');
      px(8, 2, 2, 2, '#fde047');
      px(13, 2, 2, 2, '#fde047');
      px(18, 2, 2, 2, '#fde047');
      // Subtle CABJ center emblem
      px(12, 7, 4, 4, '#1e3a8a');
      px(13, 8, 2, 2, '#facc15');
      break;
    }
    case 'club_river': {
      // Crisp white field + iconic bold crimson red diagonal sash
      px(1, 1, iw, ih, '#f8fafc');
      diagBand('#dc2626', 2);
      px(12, 7, 4, 4, '#111827');
      px(13, 8, 2, 2, '#ffffff');
      break;
    }
    case 'club_flamengo': {
      // Red & black horizontal hoops + red canton with white diamond accent
      for (let r = 0; r < 4; r++) {
        px(1, 1 + r * 4, iw, 4, r % 2 === 0 ? '#dc2626' : '#111827');
      }
      px(1, 1, 9, 8, '#b91c1c');
      px(3, 3, 5, 4, '#f8fafc');
      px(4, 4, 3, 2, '#111827');
      break;
    }

    // --- EUROPEAN GIANTS ---
    case 'club_madrid': {
      // Pure white field + royal purple/violet diagonal band + golden crown crest
      px(1, 1, iw, ih, '#f8fafc');
      diagBand('#7c3aed', 1);
      px(11, 5, 6, 8, '#eab308');
      px(12, 6, 4, 6, '#ffffff');
      px(12, 4, 4, 2, '#facc15');
      px(13, 7, 2, 4, '#1d4ed8');
      break;
    }
    case 'club_barca': {
      // Vertical Blaugrana stripes + Catalan Senyera canton
      for (let i = 0; i < 6; i++) {
        px(1 + i * 4, 1, 4, ih, i % 2 === 0 ? '#1d4ed8' : '#9f1239');
      }
      px(25, 1, 2, ih, '#1d4ed8');
      // Yellow/red Catalan corner canton
      px(1, 1, 8, 6, '#facc15');
      px(1, 2, 8, 1, '#dc2626');
      px(1, 4, 8, 1, '#dc2626');
      // Gold crest accent
      px(12, 6, 4, 6, '#facc15');
      px(13, 7, 2, 4, '#1d4ed8');
      break;
    }
    case 'club_atletico': {
      for (let i = 0; i < 6; i++) {
        px(1 + i * 4, 1, 4, ih, i % 2 === 0 ? '#dc2626' : '#f8fafc');
      }
      px(25, 1, 2, ih, '#dc2626');
      px(1, 1, 10, 8, '#1e3a8a');
      px(3, 2, 2, 2, '#ffffff');
      px(7, 2, 2, 2, '#ffffff');
      px(5, 5, 2, 2, '#ffffff');
      break;
    }
    case 'club_liverpool': {
      px(1, 1, iw, ih, '#b91c1c');
      px(1, 1, iw, 2, '#dc2626');
      px(1, 15, iw, 2, '#dc2626');
      // White/Gold Liver Bird center silhouette + eternal flames
      px(11, 4, 6, 9, '#f8fafc');
      px(12, 5, 4, 2, '#facc15');
      px(13, 7, 3, 4, '#f8fafc');
      px(6, 7, 2, 4, '#facc15');
      px(20, 7, 2, 4, '#facc15');
      break;
    }
    case 'club_city': {
      px(1, 1, iw, ih, '#38bdf8');
      diagBand('#1e3a8a', 1);
      px(10, 5, 8, 8, '#ffffff');
      px(11, 6, 6, 6, '#38bdf8');
      px(12, 7, 4, 3, '#facc15');
      break;
    }
    case 'club_manutd': {
      px(1, 1, iw, ih, '#dc2626');
      px(1, 13, iw, 4, '#111827');
      px(10, 4, 8, 8, '#facc15');
      px(11, 5, 6, 6, '#dc2626');
      px(12, 6, 4, 4, '#facc15');
      break;
    }
    case 'club_arsenal': {
      px(1, 1, 5, ih, '#f8fafc');
      px(22, 1, 5, ih, '#f8fafc');
      px(6, 1, 16, ih, '#dc2626');
      // Gold cannon facing right
      px(9, 7, 8, 3, '#facc15');
      px(15, 6, 3, 2, '#fde047');
      px(11, 9, 4, 3, '#eab308');
      break;
    }
    case 'club_chelsea': {
      px(1, 1, iw, ih, '#1d4ed8');
      px(9, 4, 10, 10, '#f8fafc');
      px(10, 5, 8, 8, '#1e40af');
      px(12, 6, 4, 6, '#facc15');
      break;
    }
    case 'club_milan': {
      // Rossoneri red & black vertical stripes + white oval St. George cross badge
      for (let i = 0; i < 6; i++) {
        px(1 + i * 4, 1, 4, ih, i % 2 === 0 ? '#dc2626' : '#111827');
      }
      px(25, 1, 2, ih, '#dc2626');
      px(10, 4, 8, 10, '#090b10');
      px(11, 5, 6, 8, '#ffffff');
      px(13, 5, 2, 8, '#dc2626');
      px(11, 8, 6, 2, '#dc2626');
      break;
    }
    case 'club_inter': {
      // Nerazzurri black & royal blue vertical stripes + gold star & blue/white badge
      for (let i = 0; i < 6; i++) {
        px(1 + i * 4, 1, 4, ih, i % 2 === 0 ? '#111827' : '#1d4ed8');
      }
      px(25, 1, 2, ih, '#111827');
      px(10, 5, 8, 8, '#facc15');
      px(11, 6, 6, 6, '#1d4ed8');
      px(12, 7, 4, 4, '#ffffff');
      px(13, 2, 2, 2, '#facc15');
      break;
    }
    case 'club_juve': {
      // Bianconeri black & white stripes + 3 gold stars
      for (let i = 0; i < 6; i++) {
        px(1 + i * 4, 1, 4, ih, i % 2 === 0 ? '#111827' : '#f8fafc');
      }
      px(25, 1, 2, ih, '#111827');
      px(8, 3, 2, 2, '#facc15');
      px(13, 3, 2, 2, '#facc15');
      px(18, 3, 2, 2, '#facc15');
      px(11, 6, 6, 6, '#111827');
      px(12, 7, 4, 4, '#f8fafc');
      break;
    }
    case 'club_bayern': {
      // Bavarian red field + central white/blue lozenge circle
      px(1, 1, iw, ih, '#dc2626');
      px(9, 4, 10, 10, '#f8fafc');
      px(10, 5, 8, 8, '#2563eb');
      px(10, 5, 4, 4, '#ffffff');
      px(14, 9, 4, 4, '#ffffff');
      px(12, 7, 4, 4, '#38bdf8');
      break;
    }
    case 'club_psg': {
      // Midnight navy + bold central red stripe with crisp white borders
      px(1, 1, iw, ih, '#1e3a8a');
      px(10, 1, 8, ih, '#ffffff');
      px(11, 1, 6, ih, '#dc2626');
      px(13, 5, 2, 6, '#facc15');
      break;
    }
    case 'club_dortmund': {
      px(1, 1, iw, ih, '#facc15');
      diagBand('#111827', 2);
      px(10, 4, 8, 10, '#111827');
      px(11, 5, 6, 8, '#facc15');
      px(12, 7, 4, 4, '#111827');
      break;
    }
    case 'club_taawoun': {
      px(1, 1, iw, ih, '#facc15');
      px(1, 5, iw, 8, '#1d4ed8');
      px(10, 4, 8, 10, '#ffffff');
      px(11, 5, 6, 8, '#1d4ed8');
      px(12, 7, 4, 4, '#facc15');
      break;
    }
    case 'club_ettifaq': {
      px(1, 1, 13, ih, '#15803d');
      px(14, 1, 13, ih, '#dc2626');
      px(10, 4, 8, 10, '#f8fafc');
      px(11, 5, 6, 8, '#15803d');
      px(13, 6, 2, 6, '#dc2626');
      break;
    }
    case 'club_fateh': {
      px(1, 1, iw, ih, '#1d4ed8');
      px(1, 6, iw, 6, '#15803d');
      px(10, 5, 8, 8, '#ffffff');
      px(11, 6, 6, 6, '#1d4ed8');
      px(12, 8, 4, 2, '#15803d');
      break;
    }
    case 'club_qadsiah': {
      px(1, 1, iw, ih, '#dc2626');
      px(1, 1, iw, 3, '#facc15');
      px(1, 14, iw, 3, '#facc15');
      px(10, 4, 8, 10, '#111827');
      px(11, 5, 6, 8, '#facc15');
      px(12, 7, 4, 4, '#dc2626');
      break;
    }
    case 'club_ain': {
      px(1, 1, iw, ih, '#6d28d9');
      px(10, 1, 8, ih, '#f8fafc');
      px(11, 5, 6, 8, '#6d28d9');
      px(12, 6, 4, 6, '#facc15');
      break;
    }
    case 'club_sadd': {
      px(1, 1, iw, ih, '#f8fafc');
      px(1, 1, iw, 3, '#111827');
      px(10, 5, 8, 8, '#111827');
      px(11, 6, 6, 6, '#f8fafc');
      px(13, 7, 2, 4, '#facc15');
      break;
    }
    case 'club_rayyan': {
      for (let i = 0; i < 6; i++) {
        px(1 + i * 4, 1, 4, ih, i % 2 === 0 ? '#dc2626' : '#111827');
      }
      px(25, 1, 2, ih, '#dc2626');
      px(10, 5, 8, 8, '#f8fafc');
      px(11, 6, 6, 6, '#dc2626');
      break;
    }
    case 'club_esperance': {
      for (let i = 0; i < 6; i++) {
        px(1 + i * 4, 1, 4, ih, i % 2 === 0 ? '#facc15' : '#dc2626');
      }
      px(25, 1, 2, ih, '#facc15');
      px(10, 5, 8, 8, '#111827');
      px(11, 6, 6, 6, '#facc15');
      px(12, 7, 4, 4, '#dc2626');
      break;
    }
    case 'club_farrabat': {
      px(1, 1, iw, 5, '#111827');
      px(1, 6, iw, 6, '#dc2626');
      px(1, 12, iw, 5, '#15803d');
      px(11, 5, 6, 8, '#facc15');
      px(12, 6, 4, 6, '#111827');
      break;
    }
    case 'club_sundowns': {
      px(1, 1, iw, ih, '#facc15');
      px(1, 13, iw, 4, '#15803d');
      px(10, 4, 8, 8, '#1e3a8a');
      px(11, 5, 6, 6, '#facc15');
      px(12, 6, 4, 4, '#15803d');
      break;
    }
    case 'club_palmeiras': {
      px(1, 1, iw, ih, '#15803d');
      px(9, 4, 10, 10, '#f8fafc');
      px(10, 5, 8, 8, '#15803d');
      px(12, 6, 4, 6, '#f8fafc');
      px(13, 3, 2, 1, '#dc2626');
      break;
    }
    case 'club_corinthians': {
      px(1, 1, iw, ih, '#f8fafc');
      for (let i = 0; i < 4; i++) {
        px(3 + i * 6, 1, 2, ih, '#111827');
      }
      px(10, 5, 8, 8, '#111827');
      px(11, 6, 6, 6, '#f8fafc');
      px(12, 7, 4, 4, '#dc2626');
      break;
    }
    case 'club_inter_miami': {
      px(1, 1, iw, ih, '#f472b6');
      px(1, 1, iw, 2, '#111827');
      px(1, 15, iw, 2, '#111827');
      px(10, 4, 8, 10, '#111827');
      px(11, 5, 6, 8, '#f472b6');
      px(12, 6, 4, 6, '#f8fafc');
      break;
    }
    case 'club_tottenham': {
      px(1, 1, iw, ih, '#f8fafc');
      px(1, 13, iw, 4, '#1e3a8a');
      px(12, 4, 4, 8, '#1e3a8a');
      px(11, 9, 6, 3, '#1e3a8a');
      px(13, 4, 2, 5, '#38bdf8');
      break;
    }
    case 'club_newcastle': {
      for (let i = 0; i < 6; i++) {
        px(1 + i * 4, 1, 4, ih, i % 2 === 0 ? '#111827' : '#f8fafc');
      }
      px(25, 1, 2, ih, '#111827');
      px(10, 5, 8, 8, '#38bdf8');
      px(11, 6, 6, 6, '#111827');
      px(12, 7, 4, 4, '#facc15');
      break;
    }
    case 'club_villa': {
      px(1, 1, iw, ih, '#7f1d1d');
      px(1, 1, 5, ih, '#38bdf8');
      px(22, 1, 5, ih, '#38bdf8');
      px(10, 4, 8, 10, '#38bdf8');
      px(11, 5, 6, 8, '#7f1d1d');
      px(12, 6, 4, 6, '#facc15');
      break;
    }
    case 'club_napoli': {
      px(1, 1, iw, ih, '#0284c7');
      px(10, 4, 8, 10, '#1e3a8a');
      px(11, 5, 6, 8, '#f8fafc');
      px(12, 6, 4, 6, '#0284c7');
      px(13, 7, 2, 4, '#ffffff');
      break;
    }
    case 'club_roma': {
      px(1, 1, iw, 8, '#881337');
      px(1, 9, iw, 8, '#f59e0b');
      px(10, 4, 8, 10, '#881337');
      px(11, 5, 6, 8, '#f59e0b');
      px(12, 6, 4, 6, '#111827');
      break;
    }
    case 'club_leverkusen': {
      px(1, 1, iw, ih, '#111827');
      diagBand('#dc2626', 2);
      px(10, 5, 8, 8, '#ffffff');
      px(11, 6, 6, 6, '#dc2626');
      px(12, 7, 4, 4, '#111827');
      break;
    }
    case 'club_leipzig': {
      px(1, 1, iw, ih, '#f8fafc');
      px(1, 1, iw, 3, '#dc2626');
      px(1, 14, iw, 3, '#1e3a8a');
      px(9, 6, 4, 4, '#dc2626');
      px(15, 6, 4, 4, '#dc2626');
      px(13, 7, 2, 2, '#facc15');
      break;
    }
    case 'club_marseille': {
      px(1, 1, iw, ih, '#f8fafc');
      diagBand('#38bdf8', 2);
      px(11, 5, 6, 8, '#38bdf8');
      px(12, 6, 4, 6, '#f8fafc');
      px(13, 3, 2, 2, '#facc15');
      break;
    }
    case 'club_lyon': {
      px(1, 1, iw, ih, '#f8fafc');
      px(10, 1, 4, ih, '#1d4ed8');
      px(14, 1, 4, ih, '#dc2626');
      px(11, 5, 6, 8, '#facc15');
      px(12, 6, 4, 6, '#1d4ed8');
      break;
    }
    case 'club_benfica': {
      px(1, 1, iw, ih, '#dc2626');
      px(10, 4, 8, 10, '#f8fafc');
      px(11, 5, 6, 8, '#dc2626');
      px(12, 6, 4, 4, '#facc15');
      break;
    }
    case 'club_porto': {
      for (let i = 0; i < 6; i++) {
        px(1 + i * 4, 1, 4, ih, i % 2 === 0 ? '#1d4ed8' : '#f8fafc');
      }
      px(25, 1, 2, ih, '#1d4ed8');
      px(10, 5, 8, 8, '#facc15');
      px(11, 6, 6, 6, '#1d4ed8');
      px(12, 7, 4, 4, '#ffffff');
      break;
    }
    case 'club_sporting': {
      for (let r = 0; r < 4; r++) {
        px(1, 1 + r * 4, iw, 4, r % 2 === 0 ? '#15803d' : '#f8fafc');
      }
      px(10, 4, 8, 10, '#15803d');
      px(11, 5, 6, 8, '#facc15');
      break;
    }
    case 'club_ajax': {
      px(1, 1, 7, ih, '#f8fafc');
      px(8, 1, 12, ih, '#dc2626');
      px(20, 1, 7, ih, '#f8fafc');
      px(11, 5, 6, 8, '#f8fafc');
      px(12, 6, 4, 6, '#111827');
      break;
    }
    case 'club_galatasaray': {
      px(1, 1, 13, ih, '#f59e0b');
      px(14, 1, 13, ih, '#b91c1c');
      px(10, 5, 8, 8, '#111827');
      px(11, 6, 3, 6, '#f59e0b');
      px(14, 6, 3, 6, '#b91c1c');
      break;
    }
    case 'club_fenerbahce': {
      for (let i = 0; i < 6; i++) {
        px(1 + i * 4, 1, 4, ih, i % 2 === 0 ? '#1e3a8a' : '#facc15');
      }
      px(25, 1, 2, ih, '#1e3a8a');
      px(10, 5, 8, 8, '#f8fafc');
      px(11, 6, 6, 6, '#15803d');
      px(12, 7, 4, 4, '#facc15');
      break;
    }

    // --- NATIONAL TEAMS ---
    case 'nt_ksa': {
      px(1, 1, iw, ih, '#15803d');
      px(6, 5, 16, 1, '#ffffff');
      px(7, 6, 2, 2, '#ffffff');
      px(11, 6, 3, 2, '#ffffff');
      px(16, 6, 2, 2, '#ffffff');
      px(20, 6, 2, 2, '#ffffff');
      px(6, 8, 16, 1, '#f8fafc');
      px(7, 11, 14, 1, '#ffffff');
      px(19, 10, 2, 3, '#ffffff');
      break;
    }
    case 'nt_egy': {
      px(1, 1, iw, 5, '#dc2626');
      px(1, 6, iw, 6, '#f8fafc');
      px(1, 12, iw, 5, '#111827');
      px(12, 7, 4, 4, '#ca8a04');
      px(13, 8, 2, 2, '#fde047');
      break;
    }
    case 'nt_mar': {
      px(1, 1, iw, ih, '#b91c1c');
      px(13, 4, 2, 10, '#15803d');
      px(9, 7, 10, 2, '#15803d');
      px(11, 6, 6, 6, '#22c55e');
      px(12, 7, 4, 4, '#b91c1c');
      break;
    }
    case 'nt_dza': {
      px(1, 1, 13, ih, '#15803d');
      px(14, 1, 13, ih, '#f8fafc');
      px(10, 5, 6, 8, '#dc2626');
      px(12, 6, 5, 6, '#f8fafc');
      px(14, 8, 2, 2, '#dc2626');
      break;
    }
    case 'nt_tun': {
      px(1, 1, iw, ih, '#dc2626');
      px(9, 4, 10, 10, '#ffffff');
      px(11, 6, 5, 6, '#dc2626');
      px(13, 7, 4, 4, '#ffffff');
      px(14, 8, 2, 2, '#dc2626');
      break;
    }
    case 'nt_irq': {
      px(1, 1, iw, 5, '#dc2626');
      px(1, 6, iw, 6, '#f8fafc');
      px(1, 12, iw, 5, '#111827');
      px(7, 8, 3, 2, '#15803d');
      px(12, 8, 4, 2, '#15803d');
      px(18, 8, 3, 2, '#15803d');
      break;
    }
    case 'nt_jor': {
      px(1, 1, iw, 5, '#111827');
      px(1, 6, iw, 6, '#f8fafc');
      px(1, 12, iw, 5, '#15803d');
      tri('#dc2626', 9);
      px(3, 8, 2, 2, '#ffffff');
      break;
    }
    case 'nt_qat': {
      px(1, 1, iw, ih, '#7f1d1d');
      px(1, 1, 7, ih, '#f8fafc');
      for (let y = 1; y < ih; y += 3) {
        px(8, 1 + y, 2, 1, '#f8fafc');
      }
      break;
    }
    case 'nt_uae': {
      px(7, 1, 20, 5, '#15803d');
      px(7, 6, 20, 6, '#f8fafc');
      px(7, 12, 20, 5, '#111827');
      px(1, 1, 6, ih, '#dc2626');
      break;
    }
    case 'nt_kwt': {
      px(1, 1, iw, 5, '#15803d');
      px(1, 6, iw, 6, '#f8fafc');
      px(1, 12, iw, 5, '#dc2626');
      for (let y = 0; y < ih; y++) {
        const edge = Math.min(y, ih - 1 - y);
        const span = Math.min(8, 3 + edge);
        px(1, 1 + y, span, 1, '#111827');
      }
      break;
    }
    case 'nt_omn': {
      px(7, 1, 20, 5, '#f8fafc');
      px(7, 6, 20, 6, '#dc2626');
      px(7, 12, 20, 5, '#15803d');
      px(1, 1, 6, ih, '#dc2626');
      px(2, 3, 3, 3, '#f8fafc');
      break;
    }
    case 'nt_bhr': {
      px(1, 1, iw, ih, '#dc2626');
      px(1, 1, 7, ih, '#f8fafc');
      for (let y = 1; y < ih; y += 3) {
        px(8, 1 + y, 2, 1, '#f8fafc');
      }
      break;
    }
    case 'nt_ps': {
      px(1, 1, iw, 5, '#111827');
      px(1, 6, iw, 6, '#f8fafc');
      px(1, 12, iw, 5, '#15803d');
      tri('#dc2626', 9);
      break;
    }
    case 'nt_ye': {
      px(1, 1, iw, 5, '#dc2626');
      px(1, 6, iw, 6, '#f8fafc');
      px(1, 12, iw, 5, '#111827');
      break;
    }
    case 'nt_syr': {
      px(1, 1, iw, 5, '#15803d');
      px(1, 6, iw, 6, '#f8fafc');
      px(1, 12, iw, 5, '#111827');
      px(8, 8, 2, 2, '#dc2626');
      px(13, 8, 2, 2, '#dc2626');
      px(18, 8, 2, 2, '#dc2626');
      break;
    }
    case 'nt_lbn': {
      px(1, 1, iw, 4, '#dc2626');
      px(1, 5, iw, 8, '#f8fafc');
      px(1, 13, iw, 4, '#dc2626');
      px(12, 6, 4, 4, '#15803d');
      px(11, 8, 6, 2, '#15803d');
      px(13, 10, 2, 2, '#15803d');
      break;
    }
    case 'nt_lby': {
      px(1, 1, iw, 4, '#dc2626');
      px(1, 5, iw, 8, '#111827');
      px(1, 13, iw, 4, '#15803d');
      px(12, 7, 3, 4, '#f8fafc');
      px(13, 8, 2, 2, '#111827');
      px(15, 8, 2, 2, '#f8fafc');
      break;
    }
    case 'nt_sdn': {
      px(1, 1, iw, 5, '#dc2626');
      px(1, 6, iw, 6, '#f8fafc');
      px(1, 12, iw, 5, '#111827');
      tri('#15803d', 9);
      break;
    }
    case 'nt_arg': {
      px(1, 1, iw, 5, '#38bdf8');
      px(1, 6, iw, 6, '#f8fafc');
      px(1, 12, iw, 5, '#38bdf8');
      px(12, 7, 4, 4, '#facc15');
      px(13, 8, 2, 2, '#ca8a04');
      break;
    }
    case 'nt_bra': {
      px(1, 1, iw, ih, '#16a34a');
      for (let r = 0; r < 6; r++) {
        const wDia = 4 + r * 3;
        px(14 - Math.floor(wDia / 2), 3 + r, wDia, 1, '#facc15');
        px(14 - Math.floor(wDia / 2), 14 - r, wDia, 1, '#facc15');
      }
      px(11, 6, 6, 6, '#1d4ed8');
      px(11, 8, 6, 2, '#ffffff');
      break;
    }
    case 'nt_fra': {
      px(1, 1, 9, ih, '#1d4ed8');
      px(10, 1, 8, ih, '#f8fafc');
      px(18, 1, 9, ih, '#dc2626');
      break;
    }
    case 'nt_esp': {
      px(1, 1, iw, 4, '#dc2626');
      px(1, 5, iw, 8, '#facc15');
      px(1, 13, iw, 4, '#dc2626');
      px(7, 6, 4, 6, '#b91c1c');
      px(8, 7, 2, 4, '#facc15');
      break;
    }
    case 'nt_por': {
      px(1, 1, 10, ih, '#15803d');
      px(11, 1, 16, ih, '#dc2626');
      px(8, 6, 6, 6, '#facc15');
      px(9, 7, 4, 4, '#ffffff');
      px(10, 8, 2, 2, '#1d4ed8');
      break;
    }
    case 'nt_ger': {
      px(1, 1, iw, 5, '#111827');
      px(1, 6, iw, 6, '#dc2626');
      px(1, 12, iw, 5, '#facc15');
      break;
    }
    case 'nt_eng': {
      px(1, 1, iw, ih, '#f8fafc');
      px(12, 1, 4, ih, '#dc2626');
      px(1, 7, iw, 4, '#dc2626');
      break;
    }
    case 'nt_ita': {
      px(1, 1, 9, ih, '#15803d');
      px(10, 1, 8, ih, '#f8fafc');
      px(18, 1, 9, ih, '#dc2626');
      break;
    }
    case 'nt_ned': {
      px(1, 1, iw, 5, '#dc2626');
      px(1, 6, iw, 6, '#f8fafc');
      px(1, 12, iw, 5, '#1d4ed8');
      break;
    }
    case 'nt_bel': {
      px(1, 1, 9, ih, '#111827');
      px(10, 1, 8, ih, '#facc15');
      px(18, 1, 9, ih, '#dc2626');
      break;
    }
    case 'nt_cro': {
      px(1, 1, iw, 5, '#dc2626');
      px(1, 6, iw, 6, '#f8fafc');
      px(1, 12, iw, 5, '#1d4ed8');
      px(11, 6, 6, 6, '#f8fafc');
      px(11, 6, 2, 2, '#dc2626');
      px(15, 6, 2, 2, '#dc2626');
      px(13, 8, 2, 2, '#dc2626');
      px(11, 10, 2, 2, '#dc2626');
      px(15, 10, 2, 2, '#dc2626');
      break;
    }
    case 'nt_sui': {
      px(1, 1, iw, ih, '#dc2626');
      px(12, 4, 4, 10, '#f8fafc');
      px(9, 7, 10, 4, '#f8fafc');
      break;
    }
    case 'nt_tur': {
      px(1, 1, iw, ih, '#dc2626');
      px(8, 5, 6, 8, '#f8fafc');
      px(10, 6, 5, 6, '#dc2626');
      px(15, 8, 2, 2, '#f8fafc');
      break;
    }
    case 'nt_col': {
      px(1, 1, iw, 8, '#facc15');
      px(1, 9, iw, 4, '#1d4ed8');
      px(1, 13, iw, 4, '#dc2626');
      break;
    }
    case 'nt_uru': {
      px(1, 1, iw, ih, '#f8fafc');
      px(1, 3, iw, 2, '#0284c7');
      px(1, 7, iw, 2, '#0284c7');
      px(1, 11, iw, 2, '#0284c7');
      px(1, 15, iw, 2, '#0284c7');
      px(1, 1, 9, 8, '#f8fafc');
      px(3, 3, 5, 4, '#facc15');
      break;
    }
    case 'nt_mex': {
      px(1, 1, 9, ih, '#15803d');
      px(10, 1, 8, ih, '#f8fafc');
      px(18, 1, 9, ih, '#dc2626');
      px(12, 7, 4, 4, '#78350f');
      px(13, 8, 2, 2, '#facc15');
      break;
    }
    case 'nt_usa': {
      for (let r = 0; r < 6; r++) {
        px(1, 1 + r * 3, iw, 2, r % 2 === 0 ? '#dc2626' : '#f8fafc');
      }
      px(1, 1, 11, 9, '#1e3a8a');
      for (const sxStar of [3, 6, 9]) {
        px(sxStar, 3, 1, 1, '#f8fafc');
        px(sxStar, 6, 1, 1, '#f8fafc');
      }
      break;
    }
    case 'nt_can': {
      px(1, 1, 6, ih, '#dc2626');
      px(7, 1, 14, ih, '#f8fafc');
      px(21, 1, 6, ih, '#dc2626');
      px(12, 5, 4, 6, '#dc2626');
      px(10, 7, 8, 3, '#dc2626');
      px(13, 11, 2, 2, '#dc2626');
      break;
    }
    case 'nt_jpn': {
      px(1, 1, iw, ih, '#f8fafc');
      px(10, 5, 8, 8, '#dc2626');
      px(11, 4, 6, 10, '#dc2626');
      break;
    }
    case 'nt_kor': {
      px(1, 1, iw, ih, '#f8fafc');
      px(11, 5, 6, 4, '#dc2626');
      px(11, 9, 6, 4, '#1d4ed8');
      px(4, 3, 3, 2, '#111827');
      px(21, 3, 3, 2, '#111827');
      px(4, 13, 3, 2, '#111827');
      px(21, 13, 3, 2, '#111827');
      break;
    }
    case 'nt_irn': {
      px(1, 1, iw, 5, '#15803d');
      px(1, 6, iw, 6, '#f8fafc');
      px(1, 12, iw, 5, '#dc2626');
      px(12, 7, 4, 4, '#dc2626');
      break;
    }
    case 'nt_sen': {
      px(1, 1, 9, ih, '#15803d');
      px(10, 1, 8, ih, '#facc15');
      px(18, 1, 9, ih, '#dc2626');
      px(12, 7, 4, 4, '#15803d');
      break;
    }
    case 'nt_nga': {
      px(1, 1, 9, ih, '#15803d');
      px(10, 1, 8, ih, '#f8fafc');
      px(18, 1, 9, ih, '#15803d');
      break;
    }
    case 'nt_civ': {
      px(1, 1, 9, ih, '#f97316');
      px(10, 1, 8, ih, '#f8fafc');
      px(18, 1, 9, ih, '#15803d');
      break;
    }
    case 'nt_cmr': {
      px(1, 1, 9, ih, '#15803d');
      px(10, 1, 8, ih, '#dc2626');
      px(18, 1, 9, ih, '#facc15');
      px(13, 8, 2, 2, '#facc15');
      break;
    }
    case 'nt_gha': {
      px(1, 1, iw, 5, '#dc2626');
      px(1, 6, iw, 6, '#facc15');
      px(1, 12, iw, 5, '#15803d');
      px(12, 7, 4, 4, '#111827');
      break;
    }
    case 'nt_aus': {
      px(1, 1, iw, ih, '#1e3a8a');
      px(1, 1, 10, 7, '#1d4ed8');
      px(4, 1, 2, 7, '#dc2626');
      px(1, 3, 10, 2, '#dc2626');
      px(18, 5, 2, 2, '#f8fafc');
      px(21, 9, 2, 2, '#f8fafc');
      px(17, 12, 2, 2, '#f8fafc');
      px(5, 11, 3, 3, '#f8fafc');
      break;
    }
  }
}
