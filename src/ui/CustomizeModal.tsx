import React, { useMemo, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  HAT_LIST,
  KIT_BY_ID,
  KIT_LIST,
  KitCategory,
  KitDefinition,
  resolveKitPixelColor,
} from '../engine/kits';
import {
  COLOR_PALETTE,
  HAIR_COLORS,
  HAIR_STYLES,
  Language,
  SKIN_PALETTE,
  TRANSLATIONS,
} from '../i18n/translations';
import { HairStyleId, HatId, KitId, PlayerProfile } from '../types/game';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface Props {
  lang: Language;
  profile: PlayerProfile;
  isModal?: boolean;
  onSave: (updated: PlayerProfile) => void;
  onCancel?: () => void;
  onLogout?: () => void;
}

const SWATCH_ROWS: [number, number][] = [
  [-1, 3],
  [0, 3],
  [1, 3],
  [2, 4],
  [3, 4],
  [4, 4],
  [5, 5],
  [6, 5],
  [7, 5],
];

function KitJerseySwatch({ kit }: { kit: KitDefinition }) {
  const rects: React.ReactElement[] = [];
  for (const [gy, hw] of SWATCH_ROWS) {
    const py = gy + 2;
    rects.push(
      <rect
        key={`o_${gy}`}
        x={5 - hw}
        y={py}
        width={hw * 2}
        height={1}
        fill="#090b10"
      />
    );
    for (let gx = -(hw - 1); gx <= hw - 2; gx++) {
      const col = resolveKitPixelColor(gx, gy, hw, kit, kit.primary);
      rects.push(
        <rect
          key={`p_${gy}_${gx}`}
          x={5 + gx}
          y={py}
          width={1}
          height={1}
          fill={col}
        />
      );
    }
  }
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 10 11"
      shapeRendering="crispEdges"
      className="shrink-0 bg-[#10141c] border border-[#0b0e13]"
    >
      <rect x="3" y="0" width="4" height="1" fill="#090b10" />
      {rects}
      <rect x="0" y="10" width="10" height="1" fill="#090b10" />
    </svg>
  );
}

