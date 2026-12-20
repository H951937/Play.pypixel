import type { HairStyleId, HatId, KitId } from '../types/game.ts';

export type KitCategory = 'solid' | 'club' | 'national';

export type KitPattern =
  | 'solid'
  | 'hilal_dunes'
  | 'nassr_stamp'
  | 'ittihad_claw'
  | 'ahli_armor'
  | 'madrid_ivy_pink'
  | 'barca_tonal'
  | 'city_fade'
  | 'liverpool_maroon'
  | 'milan_classic'
  | 'psg_hechter'
  | 'juve_polo'
  | 'bayern_pinstripe'
  | 'arsenal_20'
  | 'chelsea_gold'
  | 'manutd_polo'
  | 'inter_tailor'
  | 'dortmund_clean'
  | 'atletico_stripes'
  | 'spurs_lilywhite'
  | 'napoli_azzurro'
  | 'shabab_sash'
  | 'ahly_egy_crown'
  | 'hilal_away_white'
  | 'madrid_away_navy'
  | 'ksa_heritage'
  | 'arg_3tone'
  | 'bra_1970'
  | 'fra_copper'
  | 'por_waves'
  | 'esp_pinstripe'
  | 'mar_atlas'
  | 'egy_pharaoh'
  | 'ger_diamond'
  | 'jpn_horizon'
  | 'eng_three_lions'
  | 'ned_crimson'
  | 'ita_laurel'
  | 'bel_gothic'
  | 'col_tricolor'
  | 'uru_celeste'
  | 'mex_aztec'
  | 'usa_stripes'
  | 'kor_tiger'
  | 'dza_emerald'
  | 'tun_geo'
  | 'irq_lions'
  | 'jor_nashama'
  | 'qat_annabi';

export interface KitDefinition {
  id: KitId;
  category: KitCategory;
  en: string;
  ar: string;
  primary: string;
  secondary: string;
  trim: string;
  accent?: string;
  pattern: KitPattern;
}

