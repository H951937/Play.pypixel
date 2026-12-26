import type { HatId, KitId, PitchSurface } from '../types/game.ts';

export const CITY_WIDTH = 3840;
export const CITY_HEIGHT = 2880;
export const CITY_SPAWN = { x: 1920, y: 1380 };

export type CityShopKind =
  | 'grocery'
  | 'pizza'
  | 'restaurant'
  | 'bank'
  | 'tower'
  | 'sports_center'
  | 'souq';

export interface CityBuilding {
  id: string;
  kind: CityShopKind;
  nameAr: string;
  nameEn: string;
  x: number;
  y: number;
  w: number;
  h: number;
  roofColor: string;
  wallColor: string;
  awningColor: string;
  signColor: string;
}

export interface CityNpc {
  id: string;
  shopId: string;
  kind: CityShopKind;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
  dialogAr: string;
  dialogEn: string;
  x: number;
  y: number;
  color: string;
  skinColor: string;
  hatColor: string;
}

export interface CityShopItem {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  price: number;
  effect?: 'speed' | 'heal' | 'celebrate';
  kitId?: KitId;
  hatId?: HatId;
  color?: string;
}

export interface CityPitchSpec {
  index: number;
  nameAr: string;
  nameEn: string;
  formatLabel: string; // '1v1' | '2v2' | '3v3' | '5v5'
  surface: PitchSurface;
  walled: boolean;
  goalH: number;
  x: number;
  y: number;
  width: number;
  height: number;
  redPad: { x: number; y: number; w: number; h: number };
  bluePad: { x: number; y: number; w: number; h: number };
}

export interface CityTree {
  x: number;
  y: number;
  size: number;
}

export interface CityCar {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  horizontal: boolean;
}

function makePitch(
  index: number,
  nameAr: string,
  nameEn: string,
  formatLabel: string,
  surface: PitchSurface,
  walled: boolean,
  x: number,
  y: number,
  width: number,
  height: number,
  goalH: number
): CityPitchSpec {
  const padW = 52;
  const padH = 38;
  const padY = y - padH - 18;
  return {
    index,
    nameAr,
    nameEn,
    formatLabel,
    surface,
    walled,
    goalH,
    x,
    y,
    width,
    height,
    redPad: { x: x + width / 2 - padW - 22, y: padY, w: padW, h: padH },
    bluePad: { x: x + width / 2 + 22, y: padY, w: padW, h: padH },
  };
}

export const CITY_PITCHES: CityPitchSpec[] = [
  makePitch(0, 'ستاد المدينة الكبير', 'City Grand Stadium', '5v5', 'grass', false, 900, 800, 820, 470, 140),
  makePitch(1, 'ملعب الشوارع', 'Street Asphalt Pitch', '3v3', 'street', false, 2120, 840, 580, 360, 110),
  makePitch(2, 'ملعب الحارة', 'Alley Sand Pitch', '2v2', 'hara', false, 100, 860, 440, 300, 96),
  makePitch(3, 'ملعب القفص', 'Walled Cage Pitch', '1v1', 'walled', true, 3300, 860, 390, 270, 88),
  makePitch(4, 'الملعب العشبي المتوسط', 'Mid Turf Pitch', '3v3', 'grass', false, 900, 1650, 560, 360, 110),
  makePitch(5, 'ساحة 1 ضد 1', 'Street Duel 1v1', '1v1', 'street', true, 1520, 1690, 260, 270, 84),
  makePitch(6, 'ملعب الكناري المغلق', 'Indoor Walled 2v2', '2v2', 'walled', true, 2080, 1650, 460, 320, 98),
  makePitch(7, 'ملعب الحديقة الصغير', 'Mini Garden 1v1', '1v1', 'grass', false, 2620, 1700, 340, 230, 78),
  makePitch(8, 'ملعب الرمل الشعبي', 'Popular Hara 3v3', '3v3', 'hara', false, 100, 1670, 440, 320, 98),
];