export function CustomizeModal({ lang, profile, isModal, onSave, onCancel, onLogout }: Props) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const initialKit: KitId = profile.kit && KIT_BY_ID[profile.kit] ? profile.kit : 'solid';
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [color, setColor] = useState(profile.color);
  const [kit, setKit] = useState<KitId>(initialKit);
  const [kitTab, setKitTab] = useState<KitCategory>(KIT_BY_ID[initialKit].category);
  const [hat, setHat] = useState<HatId>(profile.hat || 'none');
  const [skinColor, setSkinColor] = useState(profile.skinColor || '#dfb48c');
  const [hairStyle, setHairStyle] = useState<HairStyleId>(profile.hairStyle || 'short');
  const [hairColor, setHairColor] = useState(profile.hairColor || '#141418');
  const [number, setNumber] = useState(profile.number);

  const clubCount = useMemo(() => KIT_LIST.filter((k) => k.category === 'club').length, []);
  const nationalCount = useMemo(() => KIT_LIST.filter((k) => k.category === 'national').length, []);

  const visibleKits = useMemo(
    () => KIT_LIST.filter((k) => k.category === kitTab),
    [kitTab]
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.click();
    const resolvedColor = kit !== 'solid' ? KIT_BY_ID[kit].primary : color;
    onSave({
      ...profile,
      displayName: displayName.trim().slice(0, 16) || profile.username.slice(0, 16),
      color: resolvedColor,
      kit,
      hat,
      skinColor,
      hairStyle,
      hairColor,
      number: Math.max(1, Math.min(99, Number(number) || 1)),
    });
  };

  const card = (
    <form
      onSubmit={handleSave}
      dir={isRtl ? 'rtl' : 'ltr'}
      className="mc-panel w-full max-w-2xl p-5 sm:p-6 space-y-4 max-h-[92dvh] overflow-y-auto touch-pan-y"
    >
      <div className="flex items-center justify-between border-b border-slate-700 pb-3">
        <h2 className="font-pixel text-lg text-amber-300">{t.customizeTitle}</h2>
        {onLogout && (
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              onLogout();
            }}
            className="text-xs font-bold text-red-400 hover:text-red-300 cursor-pointer"
          >
            {t.logout}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
        <div>
          <p className="text-xs font-bold text-slate-300 mb-2 text-center">{t.livePreview}</p>
          <CharacterPreviewCanvas
            color={kit !== 'solid' ? KIT_BY_ID[kit].primary : color}
            kit={kit}
            hat={hat}
            skinColor={skinColor}
            hairStyle={hairStyle}
            hairColor={hairColor}
            number={Math.max(1, Math.min(99, Number(number) || 1))}
            name={displayName.trim().slice(0, 16) || 'Player'}
          />
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">{t.displayName}</label>
            <input
              type="text"
              maxLength={16}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 bg-[#10141c] border-2 border-[#363e4d] text-slate-100 text-sm focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              {t.jerseyNumber}: <span className="font-mono-num text-amber-300">{number}</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={1}
                max={99}
                value={number}
                onChange={(e) => setNumber(Number(e.target.value))}
                className="flex-1 accent-amber-400 cursor-pointer"
              />
              <input
                type="number"
                min={1}
                max={99}
                value={number}
                onChange={(e) => setNumber(Math.max(1, Math.min(99, Number(e.target.value) || 1)))}
                className="w-16 px-2 py-1 bg-[#10141c] border-2 border-[#363e4d] text-center font-mono-num text-sm text-slate-100"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Player Kit Selector: Classic Color / Season Club Kits / National Team Kits (Zero Logos) */}
      <div className="bg-[#10141c] border-2 border-[#05070a] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-bold text-amber-300">{t.kitSelect}</label>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'club', label: `${t.kitCatClubs} (${clubCount})` },
                { id: 'national', label: `${t.kitCatNational} (${nationalCount})` },
                { id: 'solid', label: t.kitCatSolid },
              ] as { id: KitCategory; label: string }[]
            ).map((tab) => {
              const active = kitTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundEngine.click();
                    setKitTab(tab.id);
                    if (tab.id === 'solid') {
                      setKit('solid');
                    }
                  }}
                  className={`px-2.5 py-1 text-[11px] font-bold border-2 cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-400 border-[#0b0e13] text-slate-950'
                      : 'mc-btn-secondary text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {kitTab === 'solid' ? (
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 pt-0.5">
            {COLOR_PALETTE.map((c) => {
              const active = kit === 'solid' && color.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.id}
                  type="button"
                  title={lang === 'ar' ? c.ar : c.en}
                  onClick={() => {
                    soundEngine.click();
                    setKit('solid');
                    setColor(c.hex);
                  }}
                  style={{ backgroundColor: c.hex }}
                  className={`h-8 w-full cursor-pointer border-2 ${
                    active ? 'border-white scale-105' : 'border-[#0b0e13] opacity-85 hover:opacity-100'
                  }`}
                />
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-52 overflow-y-auto pe-1">
            {visibleKits.map((kDef) => {
              const active = kit === kDef.id;
              return (
                <button
                  key={kDef.id}
                  type="button"
                  onClick={() => {
                    soundEngine.click();
                    setKit(kDef.id);
                    setColor(kDef.primary);
                  }}
                  className={`flex items-center gap-2 px-2 py-1.5 border-2 text-start cursor-pointer ${
                    active
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                      : 'bg-[#171d29] border-[#0b0e13] text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <KitJerseySwatch kit={kDef} />
                  <span className="text-[11px] font-bold truncate">
                    {lang === 'ar' ? kDef.ar : kDef.en}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Hat / Cap Selector */}
      <div>
        <label className="block text-xs font-bold text-slate-300 mb-1.5">{t.hatStyle}</label>
        <div className="grid grid-cols-4 gap-1.5">
          {HAT_LIST.map((h) => {
            const active = hat === h.id;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  soundEngine.click();
                  setHat(h.id);
                }}
                className={`py-1.5 px-2 text-xs font-bold border-2 cursor-pointer truncate ${
                  active
                    ? 'bg-amber-400 border-[#0b0e13] text-slate-950'
                    : 'mc-btn-secondary text-slate-200'
                }`}
              >
                {lang === 'ar' ? h.ar : h.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Skin Color (Pure White, Fair, Warm, Olive, Tan, Dark + Any Custom Color) */}
      <div>
        <label className="block text-xs font-bold text-slate-300 mb-1.5">{t.skinColor}</label>
        <div className="flex flex-wrap items-center gap-2">
          {SKIN_PALETTE.map((sc) => {
            const active = skinColor.toLowerCase() === sc.hex.toLowerCase();
            return (
              <button
                key={sc.id}
                type="button"
                title={lang === 'ar' ? sc.ar : sc.en}
                onClick={() => {
                  soundEngine.click();
                  setSkinColor(sc.hex);
                }}
                style={{ backgroundColor: sc.hex }}
                className={`h-8 w-8 sm:w-9 cursor-pointer border-2 ${
                  active ? 'border-amber-300 scale-105' : 'border-[#0b0e13] opacity-90 hover:opacity-100'
                }`}
              />
            );
          })}
          <label
            className="h-8 px-2.5 bg-[#10141c] border-2 border-[#363e4d] hover:border-amber-400 flex items-center gap-1.5 text-xs font-bold text-slate-200 cursor-pointer"
            title={t.customSkin}
          >
            <input
              type="color"
              value={skinColor}
              onChange={(e) => setSkinColor(e.target.value)}
              className="w-5 h-5 bg-transparent border-0 p-0 cursor-pointer"
            />
            <span>{t.customSkin}</span>
          </label>
        </div>
      </div>

      {/* Hair Style & Hair Color */}
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-bold text-slate-300 mb-1.5">
            {t.hairStyle} ({HAIR_STYLES.length})
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {HAIR_STYLES.map((hs) => {
              const active = hairStyle === hs.id;
              return (
                <button
                  key={hs.id}
                  type="button"
                  onClick={() => {
                    soundEngine.click();
                    setHairStyle(hs.id);
                  }}
                  className={`py-1.5 px-2 text-xs font-bold border-2 cursor-pointer truncate ${
                    active
                      ? 'bg-amber-400 border-[#0b0e13] text-slate-950'
                      : 'mc-btn-secondary text-slate-200'
                  }`}
                >
                  {lang === 'ar' ? hs.ar : hs.en}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-300 mb-1.5">{t.hairColor}</label>
          <div className="flex flex-wrap items-center gap-1.5">
            {HAIR_COLORS.map((hc) => {
              const active = hairColor.toLowerCase() === hc.hex.toLowerCase();
              return (
                <button
                  key={hc.id}
                  type="button"
                  disabled={hairStyle === 'none'}
                  title={lang === 'ar' ? hc.ar : hc.en}
                  onClick={() => {
                    soundEngine.click();
                    setHairColor(hc.hex);
                  }}
                  style={{ backgroundColor: hc.hex }}
                  className={`h-8 w-8 sm:w-9 border-2 ${
                    hairStyle === 'none'
                      ? 'opacity-35 cursor-not-allowed border-[#0b0e13]'
                      : active
                      ? 'border-amber-300 scale-105 cursor-pointer'
                      : 'border-[#0b0e13] opacity-90 hover:opacity-100 cursor-pointer'
                  }`}
                />
              );
            })}
            <label
              className={`h-8 px-2.5 bg-[#10141c] border-2 border-[#363e4d] hover:border-amber-400 flex items-center gap-1.5 text-xs font-bold text-slate-200 ${
                hairStyle === 'none' ? 'opacity-35 pointer-events-none' : 'cursor-pointer'
              }`}
              title={t.customSkin}
            >
              <input
                type="color"
                disabled={hairStyle === 'none'}
                value={hairColor}
                onChange={(e) => setHairColor(e.target.value)}
                className="w-5 h-5 bg-transparent border-0 p-0 cursor-pointer"
              />
              <span>{t.customSkin}</span>
            </label>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-700">
        {isModal && onCancel && (
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              onCancel();
            }}
            className="mc-btn-secondary py-2.5 px-5 text-sm font-bold text-slate-100 cursor-pointer"
          >
            {t.cancel}
          </button>
        )}
        <button
          type="submit"
          className="mc-btn py-2.5 px-6 text-sm font-bold text-white cursor-pointer"
        >
          {isModal ? t.saveChanges : t.enterLobby}
        </button>
      </div>
    </form>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
        {card}
      </div>
    );
  }

  return (
    <div className="w-full h-[100dvh] bg-[#16201a] flex items-center justify-center p-4">
      {card}
    </div>
  );
}