export const KIT_LIST: KitDefinition[] = [
  {
    id: 'solid',
    category: 'solid',
    en: 'Classic Color',
    ar: 'لون كلاسيكي',
    primary: '#22c55e',
    secondary: '#15803d',
    trim: '#ffffff',
    pattern: 'solid',
  },
  // Clubs — Authentic 2026–27 Home Kits (Zero Logos / Zero Crests)
  {
    id: 'club_hilal',
    category: 'club',
    en: 'Al-Hilal 26/27',
    ar: 'الهلال 26/27',
    primary: '#1d4ed8',
    secondary: '#1e3a8a',
    trim: '#f8fafc',
    accent: '#2563eb',
    pattern: 'hilal_dunes',
  },
  {
    id: 'club_nassr',
    category: 'club',
    en: 'Al-Nassr 26/27',
    ar: 'النصر 26/27',
    primary: '#facc15',
    secondary: '#0f172a',
    trim: '#eab308',
    accent: '#1e293b',
    pattern: 'nassr_stamp',
  },
  {
    id: 'club_ittihad',
    category: 'club',
    en: 'Al-Ittihad 26/27',
    ar: 'الاتحاد 26/27',
    primary: '#facc15',
    secondary: '#111827',
    trim: '#f8fafc',
    accent: '#ca8a04',
    pattern: 'ittihad_claw',
  },
  {
    id: 'club_ahli_ksa',
    category: 'club',
    en: 'Al-Ahli 26/27',
    ar: 'الأهلي 26/27',
    primary: '#15803d',
    secondary: '#f8fafc',
    trim: '#14532d',
    accent: '#166534',
    pattern: 'ahli_armor',
  },
  {
    id: 'club_madrid',
    category: 'club',
    en: 'Madrid 26/27',
    ar: 'ريال مدريد 26/27',
    primary: '#f8fafc',
    secondary: '#14532d',
    trim: '#ec4899',
    accent: '#e2e8f0',
    pattern: 'madrid_ivy_pink',
  },
  {
    id: 'club_barca',
    category: 'club',
    en: 'Barcelona 26/27',
    ar: 'برشلونة 26/27',
    primary: '#1e3a8a',
    secondary: '#991b1b',
    trim: '#0f172a',
    accent: '#facc15',
    pattern: 'barca_tonal',
  },
  {
    id: 'club_city',
    category: 'club',
    en: 'Man City 26/27',
    ar: 'مان سيتي 26/27',
    primary: '#38bdf8',
    secondary: '#0284c7',
    trim: '#f8fafc',
    accent: '#bae6fd',
    pattern: 'city_fade',
  },
  {
    id: 'club_liverpool',
    category: 'club',
    en: 'Liverpool 26/27',
    ar: 'ليفربول 26/27',
    primary: '#881337',
    secondary: '#9f1239',
    trim: '#f8fafc',
    pattern: 'liverpool_maroon',
  },
  {
    id: 'club_milan',
    category: 'club',
    en: 'AC Milan 26/27',
    ar: 'ميلان 26/27',
    primary: '#dc2626',
    secondary: '#111827',
    trim: '#ef4444',
    pattern: 'milan_classic',
  },
  {
    id: 'club_psg',
    category: 'club',
    en: 'PSG 26/27',
    ar: 'باريس 26/27',
    primary: '#2563eb',
    secondary: '#dc2626',
    trim: '#f8fafc',
    pattern: 'psg_hechter',
  },
  {
    id: 'club_juve',
    category: 'club',
    en: 'Juventus 26/27',
    ar: 'يوفنتوس 26/27',
    primary: '#111827',
    secondary: '#f8fafc',
    trim: '#eab308',
    pattern: 'juve_polo',
  },
  {
    id: 'club_bayern',
    category: 'club',
    en: 'Bayern 26/27',
    ar: 'بايرن 26/27',
    primary: '#dc2626',
    secondary: '#b91c1c',
    trim: '#f8fafc',
    pattern: 'bayern_pinstripe',
  },
  {
    id: 'club_arsenal',
    category: 'club',
    en: 'Arsenal 26/27',
    ar: 'أرسنال 26/27',
    primary: '#dc2626',
    secondary: '#f8fafc',
    trim: '#7f1d1d',
    pattern: 'arsenal_20',
  },
  {
    id: 'club_chelsea',
    category: 'club',
    en: 'Chelsea 26/27',
    ar: 'تشيلسي 26/27',
    primary: '#1d4ed8',
    secondary: '#1e40af',
    trim: '#eab308',
    accent: '#2563eb',
    pattern: 'chelsea_gold',
  },
  {
    id: 'club_manutd',
    category: 'club',
    en: 'Man Utd 26/27',
    ar: 'مان يونايتد 26/27',
    primary: '#dc2626',
    secondary: '#f8fafc',
    trim: '#111827',
    pattern: 'manutd_polo',
  },
  {
    id: 'club_inter',
    category: 'club',
    en: 'Inter 26/27',
    ar: 'إنتر ميلان 26/27',
    primary: '#1d4ed8',
    secondary: '#111827',
    trim: '#facc15',
    pattern: 'inter_tailor',
  },
  {
    id: 'club_dortmund',
    category: 'club',
    en: 'Dortmund 26/27',
    ar: 'دورتموند 26/27',
    primary: '#facc15',
    secondary: '#111827',
    trim: '#eab308',
    pattern: 'dortmund_clean',
  },
  {
    id: 'club_atletico',
    category: 'club',
    en: 'Atletico 26/27',
    ar: 'أتلتيكو مدريد 26/27',
    primary: '#dc2626',
    secondary: '#f8fafc',
    trim: '#1e3a8a',
    pattern: 'atletico_stripes',
  },
  {
    id: 'club_tottenham',
    category: 'club',
    en: 'Spurs 26/27',
    ar: 'توتنهام 26/27',
    primary: '#f8fafc',
    secondary: '#0f172a',
    trim: '#38bdf8',
    pattern: 'spurs_lilywhite',
  },
  {
    id: 'club_napoli',
    category: 'club',
    en: 'Napoli 26/27',
    ar: 'نابولي 26/27',
    primary: '#0ea5e9',
    secondary: '#f8fafc',
    trim: '#0f172a',
    pattern: 'napoli_azzurro',
  },
  {
    id: 'club_shabab',
    category: 'club',
    en: 'Al-Shabab 26/27',
    ar: 'الشباب 26/27',
    primary: '#111827',
    secondary: '#f8fafc',
    trim: '#f97316',
    pattern: 'shabab_sash',
  },
  {
    id: 'club_ahly_egy',
    category: 'club',
    en: 'Al Ahly EG 26/27',
    ar: 'الأهلي المصري 26/27',
    primary: '#b91c1c',
    secondary: '#991b1b',
    trim: '#facc15',
    accent: '#f8fafc',
    pattern: 'ahly_egy_crown',
  },
  {
    id: 'club_hilal_away',
    category: 'club',
    en: 'Al-Hilal Away 26',
    ar: 'الهلال الاحتياطي 26',
    primary: '#f8fafc',
    secondary: '#1d4ed8',
    trim: '#e2e8f0',
    accent: '#3b82f6',
    pattern: 'hilal_away_white',
  },
  {
    id: 'club_madrid_away',
    category: 'club',
    en: 'Madrid Away 26',
    ar: 'ريال مدريد الاحتياطي 26',
    primary: '#0f172a',
    secondary: '#1e293b',
    trim: '#14b8a6',
    accent: '#ec4899',
    pattern: 'madrid_away_navy',
  },
  // National Teams — Authentic 2026 World Cup Home Kits (Zero Logos / Zero Crests)
  {
    id: 'nt_ksa',
    category: 'national',
    en: 'Saudi Arabia 26',
    ar: 'السعودية 26',
    primary: '#14532d',
    secondary: '#7c3aed',
    trim: '#facc15',
    accent: '#166534',
    pattern: 'ksa_heritage',
  },
  {
    id: 'nt_arg',
    category: 'national',
    en: 'Argentina 26',
    ar: 'الأرجنتين 26',
    primary: '#f8fafc',
    secondary: '#38bdf8',
    trim: '#0284c7',
    accent: '#1e3a8a',
    pattern: 'arg_3tone',
  },
  {
    id: 'nt_bra',
    category: 'national',
    en: 'Brazil 26',
    ar: 'البرازيل 26',
    primary: '#facc15',
    secondary: '#15803d',
    trim: '#eab308',
    pattern: 'bra_1970',
  },
  {
    id: 'nt_fra',
    category: 'national',
    en: 'France 26',
    ar: 'فرنسا 26',
    primary: '#1e3a8a',
    secondary: '#d97706',
    trim: '#f8fafc',
    accent: '#b45309',
    pattern: 'fra_copper',
  },
  {
    id: 'nt_por',
    category: 'national',
    en: 'Portugal 26',
    ar: 'البرتغال 26',
    primary: '#dc2626',
    secondary: '#15803d',
    trim: '#f8fafc',
    accent: '#991b1b',
    pattern: 'por_waves',
  },
  {
    id: 'nt_esp',
    category: 'national',
    en: 'Spain 26',
    ar: 'إسبانيا 26',
    primary: '#dc2626',
    secondary: '#1e3a8a',
    trim: '#facc15',
    pattern: 'esp_pinstripe',
  },
  {
    id: 'nt_mar',
    category: 'national',
    en: 'Morocco 26',
    ar: 'المغرب 26',
    primary: '#b91c1c',
    secondary: '#15803d',
    trim: '#facc15',
    accent: '#f8fafc',
    pattern: 'mar_atlas',
  },
  {
    id: 'nt_egy',
    category: 'national',
    en: 'Egypt 26',
    ar: 'مصر 26',
    primary: '#dc2626',
    secondary: '#111827',
    trim: '#facc15',
    accent: '#991b1b',
    pattern: 'egy_pharaoh',
  },
  {
    id: 'nt_ger',
    category: 'national',
    en: 'Germany 26',
    ar: 'ألمانيا 26',
    primary: '#f8fafc',
    secondary: '#111827',
    trim: '#dc2626',
    accent: '#facc15',
    pattern: 'ger_diamond',
  },
  {
    id: 'nt_jpn',
    category: 'national',
    en: 'Japan 26',
    ar: 'اليابان 26',
    primary: '#1e3a8a',
    secondary: '#60a5fa',
    trim: '#93c5fd',
    accent: '#f8fafc',
    pattern: 'jpn_horizon',
  },
  {
    id: 'nt_eng',
    category: 'national',
    en: 'England 26',
    ar: 'إنجلترا 26',
    primary: '#f8fafc',
    secondary: '#0f172a',
    trim: '#dc2626',
    accent: '#e2e8f0',
    pattern: 'eng_three_lions',
  },
  {
    id: 'nt_ned',
    category: 'national',
    en: 'Netherlands 26',
    ar: 'هولندا 26',
    primary: '#f97316',
    secondary: '#111827',
    trim: '#ea580c',
    pattern: 'ned_crimson',
  },
  {
    id: 'nt_ita',
    category: 'national',
    en: 'Italy 26',
    ar: 'إيطاليا 26',
    primary: '#1d4ed8',
    secondary: '#1e40af',
    trim: '#facc15',
    pattern: 'ita_laurel',
  },
  {
    id: 'nt_bel',
    category: 'national',
    en: 'Belgium 26',
    ar: 'بلجيكا 26',
    primary: '#dc2626',
    secondary: '#991b1b',
    trim: '#111827',
    accent: '#facc15',
    pattern: 'bel_gothic',
  },
  {
    id: 'nt_col',
    category: 'national',
    en: 'Colombia 26',
    ar: 'كولومبيا 26',
    primary: '#facc15',
    secondary: '#1d4ed8',
    trim: '#dc2626',
    pattern: 'col_tricolor',
  },
  {
    id: 'nt_uru',
    category: 'national',
    en: 'Uruguay 26',
    ar: 'أوروغواي 26',
    primary: '#38bdf8',
    secondary: '#f8fafc',
    trim: '#0f172a',
    pattern: 'uru_celeste',
  },
  {
    id: 'nt_mex',
    category: 'national',
    en: 'Mexico 26',
    ar: 'المكسيك 26',
    primary: '#15803d',
    secondary: '#166534',
    trim: '#dc2626',
    accent: '#f8fafc',
    pattern: 'mex_aztec',
  },
  {
    id: 'nt_usa',
    category: 'national',
    en: 'USA 26',
    ar: 'أمريكا 26',
    primary: '#f8fafc',
    secondary: '#1e3a8a',
    trim: '#dc2626',
    pattern: 'usa_stripes',
  },
  {
    id: 'nt_kor',
    category: 'national',
    en: 'South Korea 26',
    ar: 'كوريا الجنوبية 26',
    primary: '#e11d48',
    secondary: '#0f172a',
    trim: '#2dd4bf',
    pattern: 'kor_tiger',
  },
  {
    id: 'nt_dza',
    category: 'national',
    en: 'Algeria 26',
    ar: 'الجزائر 26',
    primary: '#f8fafc',
    secondary: '#15803d',
    trim: '#dc2626',
    pattern: 'dza_emerald',
  },
  {
    id: 'nt_tun',
    category: 'national',
    en: 'Tunisia 26',
    ar: 'تونس 26',
    primary: '#dc2626',
    secondary: '#b91c1c',
    trim: '#f8fafc',
    pattern: 'tun_geo',
  },
  {
    id: 'nt_irq',
    category: 'national',
    en: 'Iraq 26',
    ar: 'العراق 26',
    primary: '#15803d',
    secondary: '#f8fafc',
    trim: '#111827',
    accent: '#facc15',
    pattern: 'irq_lions',
  },
  {
    id: 'nt_jor',
    category: 'national',
    en: 'Jordan 26',
    ar: 'الأردن 26',
    primary: '#b91c1c',
    secondary: '#111827',
    trim: '#15803d',
    accent: '#f8fafc',
    pattern: 'jor_nashama',
  },
  {
    id: 'nt_qat',
    category: 'national',
    en: 'Qatar 26',
    ar: 'قطر 26',
    primary: '#7f1d1d',
    secondary: '#991b1b',
    trim: '#f8fafc',
    pattern: 'qat_annabi',
  },
];