export const CITY_BUILDINGS: CityBuilding[] = [
  {
    id: 'bldg_grocery',
    kind: 'grocery',
    nameAr: 'بقالة السعادة',
    nameEn: 'Happy Grocery',
    x: 150,
    y: 190,
    w: 310,
    h: 210,
    roofColor: '#0284c7',
    wallColor: '#e2e8f0',
    awningColor: '#38bdf8',
    signColor: '#0ea5e9',
  },
  {
    id: 'bldg_pizza',
    kind: 'pizza',
    nameAr: 'بيتزا المدينة',
    nameEn: 'City Pizza',
    x: 900,
    y: 180,
    w: 330,
    h: 220,
    roofColor: '#b91c1c',
    wallColor: '#fef3c7',
    awningColor: '#ef4444',
    signColor: '#f59e0b',
  },
  {
    id: 'bldg_restaurant',
    kind: 'restaurant',
    nameAr: 'مطعم الديرة',
    nameEn: 'Al-Deerah Restaurant',
    x: 1360,
    y: 180,
    w: 350,
    h: 220,
    roofColor: '#7c2d12',
    wallColor: '#fde68a',
    awningColor: '#d97706',
    signColor: '#f97316',
  },
  {
    id: 'bldg_bank',
    kind: 'bank',
    nameAr: 'بنك البطاطا',
    nameEn: 'Potato Bank',
    x: 2080,
    y: 150,
    w: 380,
    h: 250,
    roofColor: '#1e293b',
    wallColor: '#cbd5e1',
    awningColor: '#0f172a',
    signColor: '#eab308',
  },
  {
    id: 'bldg_tower',
    kind: 'tower',
    nameAr: 'برج المدينة الرياضي',
    nameEn: 'Sports City Tower',
    x: 2620,
    y: 90,
    w: 300,
    h: 310,
    roofColor: '#0f172a',
    wallColor: '#334155',
    awningColor: '#22d3ee',
    signColor: '#38bdf8',
  },
  {
    id: 'bldg_sports_center',
    kind: 'sports_center',
    nameAr: 'المركز الرياضي · طقوم 26/27',
    nameEn: 'Sports Center · 26/27 Kits',
    x: 940,
    y: 2440,
    w: 580,
    h: 270,
    roofColor: '#14532d',
    wallColor: '#f1f5f9',
    awningColor: '#22c55e',
    signColor: '#4ade80',
  },
  {
    id: 'bldg_souq',
    kind: 'souq',
    nameAr: 'سوق المدينة الشعبي',
    nameEn: 'City Souq Market',
    x: 2080,
    y: 2440,
    w: 500,
    h: 260,
    roofColor: '#7e22ce',
    wallColor: '#f5f3ff',
    awningColor: '#a855f7',
    signColor: '#f472b6',
  },
  {
    id: 'bldg_fan_store',
    kind: 'sports_center',
    nameAr: 'متجر الأندية 26/27',
    nameEn: 'Clubs Kit Store 26/27',
    x: 3300,
    y: 1640,
    w: 380,
    h: 240,
    roofColor: '#1d4ed8',
    wallColor: '#e2e8f0',
    awningColor: '#3b82f6',
    signColor: '#facc15',
  },
];

