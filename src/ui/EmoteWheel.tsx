import React, { useMemo, useState } from 'react';
import { Flag, Search, Smile, Square, X } from 'lucide-react';
import { CHEER_FLAGS, CHEER_FLAG_BY_ID } from '../engine/cheerFlags';
import {
  CHEER_EMOTE_LIST,
  NORMAL_EMOTE_LIST,
  PixelEmoteDef,
} from '../engine/emotes';
import { soundEngine } from '../audio/soundEngine';
import { Language, TRANSLATIONS } from '../i18n/translations';
import type { CheerFlagId, EmoteId } from '../types/game';
import { PixelEmoteIcon } from './PixelEmoteIcon';
import { PixelFlagBadge, PixelScarfBadge } from './PixelFlagBadge';

export type EmoteCategoryTab = 'normal' | 'cheer';

interface EmoteWheelProps {
  lang: Language;
  category: EmoteCategoryTab;
  selectedFlagId: CheerFlagId;
  activeEmoteId?: EmoteId | null;
  onChangeCategory: (cat: EmoteCategoryTab) => void;
  onSelectFlag: (flagId: CheerFlagId) => void;
  onSelect: (emoteId: EmoteId, flagId?: CheerFlagId) => void;
  onStopEmote?: () => void;
  onClose: () => void;
}