export const KIT_BY_ID: Record<KitId, KitDefinition> = KIT_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<KitId, KitDefinition>
);

export const VALID_KIT_IDS = new Set<string>(KIT_LIST.map((k) => k.id));

/** Resolve authentic 2026/27 club or 2026 national jersey pixel color (without logos) */
export function resolveKitPixelColor(
  gx: number,
  gy: number,
  hw: number,
  kitDef: KitDefinition,
  fallbackColor: string
): string {
  const { primary, secondary, trim, accent, pattern } = kitDef;
  const isSideEdge = gx === -(hw - 1) || gx === hw - 2;
  const isCollarEdge = gy === -1 && (gx === -1 || gx === 0);

  switch (pattern) {
    case 'solid':
      return fallbackColor;

    case 'hilal_dunes': {
      // Deep blue with flowing desert sand-dune tonal waves + white crew collar & cuff
      if (isCollarEdge || gy === 7) return trim;
      if (gy === -1 && isSideEdge) return trim;
      const wave = ((gx * 2 + gy) & 3) === 0 || (gy >= 3 && gx + gy === 5);
      if (wave) return accent || primary;
      if (gy >= 4 && ((gx - gy + 8) % 3 === 0)) return secondary;
      return primary;
    }

    case 'nassr_stamp': {
      // Impact yellow + subtle stamp motif + dark navy collar & cuff trim
      if (gy === -1 || (isSideEdge && gy <= 1) || gy === 7) return secondary;
      if (
        (gx === -2 || gx === 1) &&
        gy >= 1 &&
        gy <= 5 &&
        (gy === 1 || gy === 5 || (gy & 1) === 1)
      ) {
        return trim;
      }
      if (gy === 2 && gx >= -1 && gx <= 0) return trim;
      return primary;
    }

    case 'ittihad_claw': {
      // Tour Yellow & Black wide vertical stripes with tiger-claw jagged slash on lower torso
      if (gy === -1) return secondary;
      if (gy >= 4 && ((gx + gy) % 3 === 0 || (gy === 6 && gx < 1 && gx > -3))) {
        return secondary;
      }
      const colBand = Math.floor((gx + 4) / 2);
      if (gy === 7 && colBand % 2 === 0) return accent || primary;
      return colBand % 2 === 0 ? secondary : primary;
    }

    case 'ahli_armor': {
      // Rich green armor chevron + clean white raglan sleeves/side panels + dark green collar
      if (gy === -1 && isCollarEdge) return trim;
      if ((gy <= 1 && isSideEdge) || (gy >= 2 && gy <= 5 && isSideEdge)) return secondary;
      if (Math.abs(gx + 0.5) <= 2.5 && gy >= 1 && gy <= 5 && ((Math.floor(Math.abs(gx + 0.5)) + gy) & 1) === 0) {
        return accent || trim;
      }
      if (gy === 7) return trim;
      return primary;
    }

    case 'madrid_ivy_pink': {
      // Pure White base, Dark Green (Aurora Ivy) collar & hem cuff, Bold Pink shoulder stripes
      if (gy === -1 && isCollarEdge) return secondary;
      if ((gy === -1 || gy === 0) && isSideEdge) return trim; // Pink shoulder 3-stripes
      if (gy === 7) return secondary; // Dark green hem trim
      if (gy === 3 && ((gx & 1) === 0)) return accent || primary;
      return primary;
    }

    case 'barca_tonal': {
      // Multi-tone Blaugrana stripes (Red & Blue shades) + Dark Navy collar & Mineral Gold pip
      if (gy === -1) return isCollarEdge ? trim : trim;
      if (gy === 0 && gx === 0) return accent || trim;
      if (gy === 7) return trim;
      const band = Math.floor((gx + 4) / 2);
      if (band % 2 === 0) {
        return (gx & 1) === 0 ? primary : '#1d4ed8';
      }
      return (gx & 1) === 0 ? secondary : '#be123c';
    }

    case 'city_fade': {
      // Vertical gradient: darker sky shoulders -> sky torso -> pure white bottom + white collar
      if (gy === -1) return trim;
      if (gy === 0) return secondary;
      if (gy === 1 || gy === 2) return primary;
      if (gy === 3 || gy === 4) return accent || '#7dd3fc';
      if (gy === 5) return '#bae6fd';
      return trim; // gy 6 & 7 crisp white fade
    }

    case 'liverpool_maroon': {
      // Active Maroon base with 89-91 geometric diamond/line pattern + crisp white collar & shoulder stripes
      if (gy === -1) return trim;
      if (gy === 0 && isSideEdge) return trim;
      if (gy === 7) return trim;
      if (gy >= 1 && gy <= 5 && ((Math.abs(gx + gy) % 3 === 0) || (Math.abs(gx - gy) % 4 === 0))) {
        return secondary;
      }
      return primary;
    }

    case 'milan_classic': {
      // Bold thick Red & Black stripes + Black collar & thin Red trim
      if (gy === -1) return secondary;
      if (gy === 7) return trim;
      const stripe = Math.floor((gx + 4) / 2);
      return stripe % 2 === 0 ? secondary : primary;
    }

    case 'psg_hechter': {
      // Vibrant Old Royal Blue + extra-wide centralized Red stripe bordered in crisp White
      if (gx >= -1 && gx <= 0) return secondary;
      if (gx === -2 || gx === 1) return trim;
      if (gy === -1 && isSideEdge) return primary;
      return primary;
    }

    case 'juve_polo': {
      // Uniform Black & White vertical stripes + Retro White polo collar + Gold accent
      if (gy === -1) return secondary;
      if (gy === 0 && isCollarEdge) return trim;
      if (gy === 7) return trim;
      return (gx & 1) === 0 ? primary : secondary;
    }

    case 'bayern_pinstripe': {
      // Vibrant Red with subtle deep-red tonal stripes + crisp White collar & hem
      if (gy === -1 || gy === 7) return trim;
      return (gx & 1) === 0 ? primary : secondary;
    }

    case 'ksa_heritage': {
      // Deep Saudi Green + Royal Gold + distinctive Purple/Lavender shoulder & geometric door accents
      if (gy === -1) return isCollarEdge ? trim : secondary;
      if (gy === 0 && isSideEdge) return secondary;
      if (gy === 7) return trim;
      if (gy >= 2 && gy <= 4 && (gx === -2 || gx === 1)) return accent || primary;
      if (gy === 3 && (gx === -1 || gx === 0)) return accent || primary;
      return primary;
    }

    case 'arg_3tone': {
      // Classic White & multi-tone Sky Blue vertical stripes (fade across bands) + Navy collar
      if (gy === -1 && isCollarEdge) return accent || trim;
      const band = Math.floor((gx + 4) / 2);
      if (band % 2 === 0) return primary;
      if (gy >= 2 && gy <= 4) return trim;
      return secondary;
    }

    case 'bra_1970': {
      // Canary Yellow + subtle tonal jacquard + Emerald Green collar & cuff trim
      if (gy === -1 && isCollarEdge) return secondary;
      if (gy === 0 && isCollarEdge) return secondary;
      if (gy === 7) return secondary;
      if (gy >= 2 && gy <= 5 && ((gx + gy) & 1) === 0) return trim;
      return primary;
    }

    case 'fra_copper': {
      // Deep Game Royal Navy + White polo collar + Metallic Copper accents
      if (gy === -1) return isCollarEdge ? trim : primary;
      if (gy === 0 && isSideEdge) return secondary;
      if (gy === 1 && isCollarEdge) return secondary;
      if (gy === 7) return secondary;
      return primary;
    }

    case 'por_waves': {
      // Puma Red + flowing ocean wave pattern + Emerald Green collar/hem + White edge
      if (gy === -1) return isCollarEdge ? secondary : trim;
      if (gy === 7) return secondary;
      if (gy >= 1 && gy <= 5 && ((gx + gy * 2) & 3) === 0) return accent || primary;
      return primary;
    }

    case 'esp_pinstripe': {
      // Deep Red + thin repeating Yellow pinstripes + Navy Blue sleeves/collar
      if (gy === -1) return secondary;
      if (gy <= 2 && isSideEdge) return secondary;
      if (gy === 0 && isSideEdge) return trim;
      if (gy === 7) return secondary;
      return (gx & 1) === 0 ? primary : ((gy & 1) === 0 ? primary : trim);
    }

    case 'mar_atlas': {
      // Atlas Crimson Red + Emerald Green side panels + Gold/White geometric collar & hem
      if (gy === -1) return isCollarEdge ? trim : secondary;
      if (isSideEdge && gy >= 0 && gy <= 6) return secondary;
      if (gy === 7) return (gx & 1) === 0 ? trim : secondary;
      return primary;
    }

    case 'egy_pharaoh': {
      // Intense Red + subtle pyramid chevron across chest + Black collar/sides + Gold neckline
      if (gy === -1) return isCollarEdge ? trim : secondary;
      if (isSideEdge && gy >= 0 && gy <= 6) return secondary;
      if (gy >= 1 && gy <= 3 && Math.abs(gx + 0.5) <= gy) return accent || primary;
      if (gy === 7) return secondary;
      return primary;
    }

    case 'ger_diamond': {
      // Crisp White + iconic Black-Red-Gold chevron/diamond V-band across upper chest
      if (gy === -1) return secondary; // Black top edge
      if (gy === 0) {
        return Math.abs(gx + 0.5) <= 1 ? trim : secondary;
      }
      if (gy === 1) {
        return Math.abs(gx + 0.5) <= 1.5 ? trim : primary;
      }
      if (gy === 2 && Math.abs(gx + 0.5) <= 1.5) return accent || trim;
      if (gy === 7) return secondary;
      return primary;
    }

    case 'jpn_horizon': {
      // Deep Samurai Navy + Ash-Blue horizon bands across chest + White collar detail
      if (gy === -1 && isCollarEdge) return accent || trim;
      if (gy === 2 || gy === 4) return secondary;
      if (gy === 3) return trim;
      return primary;
    }

    case 'arsenal_20': {
      // Arsenal 26/27: Red body, crisp white sleeves/sides, darker burgundy collar & trim
      if (gy === -1) return trim;
      if (isSideEdge && gy <= 4) return secondary;
      if (gy === 7) return trim;
      if (gy === 0 && isCollarEdge) return secondary;
      return primary;
    }

    case 'chelsea_gold': {
      // Chelsea 26/27: Bright Blue with Midwest Gold polo collar & cuff + tonal jacquard
      if (gy === -1 && isCollarEdge) return trim;
      if (gy === 0 && isCollarEdge) return trim;
      if (gy === 7) return trim;
      if (gy >= 1 && gy <= 5 && ((gx + gy) & 1) === 0) return accent || secondary;
      return primary;
    }

    case 'manutd_polo': {
      // Man Utd 26/27: Manchester Red + white & black striped polo collar & cuffs
      if (gy === -1) return isCollarEdge ? secondary : trim;
      if (gy === 0 && isCollarEdge) return trim;
      if (gy === 7) return (gx & 1) === 0 ? secondary : trim;
      return primary;
    }

    case 'inter_tailor': {
      // Inter 26/27: Black & Lyon Blue jagged vertical stripes + black polo + gold trim
      if (gy === -1) return secondary;
      if (gy === 0 && isCollarEdge) return trim;
      if (gy === 7) return trim;
      const offset = (gy & 1) === 0 ? 0 : 1;
      return ((gx + offset + 4) % 3 === 0) ? secondary : primary;
    }

    case 'dortmund_clean': {
      // Dortmund 26/27: Vibrant BVB Yellow + clean black crew collar, shoulder tip & hem
      if (gy === -1) return secondary;
      if (gy === 0 && isSideEdge) return secondary;
      if (gy === 7) return secondary;
      if (gy >= 2 && gy <= 4 && ((gx & 1) === 0)) return trim;
      return primary;
    }

    case 'atletico_stripes': {
      // Atletico 26/27: Classic Red & White vertical stripes + Navy collar & hem
      if (gy === -1 || gy === 7) return trim;
      const stripe = Math.floor((gx + 4) / 2);
      return stripe % 2 === 0 ? primary : secondary;
    }

    case 'spurs_lilywhite': {
      // Spurs 26/27: Pure Lilywhite + dark navy shoulders/collar & ice-blue trim
      if (gy === -1) return secondary;
      if (gy <= 1 && isSideEdge) return secondary;
      if (gy === 0 && isCollarEdge) return trim;
      if (gy === 7) return secondary;
      return primary;
    }

    case 'napoli_azzurro': {
      // Napoli 26/27: Sky Azzurro blue + crisp white V-collar & cuffs + dark navy edge
      if (gy === -1) return secondary;
      if (gy === 0 && isCollarEdge) return secondary;
      if (gy === 7) return trim;
      if (gy === 0 && isSideEdge) return trim;
      return primary;
    }

    case 'shabab_sash': {
      // Al-Shabab 26/27: Black & White diagonal sash + subtle orange trim
      if (gy === -1) return isCollarEdge ? trim : primary;
      if (gy === 7) return trim;
      if (gx + 3 >= gy && gx + 1 <= gy) return secondary;
      return primary;
    }

    case 'ahly_egy_crown': {
      // Al Ahly EG 26/27: Deep Crimson Red + subtle chevron + white collar & gold trim
      if (gy === -1) return accent || trim;
      if (gy === 7) return trim;
      if (gy >= 1 && gy <= 4 && Math.abs(gx + 0.5) <= gy) return secondary;
      return primary;
    }

    case 'hilal_away_white': {
      // Al-Hilal Away 26: Crisp Sand White + cobalt waves + blue collar & hem
      if (gy === -1 || gy === 7) return secondary;
      const w = ((gx * 2 + gy) & 3) === 0;
      if (w && gy >= 1 && gy <= 5) return accent || trim;
      return primary;
    }

    case 'madrid_away_navy': {
      // Madrid Away 26: Night Navy + subtle charcoal texture + teal collar & pink shoulder pip
      if (gy === -1 && isCollarEdge) return trim;
      if ((gy === -1 || gy === 0) && isSideEdge) return accent || trim;
      if (gy === 7) return trim;
      if (gy >= 1 && gy <= 5 && ((gx + gy) & 1) === 0) return secondary;
      return primary;
    }

    case 'eng_three_lions': {
      // England 26: All-White + obsidian navy collar & speed red side panels
      if (gy === -1) return secondary;
      if (isSideEdge && gy >= 1 && gy <= 6) return trim;
      if (gy === 7) return secondary;
      if (gy >= 2 && gy <= 4 && ((gx + gy) & 1) === 0) return accent || primary;
      return primary;
    }

    case 'ned_crimson': {
      // Netherlands 26: Hyper Crimson Orange + sharp black V-collar, shoulder edge & hem
      if (gy === -1) return secondary;
      if (gy === 0 && isCollarEdge) return secondary;
      if (gy === 7) return secondary;
      if (gy >= 2 && gy <= 5 && ((gx & 1) === 0)) return trim;
      return primary;
    }

    case 'ita_laurel': {
      // Italy 26: Bold Azzurro Blue + tonal laurel weave + gold collar & shoulder stripes
      if (gy === -1 && isCollarEdge) return trim;
      if ((gy === -1 || gy === 0) && isSideEdge) return trim;
      if (gy === 7) return trim;
      if (gy >= 1 && gy <= 5 && ((gx + gy) & 1) === 0) return secondary;
      return primary;
    }

    case 'bel_gothic': {
      // Belgium 26: Intense Red + darker gothic diamond pattern + black/yellow collar & hem
      if (gy === -1) return trim;
      if (gy === 7) return accent || trim;
      if (gy >= 1 && gy <= 5 && ((Math.abs(gx) + gy) % 2 === 0)) return secondary;
      return primary;
    }

    case 'col_tricolor': {
      // Colombia 26: Vibrant Yellow + bold Cobalt Blue collar/shoulders + Crimson hem
      if (gy === -1 || (gy <= 1 && isSideEdge)) return secondary;
      if (gy === 7) return trim;
      if (gy === 6) return secondary;
      return primary;
    }

    case 'uru_celeste': {
      // Uruguay 26: Classic Celeste Sky Blue + crisp white polo collar & side panels
      if (gy === -1) return secondary;
      if (gy === 0 && isCollarEdge) return trim;
      if (isSideEdge && gy >= 1 && gy <= 5) return secondary;
      if (gy === 7) return trim;
      return primary;
    }

    case 'mex_aztec': {
      // Mexico 26: Rich Green + tonal Aztec chest chevron + red & white collar/hem
      if (gy === -1) return isCollarEdge ? accent || trim : trim;
      if (gy === 7) return trim;
      if (gy >= 1 && gy <= 4 && (Math.abs(gx + 0.5) <= gy || gy === 2)) return secondary;
      return primary;
    }

    case 'usa_stripes': {
      // USA 26: Crisp White + Navy & Crimson diagonal/side stripes
      if (gy === -1) return secondary;
      if (gy === 7) return trim;
      if (gx === -2 || gx === -1) return gy <= 3 ? secondary : trim;
      return primary;
    }

    case 'kor_tiger': {
      // South Korea 26: Electric Crimson-Pink + dark navy tiger edges & turquoise collar pip
      if (gy === -1) return isCollarEdge ? trim : secondary;
      if (isSideEdge && gy >= 1 && gy <= 5) return secondary;
      if (gy === 7) return secondary;
      return primary;
    }

    case 'dza_emerald': {
      // Algeria 26: Pure White + emerald green collar & chest band + red cuff trim
      if (gy === -1) return secondary;
      if (gy === 2 && gx >= -2 && gx <= 1) return secondary;
      if (gy === 7) return trim;
      if (isSideEdge && gy <= 2) return secondary;
      return primary;
    }

    case 'tun_geo': {
      // Tunisia 26: Intense Red + crisp white shoulder trim & tonal geometric chest
      if (gy === -1 || gy === 7) return trim;
      if (gy === 0 && isSideEdge) return trim;
      if (gy >= 2 && gy <= 4 && ((gx + gy) & 1) === 0) return secondary;
      return primary;
    }

    case 'irq_lions': {
      // Iraq 26: Emerald Green + white collar/hem + black & gold shoulder stripe
      if (gy === -1) return secondary;
      if (gy === 0 && isSideEdge) return trim;
      if (gy === 7) return accent || secondary;
      return primary;
    }

    case 'jor_nashama': {
      // Jordan 26: Deep Crimson Red + black collar/sides + emerald & white hem trim
      if (gy === -1) return secondary;
      if (isSideEdge && gy <= 4) return secondary;
      if (gy === 7) return trim;
      if (gy === 6) return accent || trim;
      return primary;
    }

    case 'qat_annabi': {
      // Qatar 26: Deep Maroon Al-Annabi + serrated white collar & hem trim
      if (gy === -1) return trim;
      if (gy === 7) return (gx & 1) === 0 ? trim : secondary;
      if (gy >= 1 && gy <= 5 && ((gx & 1) === 0)) return secondary;
      return primary;
    }
  }
}

export interface HatDefinition {
  id: HatId;
  en: string;
  ar: string;
}

export const HAT_LIST: HatDefinition[] = [
  { id: 'none', en: 'None', ar: 'بدون' },
  { id: 'cap', en: 'Sport Cap', ar: 'كاب رياضي' },
  { id: 'beanie', en: 'Knit Beanie', ar: 'طاقية شتوية' },
  { id: 'taqiyah', en: 'White Taqiyah', ar: 'طاقية بيضاء' },
  { id: 'shemagh', en: 'Shemagh', ar: 'شماغ وعقال' },
  { id: 'bucket', en: 'Bucket Hat', ar: 'قبعة صيف' },
  { id: 'headband', en: 'Headband', ar: 'ربطة رأس' },
  { id: 'crown', en: 'Crown', ar: 'تاج' },
];

export const VALID_HAT_IDS = new Set<string>(HAT_LIST.map((h) => h.id));

export const VALID_HAIR_STYLE_IDS = new Set<HairStyleId>([
  'none',
  'short',
  'spiky',
  'curly',
  'side',
  'long',
  'afro',
  'mohawk',
  'buzz',
  'fade',
  'mullet',
  'ponytail',
  'twintails',
  'dreads',
  'wavy',
  'bun',
]);