export const CITY_NPCS: CityNpc[] = [
  {
    id: 'npc_grocery',
    shopId: 'bldg_grocery',
    kind: 'grocery',
    nameAr: 'أبو خالد',
    nameEn: 'Abu Khalid',
    roleAr: 'صاحب البقالة',
    roleEn: 'Grocery Owner',
    dialogAr: 'هلا والله! خذ لك مشروب طاقة أو سناك قبل ما تنزل لملعب الحارة أو الشوارع.',
    dialogEn: 'Welcome! Grab a cold drink or snack before your next street match.',
    x: 305,
    y: 446,
    color: '#0ea5e9',
    skinColor: '#dfb48c',
    hatColor: '#f8fafc',
  },
  {
    id: 'npc_pizza',
    shopId: 'bldg_pizza',
    kind: 'pizza',
    nameAr: 'شيف ماريو',
    nameEn: 'Chef Mario',
    roleAr: 'معلم البيتزا',
    roleEn: 'Pizza Chef',
    dialogAr: 'أحلى بيتزا طازجة بعد الفوز! اختر طلبك واستمتع بالمدينة الرياضية.',
    dialogEn: 'Fresh hot pizza straight from the oven after your win!',
    x: 1065,
    y: 446,
    color: '#ef4444',
    skinColor: '#f2cbb0',
    hatColor: '#ffffff',
  },
  {
    id: 'npc_restaurant',
    shopId: 'bldg_restaurant',
    kind: 'restaurant',
    nameAr: 'الشيف فهد',
    nameEn: 'Chef Fahad',
    roleAr: 'مطعم الديرة',
    roleEn: 'Restaurant Chef',
    dialogAr: 'حياك في مطعم الديرة! شاورما وكبسة ملكية وبرجر على الفحم.',
    dialogEn: 'Welcome to Al-Deerah! Burgers, shawarma, and royal kabsa ready.',
    x: 1535,
    y: 446,
    color: '#f97316',
    skinColor: '#c9936b',
    hatColor: '#1e293b',
  },
  {
    id: 'npc_bank',
    shopId: 'bldg_bank',
    kind: 'bank',
    nameAr: 'الأستاذ ناصر',
    nameEn: 'Nasser',
    roleAr: 'مدير بنك البطاطا',
    roleEn: 'Bank Manager',
    dialogAr: 'هنا تحفظ كوينزك وتستلم مكافأتك اليومية المجانية لتشتري طقوم 26/27 من المركز الرياضي!',
    dialogEn: 'Track your coins and claim a free daily bonus to buy 26/27 kits!',
    x: 2270,
    y: 446,
    color: '#eab308',
    skinColor: '#dfb48c',
    hatColor: '#0f172a',
  },
  {
    id: 'npc_tower',
    shopId: 'bldg_tower',
    kind: 'tower',
    nameAr: 'المرشد سالم',
    nameEn: 'Guide Salem',
    roleAr: 'مرشد المدينة',
    roleEn: 'City Guide',
    dialogAr: 'أهلاً في المدينة الرياضية! عندنا 9 ملاعب منوّعة (شوارع، حارة، عشبي، جدران، 1v1 إلى 5v5). قف على المربع الأحمر أو الأزرق جنب أي ملعب لاختيار فريقك!',
    dialogEn: 'Welcome! 9 varied pitches (street, sand, turf, walled, 1v1 to 5v5). Step on the Red or Blue pad beside any pitch to pick your team!',
    x: 2770,
    y: 446,
    color: '#22d3ee',
    skinColor: '#c9936b',
    hatColor: '#0284c7',
  },
  {
    id: 'npc_sports_center',
    shopId: 'bldg_sports_center',
    kind: 'sports_center',
    nameAr: 'الكابتن زياد',
    nameEn: 'Captain Ziad',
    roleAr: 'المركز الرياضي 26/27',
    roleEn: 'Sports Center 26/27',
    dialogAr: 'وصلت طقوم موسم 26/27 الأصلية للأندية والمنتخبات! اشترِ طقمك وارتده مباشرة في المدينة.',
    dialogEn: 'Official 2026/27 club & national kits are here! Buy & equip instantly.',
    x: 1230,
    y: 2394,
    color: '#22c55e',
    skinColor: '#d4a373',
    hatColor: '#14532d',
  },
  {
    id: 'npc_souq',
    shopId: 'bldg_souq',
    kind: 'souq',
    nameAr: 'أبو سليم',
    nameEn: 'Abu Saleem',
    roleAr: 'سوق المدينة',
    roleEn: 'Souq Merchant',
    dialogAr: 'كل الإكسسوارات والقبعات الكروية الرهيبة تجدها في السوق الشعبي!',
    dialogEn: 'Cool caps, crowns, and football street accessories right here!',
    x: 2330,
    y: 2394,
    color: '#a855f7',
    skinColor: '#c9936b',
    hatColor: '#facc15',
  },
  {
    id: 'npc_fan_store',
    shopId: 'bldg_fan_store',
    kind: 'sports_center',
    nameAr: 'المشجع راكان',
    nameEn: 'Rakan',
    roleAr: 'متجر الأندية 26/27',
    roleEn: 'Club Kits 26/27',
    dialogAr: 'تشكيلة كاملة من طقوم ريال مدريد، برشلونة، الهلال، النصر، ليفربول والسيتي لموسم 26/27!',
    dialogEn: 'Full 26/27 collection: Real Madrid, Barca, Al-Hilal, Al-Nassr, Liverpool & City!',
    x: 3490,
    y: 1924,
    color: '#3b82f6',
    skinColor: '#dfb48c',
    hatColor: '#facc15',
  },
];