export function EmoteWheel({
  lang,
  category,
  selectedFlagId,
  activeEmoteId,
  onChangeCategory,
  onSelectFlag,
  onSelect,
  onStopEmote,
  onClose,
}: EmoteWheelProps) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const [hovered, setHovered] = useState<PixelEmoteDef | null>(null);
  const [flagKind, setFlagKind] = useState<'club' | 'national'>(() =>
    CHEER_FLAG_BY_ID[selectedFlagId]?.kind === 'national' ? 'national' : 'club'
  );
  const [search, setSearch] = useState('');

  const activeFlag = CHEER_FLAG_BY_ID[selectedFlagId] ?? CHEER_FLAGS[0];

  const filteredFlags = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CHEER_FLAGS.filter((f) => {
      if (f.kind !== flagKind) return false;
      if (!q) return true;
      return f.en.toLowerCase().includes(q) || f.ar.toLowerCase().includes(q);
    });
  }, [flagKind, search]);

  const radius = 112;

  return (
    <div
      className="fixed inset-0 z-40 bg-black/55 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col items-center gap-3 w-full max-w-[540px] select-none"
      >
        {/* Top Segmented Category Switcher + Close */}
        <div className="w-full max-w-[420px] flex items-center justify-between gap-2 bg-[#0f141e]/95 border-2 border-[#05070a] p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.75)]">
          <div className="flex items-center gap-1.5 flex-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.click();
                setHovered(null);
                onChangeCategory('normal');
              }}
              className={`flex-1 h-10 px-3 flex items-center justify-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                category === 'normal'
                  ? 'mc-btn-gold text-slate-950'
                  : 'bg-[#161e2e] text-slate-300 hover:text-white border border-slate-700/80'
              }`}
            >
              <Smile className="w-4 h-4 shrink-0" />
              <span>{t.normalEmotesTab}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.click();
                setHovered(null);
                onChangeCategory('cheer');
              }}
              className={`flex-1 h-10 px-3 flex items-center justify-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                category === 'cheer'
                  ? 'mc-btn-primary text-white'
                  : 'bg-[#161e2e] text-slate-300 hover:text-white border border-slate-700/80'
              }`}
            >
              <Flag className="w-4 h-4 shrink-0" />
              <span>{t.cheerEmotesTab}</span>
            </button>
          </div>
          {activeEmoteId && onStopEmote && (
            <button
              type="button"
              onClick={() => {
                soundEngine.click();
                onStopEmote();
                onClose();
              }}
              className="h-10 px-3 bg-rose-700 hover:bg-rose-600 border border-rose-400 text-xs font-bold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{t.stopEmoteBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              onClose();
            }}
            aria-label={t.cancel}
            className="w-10 h-10 shrink-0 bg-[#1a2232] hover:bg-rose-600/80 text-slate-300 hover:text-white border border-slate-700 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category 1: Normal 8-Slice Radial Wheel */}
        {category === 'normal' && (
          <div className="relative w-[296px] h-[296px] sm:w-[324px] sm:h-[324px] flex items-center justify-center">
            <div className="absolute inset-6 rounded-full bg-[#0d1118]/92 border-4 border-[#05070a] shadow-[0_0_0_2px_#334155,0_12px_28px_rgba(0,0,0,0.75)]" />
            <div className="absolute inset-12 rounded-full border-2 border-dashed border-slate-700/70 pointer-events-none" />

            {NORMAL_EMOTE_LIST.map((emote, idx) => {
              const angleDeg = -90 + idx * 45;
              const angleRad = (angleDeg * Math.PI) / 180;
              const x = Math.round(Math.cos(angleRad) * radius);
              const y = Math.round(Math.sin(angleRad) * radius);
              const isActive = hovered?.id === emote.id;

              return (
                <button
                  key={emote.id}
                  type="button"
                  onMouseEnter={() => setHovered(emote)}
                  onMouseLeave={() => setHovered((cur) => (cur?.id === emote.id ? null : cur))}
                  onFocus={() => setHovered(emote)}
                  onClick={() => {
                    soundEngine.pickup();
                    onSelect(emote.id);
                  }}
                  style={{
                    transform: `translate(${x}px, ${y}px) ${isActive ? 'scale(1.1)' : 'scale(1)'}`,
                    borderColor: isActive ? emote.color : '#05070a',
                  }}
                  className={`absolute w-[74px] h-[64px] sm:w-[80px] sm:h-[68px] border-2 flex flex-col items-center justify-center gap-1 transition-transform duration-100 cursor-pointer ${
                    isActive
                      ? 'bg-[#1a2234] shadow-[0_0_12px_rgba(250,204,21,0.35)] z-20'
                      : 'bg-[#121722]/95 shadow-[inset_2px_2px_0_#2a3447,inset_-2px_-2px_0_#090c12] hover:bg-[#1a2234] z-10'
                  }`}
                >
                  <span className="absolute top-0.5 start-1 font-mono-num text-[9px] font-bold text-slate-400">
                    {idx + 1}
                  </span>
                  <PixelEmoteIcon emoteId={emote.id} size={24} />
                  <span
                    className="font-pixel text-[9px] sm:text-[10px] font-bold leading-none tracking-tight"
                    style={{ color: emote.color }}
                  >
                    {emote.shortText}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                soundEngine.click();
                onClose();
              }}
              className="relative z-20 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#111622] border-2 border-[#05070a] shadow-[inset_2px_2px_0_#2d374a,inset_-2px_-2px_0_#070a0f] flex flex-col items-center justify-center text-center px-2 cursor-pointer hover:border-slate-500"
              aria-label={t.cancel}
            >
              {hovered ? (
                <>
                  <PixelEmoteIcon emoteId={hovered.id} size={22} className="mb-1" />
                  <span
                    className="text-[11px] font-bold leading-tight line-clamp-2"
                    style={{ color: hovered.color }}
                  >
                    {lang === 'ar' ? hovered.labelAr : hovered.labelEn}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-pixel text-[11px] text-amber-300">
                    {t.emoteWheelTitle}
                  </span>
                  <span className="text-[9px] text-slate-400 mt-1 leading-tight">
                    {t.emoteWheelHint}
                  </span>
                  <X className="w-3.5 h-3.5 text-slate-500 mt-1" />
                </>
              )}
            </button>
          </div>
        )}

        {/* Category 2: Cheering Emotes + Club & National Flag Picker */}
        {category === 'cheer' && (
          <div className="w-full bg-[#0f141e]/95 border-2 border-[#05070a] shadow-[0_14px_34px_rgba(0,0,0,0.85)] p-3.5 sm:p-4 flex flex-col gap-3">
            {/* 5 Cheering Motions Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {CHEER_EMOTE_LIST.map((emote, idx) => (
                <button
                  key={emote.id}
                  type="button"
                  onClick={() => {
                    soundEngine.pickup();
                    onSelect(emote.id, selectedFlagId);
                  }}
                  style={{ borderColor: emote.color }}
                  className="relative min-h-[78px] px-1.5 py-2.5 bg-[#151d2c] hover:bg-[#1d273b] border-2 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                >
                  <span className="absolute top-1 start-1.5 font-mono-num text-[10px] font-bold text-slate-400">
                    {idx + 1}
                  </span>
                  {emote.id === 'CHEER_FLAG' ? (
                    <PixelFlagBadge flagId={selectedFlagId} width={36} height={23} />
                  ) : emote.id === 'CHEER_SCARF' || emote.id === 'CHEER_SCARF_TWIRL' ? (
                    <div className="h-[23px] flex items-center justify-center">
                      <PixelScarfBadge
                        flagId={selectedFlagId}
                        width={40}
                        height={15}
                        className={emote.id === 'CHEER_SCARF_TWIRL' ? '-rotate-12' : ''}
                      />
                    </div>
                  ) : (
                    <PixelEmoteIcon emoteId={emote.id} size={24} />
                  )}
                  <span
                    className="text-[11px] font-bold leading-tight text-center whitespace-nowrap"
                    style={{ color: emote.color }}
                  >
                    {lang === 'ar' ? emote.labelAr : emote.labelEn}
                  </span>
                </button>
              ))}
            </div>

            {/* Active Flag Line (unboxed metadata) + Filter Tabs */}
            <div className="pt-2 border-t border-slate-800 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <span className="text-slate-400">{t.selectedFlagLabel}:</span>
                  <PixelFlagBadge flagId={activeFlag.id} width={28} height={18} />
                  <span className="font-bold text-amber-300">
                    {lang === 'ar' ? activeFlag.ar : activeFlag.en}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">{t.cheerWheelHint}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-[#141a26] border border-slate-800 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.click();
                      setFlagKind('club');
                    }}
                    className={`h-8 px-3 text-xs font-bold whitespace-nowrap cursor-pointer ${
                      flagKind === 'club'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.clubsFilter}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.click();
                      setFlagKind('national');
                    }}
                    className={`h-8 px-3 text-xs font-bold whitespace-nowrap cursor-pointer ${
                      flagKind === 'national'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.nationsFilter}
                  </button>
                </div>

                <div className="relative flex-1 min-w-[160px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t.searchFlagPlaceholder}
                    className="w-full h-10 ps-8 pe-3 bg-[#090d14] border border-slate-700 focus:border-amber-400 text-xs text-slate-100 placeholder:text-slate-500 outline-none"
                  />
                </div>
              </div>

              {/* Club / Nation Flags Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[210px] overflow-y-auto pe-1">
                {filteredFlags.map((flag) => {
                  const isSelected = flag.id === selectedFlagId;
                  return (
                    <button
                      key={flag.id}
                      type="button"
                      onClick={() => {
                        soundEngine.click();
                        onSelectFlag(flag.id);
                      }}
                      className={`min-h-[44px] px-2.5 py-1.5 border flex items-center gap-2 text-start cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-emerald-950/75 border-amber-400 text-amber-200'
                          : 'bg-[#141a26] hover:bg-[#1c2436] border-slate-800 text-slate-200'
                      }`}
                    >
                      <PixelFlagBadge flagId={flag.id} width={28} height={18} />
                      <span className="text-xs font-bold truncate">
                        {lang === 'ar' ? flag.ar : flag.en}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