export const CITY_SHOP_ITEMS: Record<Exclude<CityShopKind, 'bank' | 'tower'>, CityShopItem[]> = {
  grocery: [
    { id: 'g_water', nameAr: 'مياه باردة', nameEn: 'Cold Water', descAr: 'انتعاش سريع', descEn: 'Quick refresh', price: 5, effect: 'heal' },
    { id: 'g_energy', nameAr: 'مشروب طاقة', nameEn: 'Energy Drink', descAr: 'سرعة إضافية مؤقتة!', descEn: 'Temp speed boost!', price: 15, effect: 'speed' },
    { id: 'g_chips', nameAr: 'شبس مقرمش', nameEn: 'Crispy Chips', descAr: 'سناك اللعب', descEn: 'Match snack', price: 10, effect: 'celebrate' },
    { id: 'g_choco', nameAr: 'شوكولاتة بالحليب', nameEn: 'Milk Chocolate', descAr: 'طاقة حلوة', descEn: 'Sweet boost', price: 12, effect: 'speed' },
  ],
  pizza: [
    { id: 'p_margherita', nameAr: 'بيتزا مارغريتا', nameEn: 'Margherita Pizza', descAr: 'جبن موزاريلا طازج', descEn: 'Fresh mozzarella', price: 20, effect: 'heal' },
    { id: 'p_pepperoni', nameAr: 'بيبروني سوبريم', nameEn: 'Pepperoni Supreme', descAr: 'سرعة واحتفال', descEn: 'Speed + cheer', price: 30, effect: 'speed' },
    { id: 'p_garlic', nameAr: 'خبز بالثوم', nameEn: 'Garlic Bread', descAr: 'مقبلات مقرمشة', descEn: 'Crispy side', price: 15, effect: 'celebrate' },
    { id: 'p_cola', nameAr: 'كولا باردة', nameEn: 'Chilled Cola', descAr: 'مع البيتزا ولا أروع', descEn: 'Classic drink', price: 8, effect: 'heal' },
  ],
  restaurant: [
    { id: 'r_burger', nameAr: 'وجبة برجر دبل', nameEn: 'Double Burger Meal', descAr: 'طاقة كاملة للملعب', descEn: 'Full stamina', price: 35, effect: 'speed' },
    { id: 'r_shawarma', nameAr: 'شاورما عربي', nameEn: 'Arabic Shawarma', descAr: 'مشوية مع صوص ثوم', descEn: 'Grilled classic', price: 25, effect: 'heal' },
    { id: 'r_kabsa', nameAr: 'كبسة ملكية', nameEn: 'Royal Kabsa', descAr: 'وليمة الأبطال!', descEn: 'Champions feast!', price: 45, effect: 'celebrate' },
    { id: 'r_karak', nameAr: 'شاي كرك', nameEn: 'Karak Tea', descAr: 'يصحصحك قبل الركلات', descEn: 'Warm focus boost', price: 10, effect: 'speed' },
  ],
  sports_center: [
    { id: 'k_hilal', nameAr: 'طقم الهلال 26/27', nameEn: 'Al-Hilal 26/27', descAr: 'أزرق موج الرمال الأصلي', descEn: 'Blue dunes wave home', price: 120, kitId: 'club_hilal', color: '#1d4ed8' },
    { id: 'k_nassr', nameAr: 'طقم النصر 26/27', nameEn: 'Al-Nassr 26/27', descAr: 'أصفر وكحلي بالتطريز التراثي', descEn: 'Yellow & navy stamp home', price: 120, kitId: 'club_nassr', color: '#facc15' },
    { id: 'k_ittihad', nameAr: 'طقم الاتحاد 26/27', nameEn: 'Al-Ittihad 26/27', descAr: 'أصفر وأسود مقلّم', descEn: 'Black & yellow stripes', price: 120, kitId: 'club_ittihad', color: '#facc15' },
    { id: 'k_ahli', nameAr: 'طقم الأهلي 26/27', nameEn: 'Al-Ahli 26/27', descAr: 'أخضر ملكي هندسي', descEn: 'Green chevron armor', price: 120, kitId: 'club_ahli_ksa', color: '#15803d' },
    { id: 'k_madrid', nameAr: 'ريال مدريد 26/27', nameEn: 'Real Madrid 26/27', descAr: 'أبيض مع لمسات خضراء ووردية', descEn: 'White, green & pink trim', price: 150, kitId: 'club_madrid', color: '#f8fafc' },
    { id: 'k_barca', nameAr: 'برشلونة 26/27', nameEn: 'FC Barcelona 26/27', descAr: 'بلاوغرانا عنابي وأزرق متدرج', descEn: 'Blaugrana vertical fade', price: 150, kitId: 'club_barca', color: '#1e3a8a' },
    { id: 'k_liverpool', nameAr: 'ليفربول 26/27', nameEn: 'Liverpool 26/27', descAr: 'أحمر عنابي كلاسيكي', descEn: 'Active Maroon red home', price: 140, kitId: 'club_liverpool', color: '#881337' },
    { id: 'k_city', nameAr: 'مان سيتي 26/27', nameEn: 'Man City 26/27', descAr: 'سماوي متدرج للأبيض', descEn: 'Sky blue fade home', price: 140, kitId: 'club_city', color: '#38bdf8' },
    { id: 'k_arsenal', nameAr: 'أرسنال 26/27', nameEn: 'Arsenal 26/27', descAr: 'أحمر مزدوج مع عنابي', descEn: 'Dual red & burgundy', price: 140, kitId: 'club_arsenal', color: '#dc2626' },
    { id: 'k_bayern', nameAr: 'بايرن ميونخ 26/27', nameEn: 'Bayern Munich 26/27', descAr: 'أحمر بخطوط ذهبية وبيضاء', descEn: 'Red pinstripe w/ gold', price: 140, kitId: 'club_bayern', color: '#dc2626' },
    { id: 'k_psg', nameAr: 'باريس PSG 26/27', nameEn: 'PSG 26/27', descAr: 'أزرق بخط هيشتر الأحمر', descEn: 'Blue w/ red Hechter stripe', price: 140, kitId: 'club_psg', color: '#2563eb' },
    { id: 'k_milan', nameAr: 'ميلان 26/27', nameEn: 'AC Milan 26/27', descAr: 'الروسونيري الأحمر والأسود', descEn: 'Classic red & black', price: 130, kitId: 'club_milan', color: '#dc2626' },
    { id: 'k_juve', nameAr: 'يوفنتوس 26/27', nameEn: 'Juventus 26/27', descAr: 'أبيض وأسود بياقة بولو', descEn: 'Black & white polo', price: 130, kitId: 'club_juve', color: '#111827' },
    { id: 'k_ksa', nameAr: 'المنتخب السعودي 26', nameEn: 'Saudi NT 26', descAr: 'الأخضر التراثي 2026', descEn: 'Heritage green 2026', price: 130, kitId: 'nt_ksa', color: '#14532d' },
    { id: 'k_arg', nameAr: 'الأرجنتين 26', nameEn: 'Argentina 26', descAr: 'ثلاث درجات سماوي وأبيض', descEn: '3-tone sky blue & white', price: 130, kitId: 'nt_arg', color: '#38bdf8' },
    { id: 'k_bra', nameAr: 'البرازيل 26', nameEn: 'Brazil 26', descAr: 'السيليساو الذهبي 1970', descEn: 'Classic yellow 1970 vibe', price: 130, kitId: 'nt_bra', color: '#facc15' },
  ],
  souq: [
    { id: 's_cap', nameAr: 'كاب الشارع الرياضي', nameEn: 'Street Cap', descAr: 'ستايل ملاعب الحارة', descEn: 'Street pitch style', price: 40, hatId: 'cap' },
    { id: 's_crown', nameAr: 'تاج بطل المدينة', nameEn: 'City Champ Crown', descAr: 'تاج ذهبي لامع', descEn: 'Shiny golden crown', price: 90, hatId: 'crown' },
    { id: 's_band', nameAr: 'ربطة رأس الأسطورة', nameEn: 'Legend Headband', descAr: 'مظهر سريع واحترافي', descEn: 'Pro fast look', price: 35, hatId: 'headband' },
    { id: 's_shemagh', nameAr: 'شماغ تراثي فخم', nameEn: 'Classic Shemagh', descAr: 'إطلالة نجوم المدينة', descEn: 'Heritage city look', price: 50, hatId: 'shemagh' },
  ],
};

export const CITY_TREES: CityTree[] = [
  // Boulevard & Park decorative trees
  { x: 560, y: 470, size: 1.1 }, { x: 820, y: 470, size: 1.0 }, { x: 1790, y: 470, size: 1.15 },
  { x: 2040, y: 470, size: 1.05 }, { x: 2980, y: 470, size: 1.1 }, { x: 3340, y: 470, size: 1.2 },
  { x: 3580, y: 470, size: 1.0 }, { x: 820, y: 740, size: 0.95 }, { x: 1800, y: 750, size: 1.1 },
  { x: 2040, y: 750, size: 1.0 }, { x: 2990, y: 750, size: 1.15 }, { x: 820, y: 1280, size: 1.05 },
  { x: 1800, y: 1260, size: 1.1 }, { x: 2040, y: 1260, size: 1.1 }, { x: 2990, y: 1260, size: 1.0 },
  { x: 560, y: 1280, size: 1.0 }, { x: 140, y: 1280, size: 1.15 }, { x: 3400, y: 1280, size: 1.1 },
  { x: 3640, y: 1280, size: 0.95 }, { x: 820, y: 1560, size: 1.0 }, { x: 1800, y: 1560, size: 1.05 },
  { x: 2040, y: 1560, size: 1.0 }, { x: 3000, y: 1560, size: 1.1 }, { x: 820, y: 2110, size: 1.15 },
  { x: 1790, y: 2110, size: 1.0 }, { x: 2050, y: 2110, size: 1.05 }, { x: 3000, y: 2110, size: 1.1 },
  { x: 560, y: 2110, size: 1.1 }, { x: 220, y: 2110, size: 1.05 }, { x: 3360, y: 2110, size: 1.1 },
  { x: 3620, y: 2110, size: 1.0 }, { x: 820, y: 2480, size: 1.15 }, { x: 1620, y: 2480, size: 1.1 },
  { x: 1780, y: 2620, size: 1.0 }, { x: 2000, y: 2620, size: 1.05 }, { x: 2740, y: 2540, size: 1.2 },
  { x: 2940, y: 2580, size: 1.0 }, { x: 3440, y: 2480, size: 1.25 }, { x: 3620, y: 2600, size: 1.1 },
  { x: 260, y: 2520, size: 1.2 }, { x: 460, y: 2560, size: 1.1 },
];

export const CITY_CARS: CityCar[] = [
  { x: 1120, y: 582, w: 68, h: 34, color: '#ef4444', horizontal: true },
  { x: 2380, y: 626, w: 68, h: 34, color: '#38bdf8', horizontal: true },
  { x: 320, y: 1384, w: 68, h: 34, color: '#facc15', horizontal: true },
  { x: 2480, y: 1434, w: 68, h: 34, color: '#a855f7', horizontal: true },
  { x: 1240, y: 2224, w: 68, h: 34, color: '#22c55e', horizontal: true },
  { x: 3340, y: 2266, w: 68, h: 34, color: '#f97316', horizontal: true },
  { x: 662, y: 980, w: 34, h: 68, color: '#e2e8f0', horizontal: false },
  { x: 3144, y: 1860, w: 34, h: 68, color: '#0ea5e9', horizontal: false },
];

export function getCityPitchByIndex(index: number): CityPitchSpec | undefined {
  return CITY_PITCHES.find((p) => p.index === index);
}
