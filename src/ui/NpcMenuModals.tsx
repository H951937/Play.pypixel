import React, { useEffect, useState } from 'react';
import { Bed, Compass, Shield, Sparkles, Sword, Trophy, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { CITY_PITCHES } from '../engine/sportsCityData';
import { Language, TRANSLATIONS } from '../i18n/translations';
import {
  GameModeId,
  HudSnapshot,
  NpcType,
  ServerPopulationInfo,
  StadiumInfo,
} from '../types/game';

interface NpcModalProps {
  lang: Language;
  npcType: NpcType;
  population: ServerPopulationInfo;
  onClose: () => void;
  onSelectMode: (mode: GameModeId, stadiumIndex?: number) => void;
}

export function NpcMenuModal({
  lang,
  npcType,
  population,
  onClose,
  onSelectMode,
}: NpcModalProps) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const [ready, setReady] = useState(false);
  const [hoveredDuel, setHoveredDuel] = useState<{
    mode: GameModeId;
    title: string;
    desc: string;
  } | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 180);
    return () => window.clearTimeout(id);
  }, []);

  const handlePickMode = (mode: GameModeId, stadiumIndex?: number) => {
    if (!ready) return;
    soundEngine.click();
    onSelectMode(mode, stadiumIndex);
  };

  const countFor = (m: GameModeId) =>
    (population.modeCounts[m] || 0) + (population.queueCounts[m] || 0);

  const totalForNpc = (): number => {
    if (npcType === 'SOCCER') return countFor('SOCCER');
    if (npcType === 'OPEN_WORLD') return countFor('OPEN_WORLD');
    if (npcType === 'DUELS') {
      return (
        countFor('DUEL_SOCCER_1V1') +
        countFor('DUEL_SOCCER_2V2') +
        countFor('DUEL_SOCCER_3V3') +
        countFor('DUEL_BEDWARS_1V1') +
        countFor('DUEL_SKYWARS_1V1') +
        countFor('DUEL_BRIDGE_1V1')
      );
    }
    if (npcType === 'ONE_NET') {
      return countFor('ONE_NET_SOLO') + countFor('ONE_NET_DUO') + countFor('ONE_NET_TRIPLE');
    }
    if (npcType === 'POTATOLIGA') {
      return countFor('POTATOLIGA_PYARENA');
    }
    if (npcType === 'BALL_TAG') {
      return countFor('BALL_TAG');
    }
    if (npcType === 'BRAIN_QUIZ') {
      return countFor('BRAIN_QUIZ');
    }
    if (npcType === 'PY_BASKET') {
      return countFor('PY_BASKET');
    }
    if (npcType === 'ROCKET_GHALABA') {
      return countFor('ROCKET_GHALABA');
    }
    if (npcType === 'AHLAM_ALASR') {
      return countFor('AHLAM_ALASR');
    }
    if (npcType === 'SHROOM_RUSH') {
      return countFor('SHROOM_RUSH');
    }
    if (npcType === 'HOT_POTATO_SPORE') {
      return countFor('HOT_POTATO_SPORE');
    }
    if (npcType === 'LOGO_BATTLE') {
      return countFor('LOGO_BATTLE');
    }
    if (npcType === 'BEDWARS') {
      return (
        countFor('BEDWARS_SOLO') +
        countFor('BEDWARS_DUO') +
        countFor('BEDWARS_TRIPLE') +
        countFor('BEDWARS_SQUAD')
      );
    }
    return (
      countFor('SKYWARS_SOLO') +
      countFor('SKYWARS_DUO') +
      countFor('SKYWARS_TRIPLE') +
      countFor('SKYWARS_SQUAD')
    );
  };

  const playerUnit = lang === 'ar' ? 'لاعب' : 'Online';
  const npcTotal = totalForNpc();

  const duelSlots: {
    slot: number;
    mode: GameModeId;
    title: string;
    desc: string;
    badge: string;
    color: string;
    kind: 'ball' | 'bed' | 'sky' | 'bridge';
  }[] = [
    {
      slot: 10,
      mode: 'DUEL_SOCCER_1V1',
      title: t.duelSoccer1v1,
      desc: t.duelDescSoccer,
      badge: '1v1',
      color: '#22c55e',
      kind: 'ball',
    },
    {
      slot: 11,
      mode: 'DUEL_SOCCER_2V2',
      title: t.duelSoccer2v2,
      desc: t.duelDescSoccer,
      badge: '2v2',
      color: '#38bdf8',
      kind: 'ball',
    },
    {
      slot: 12,
      mode: 'DUEL_SOCCER_3V3',
      title: t.duelSoccer3v3,
      desc: t.duelDescSoccer,
      badge: '3v3',
      color: '#f59e0b',
      kind: 'ball',
    },
    {
      slot: 14,
      mode: 'DUEL_BEDWARS_1V1',
      title: t.duelBedWars1v1,
      desc: t.duelDescBedWars,
      badge: 'BW',
      color: '#ef4444',
      kind: 'bed',
    },
    {
      slot: 15,
      mode: 'DUEL_SKYWARS_1V1',
      title: t.duelSkyWars1v1,
      desc: t.duelDescSkyWars,
      badge: 'SW',
      color: '#a855f7',
      kind: 'sky',
    },
    {
      slot: 16,
      mode: 'DUEL_BRIDGE_1V1',
      title: t.duelBridge1v1,
      desc: t.duelDescBridge,
      badge: 'BR',
      color: '#fb7185',
      kind: 'bridge',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-3">
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="mc-panel w-full max-w-md p-3.5 sm:p-4 space-y-3 max-h-[84dvh] overflow-y-auto touch-pan-y"
      >
        <div className="flex items-center justify-between border-b border-slate-700 pb-2 gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-pixel text-sm sm:text-base text-amber-300">
              {npcType === 'SOCCER' && t.npcSoccer}
              {npcType === 'DUELS' && t.duelsGuiTitle}
              {npcType === 'ONE_NET' && t.npcOneNet}
              {npcType === 'POTATOLIGA' && t.potatoligaTitle}
              {npcType === 'OPEN_WORLD' && t.openWorldTitle}
              {npcType === 'BEDWARS' && t.npcBedWars}
              {npcType === 'SKYWARS' && t.npcSkyWars}
              {npcType === 'BALL_TAG' && t.npcBallTag}
              {npcType === 'BRAIN_QUIZ' && t.npcBrainQuiz}
              {npcType === 'PY_BASKET' && t.npcPyBasket}
              {npcType === 'ROCKET_GHALABA' && t.npcRocketGhalaba}
              {npcType === 'AHLAM_ALASR' && t.npcAhlamAlAsr}
              {npcType === 'SHROOM_RUSH' && t.npcShroomRush}
              {npcType === 'HOT_POTATO_SPORE' && t.npcHotPotato}
              {npcType === 'LOGO_BATTLE' && t.npcLogoBattle}
            </h2>
            <span
              className={`font-mono-num text-[11px] font-bold px-2 py-0.5 border border-[#0b0e13] flex items-center gap-1.5 ${
                npcTotal > 0 ? 'bg-emerald-950/90 text-emerald-300' : 'bg-[#10141c] text-slate-300'
              }`}
            >
              <span
                className={`w-2 h-2 inline-block ${
                  npcTotal > 0 ? 'bg-emerald-400' : 'bg-slate-500'
                }`}
              />
              {npcTotal} {playerUnit}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              onClose();
            }}
            className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. SOCCER */}
        {npcType === 'SOCCER' && (
          <div className="space-y-4">
            <p className="text-sm text-slate-300">
              {lang === 'ar'
                ? 'لوبي انتظار خشبي كلاسيكي مع لاعبين حقيقيين. من 2 إلى 12 لاعباً، مدة المباراة دقيقتان.'
                : 'Classic wooden waiting lobby with real players online. 2 to 12 players (1v1 up to 6v6), 2-minute match.'}
            </p>
            <button
              type="button"
              onClick={() => handlePickMode('SOCCER')}
              className="mc-btn w-full py-3 px-4 text-sm font-bold text-white cursor-pointer flex items-center justify-between"
            >
              <span>{t.joinMatch} — {t.npcSoccer}</span>
              <span className="font-mono-num text-xs bg-black/35 border border-black/40 px-2 py-0.5 text-emerald-200">
                {countFor('SOCCER')} {playerUnit}
              </span>
            </button>
          </div>
        )}

        {/* 2. SOCCER DUELS — Minecraft-Style 9x3 Inventory Chest GUI */}
        {npcType === 'DUELS' && (
          <div className="space-y-3">
            <div className="bg-[#c6c6c6] border-4 border-[#373737] p-3 shadow-[inset_2px_2px_0_#ffffff,inset_-2px_-2px_0_#555555]">
              <div className="text-xs font-bold text-[#3f3f3f] mb-2">{t.duelsGuiTitle}</div>
              <div className="grid grid-cols-9 gap-1.5">
                {Array.from({ length: 27 }).map((_, idx) => {
                  const item = duelSlots.find((s) => s.slot === idx);
                  if (!item) {
                    return <div key={idx} className="mc-slot aspect-square" />;
                  }
                  const activeCount = countFor(item.mode);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onMouseEnter={() => setHoveredDuel(item)}
                      onFocus={() => setHoveredDuel(item)}
                      onClick={() => handlePickMode(item.mode)}
                      className="mc-slot aspect-square flex flex-col items-center justify-center relative cursor-pointer group"
                      title={`${item.title} (${activeCount} ${playerUnit})`}
                    >
                      {item.kind === 'ball' && (
                        <div
                          className="w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 border-slate-900"
                          style={{ backgroundColor: item.color }}
                        />
                      )}
                      {item.kind === 'bed' && <Bed className="w-5 h-5 text-red-700" />}
                      {item.kind === 'sky' && <Sparkles className="w-5 h-5 text-purple-700" />}
                      {item.kind === 'bridge' && <Sword className="w-5 h-5 text-rose-700" />}
                      <span className="font-mono-num text-[9px] font-bold text-slate-950 leading-none mt-0.5">
                        {item.badge}
                      </span>
                      <span
                        className={`absolute -top-1 -right-1 font-mono-num text-[9px] font-bold px-1 border border-slate-900 ${
                          activeCount > 0
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-700 text-slate-100'
                        }`}
                      >
                        {activeCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Minecraft Tooltip Box */}
            <div className="bg-[#12071c] border-2 border-[#3b1d63] px-3 py-2.5 min-h-[60px]">
              {hoveredDuel ? (
                <div>
                  <div className="text-sm font-bold text-amber-300 flex items-center justify-between">
                    <span>{hoveredDuel.title}</span>
                    <span className="font-mono-num text-xs text-sky-300">
                      {countFor(hoveredDuel.mode)} {playerUnit}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">{hoveredDuel.desc}</div>
                </div>
              ) : (
                <div className="text-xs text-slate-400">
                  {lang === 'ar'
                    ? 'اختر أي أيقونة من الحقيبة للبحث عن خصم حقيقي أونلاين.'
                    : 'Click any item slot in the chest inventory to queue for a real online opponent.'}
                </div>
              )}
            </div>

            {/* Mobile-friendly quick list mirror */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {duelSlots.map((item) => {
                const c = countFor(item.mode);
                return (
                  <button
                    key={item.mode}
                    type="button"
                    onClick={() => handlePickMode(item.mode)}
                    className="mc-btn-secondary px-2.5 py-2 text-xs font-bold text-slate-100 cursor-pointer flex items-center justify-between gap-1"
                  >
                    <span className="truncate">{item.title}</span>
                    <span className="font-mono-num text-[10px] bg-black/40 px-1.5 py-0.5 text-amber-300 shrink-0">
                      {c} {playerUnit}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. ONE NET */}
        {npcType === 'ONE_NET' && (
          <div className="space-y-2.5">
            {(
              [
                { mode: 'ONE_NET_SOLO', title: t.solo, desc: t.oneNetSoloDesc },
                { mode: 'ONE_NET_DUO', title: t.duo, desc: t.oneNetDuoDesc },
                { mode: 'ONE_NET_TRIPLE', title: t.triple, desc: t.oneNetTripleDesc },
              ] as const
            ).map((opt) => (
              <button
                key={opt.mode}
                type="button"
                onClick={() => handlePickMode(opt.mode)}
                className="mc-btn-secondary w-full p-3 text-start flex items-center justify-between gap-3 cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold text-amber-300">{opt.title}</div>
                  <div className="text-xs text-slate-300">{opt.desc}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-num text-xs bg-black/40 border border-slate-700 px-2 py-0.5 text-sky-300">
                    {countFor(opt.mode)} {playerUnit}
                  </span>
                  <Shield className="w-5 h-5 text-amber-400" />
                </div>
              </button>
            ))}
          </div>
        )}

        {/* 3b. POTATOLIGA OFFICIAL LEAGUE STADIUMS */}
        {npcType === 'POTATOLIGA' && (
          <div className="space-y-3">
            <p className="text-xs sm:text-sm text-slate-300">{t.potatoligaSubtitle}</p>

            <button
              type="button"
              onClick={() => handlePickMode('POTATOLIGA_PYARENA')}
              className="w-full p-4 bg-gradient-to-r from-[#090d16] via-[#0e1e14] to-[#090d16] border-2 border-[#22c55e] hover:border-emerald-300 text-start flex items-center justify-between gap-3 cursor-pointer shadow-md transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-[#16a34a] text-[#05080d] font-pixel text-[10px] font-black">
                    STADIUM #1
                  </span>
                  <span className="font-pixel text-base text-emerald-300">{t.pyArenaTitle}</span>
                </div>
                <div className="text-xs text-slate-300">{t.pyArenaDesc}</div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span className="font-mono-num text-xs bg-emerald-950/90 border border-emerald-500 px-2.5 py-0.5 text-emerald-300">
                  {countFor('POTATOLIGA_PYARENA')} {playerUnit}
                </span>
                <span className="mc-btn px-3 py-1 text-xs font-bold text-white">
                  {t.enterPyArena}
                </span>
              </div>
            </button>

            <div className="bg-[#10141c] border-2 border-dashed border-slate-700 p-3 flex items-center justify-between text-xs text-slate-400">
              <span>{t.moreStadiumsSoon}</span>
              <Trophy className="w-4 h-4 text-emerald-500/60" />
            </div>
          </div>
        )}

        {/* 4. OPEN WORLD (Sports City — 9 Varied Pitches) */}
        {npcType === 'OPEN_WORLD' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
              <span>{t.openWorldHint}</span>
              <span className="shrink-0 font-mono-num bg-[#10141c] border border-slate-700 px-2 py-0.5 text-sky-300">
                {countFor('OPEN_WORLD')} {playerUnit}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CITY_PITCHES.map((p) => (
                <button
                  key={p.index}
                  type="button"
                  onClick={() => handlePickMode('OPEN_WORLD', p.index)}
                  className="mc-btn py-2 px-3 text-xs font-bold text-white cursor-pointer flex items-center justify-between gap-2 text-start"
                >
                  <div className="min-w-0">
                    <div className="truncate">{isRtl ? p.nameAr : p.nameEn}</div>
                    <div className="text-[10px] font-normal text-amber-200/85">
                      {p.surface === 'grass'
                        ? isRtl
                          ? 'عشبي'
                          : 'Grass'
                        : p.surface === 'street'
                        ? isRtl
                          ? 'شوارع'
                          : 'Street'
                        : p.surface === 'hara'
                        ? isRtl
                          ? 'حارة رملي'
                          : 'Hara Sand'
                        : isRtl
                        ? 'بجدران'
                        : 'Walled'}
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-black/40 border border-sky-400/60 px-1.5 py-0.5 font-mono-num text-[10px] text-sky-200">
                    {p.formatLabel}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 5. BEDWARS */}
        {npcType === 'BEDWARS' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                { mode: 'BEDWARS_SOLO', label: t.solo },
                { mode: 'BEDWARS_DUO', label: t.duo },
                { mode: 'BEDWARS_TRIPLE', label: t.triple },
                { mode: 'BEDWARS_SQUAD', label: t.squad },
              ] as const
            ).map((opt) => (
              <button
                key={opt.mode}
                type="button"
                onClick={() => handlePickMode(opt.mode)}
                className="mc-btn py-3 px-4 text-sm font-bold text-white cursor-pointer flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2">
                  <Bed className="w-4 h-4" />
                  <span>{opt.label}</span>
                </span>
                <span className="font-mono-num text-xs bg-black/35 border border-black/40 px-2 py-0.5 text-emerald-200 shrink-0">
                  {countFor(opt.mode)} {playerUnit}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* 6. SKYWARS */}
        {npcType === 'SKYWARS' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                { mode: 'SKYWARS_SOLO', label: t.solo },
                { mode: 'SKYWARS_DUO', label: t.duo },
                { mode: 'SKYWARS_TRIPLE', label: t.triple },
                { mode: 'SKYWARS_SQUAD', label: t.squad },
              ] as const
            ).map((opt) => (
              <button
                key={opt.mode}
                type="button"
                onClick={() => handlePickMode(opt.mode)}
                className="mc-btn-gold py-3 px-4 text-sm font-bold text-slate-950 cursor-pointer flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>{opt.label}</span>
                </span>
                <span className="font-mono-num text-xs bg-black/20 border border-black/30 px-2 py-0.5 text-slate-950 shrink-0">
                  {countFor(opt.mode)} {playerUnit}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* 8. BALL TAG / سمكة */}
        {npcType === 'BALL_TAG' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-300 leading-relaxed">
              {lang === 'ar'
                ? 'لوبي انتظار مع لاعبين حقيقيين (3 لاعبين على الأقل). مسددان عشوائيان خارج الدائرة يصيبان من بالداخل. آخر صامد له 20 محاولة — إن نجا يفوز ويأخذ مكان المسدد.'
                : 'Waiting lobby with real players (min 3). 2 random shooters outside tag runners inside. Last survivor faces 20 shots — survive to win a shooter spot.'}
            </p>
            <button
              type="button"
              onClick={() => handlePickMode('BALL_TAG')}
              className="w-full py-2.5 px-3 text-xs sm:text-sm font-bold text-[#090b10] bg-[#06b6d4] hover:bg-[#22d3ee] border-2 border-black cursor-pointer flex items-center justify-between"
            >
              <span>{t.joinMatch} — {t.npcBallTag}</span>
              <span className="font-mono-num text-[11px] bg-black/20 px-2 py-0.5 text-[#090b10]">
                {countFor('BALL_TAG')} {playerUnit}
              </span>
            </button>
          </div>
        )}

        {/* 9. BRAIN QUIZ / مخ */}
        {npcType === 'BRAIN_QUIZ' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-300 leading-relaxed">
              {lang === 'ar'
                ? 'لوبي انتظار مع لاعبين حقيقيين. 30 جولة كروية عشوائية: 10 سهل، 10 متوسط، 10 صعب، مع أسئلة تاريخية وحديثة وسؤال يونس.'
                : 'Waiting lobby with real players (min 2). 30 random football rounds: 10 Easy, 10 Medium, 10 Hard — history, current season & fun trivia.'}
            </p>
            <button
              type="button"
              onClick={() => handlePickMode('BRAIN_QUIZ')}
              className="mc-btn-gold w-full py-2.5 px-3 text-xs sm:text-sm font-bold text-slate-950 cursor-pointer flex items-center justify-between"
            >
              <span>{t.joinMatch} — {t.npcBrainQuiz}</span>
              <span className="font-mono-num text-[11px] bg-black/20 px-2 py-0.5 text-slate-950">
                {countFor('BRAIN_QUIZ')} {playerUnit}
              </span>
            </button>
          </div>
        )}
        {/* 10. PY-BASKET (كرة سلة) */}
        {npcType === 'PY_BASKET' && (
          <div className="space-y-3">
            <div className="bg-[#0e1726] border border-orange-400/40 rounded-lg p-3 space-y-1.5 text-xs text-slate-200 leading-relaxed">
              <div className="font-bold text-orange-300">
                {lang === 'ar' ? 'قوانين بسيطة:' : 'Simple Rules:'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• ملعب كرة سلة كبير — نفس أسلوب PyArena لكن أوسع وأمتع.'
                  : '• Big pro basketball court — same fun PyArena style, much larger.'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• التسجيل داخل القوس = +2 نقطة · من خارج القوس = +3 نقاط.'
                  : '• Inside the arc = +2 pts · Outside the 3pt arc = +3 pts.'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• أول فريق يصل إلى 21 نقطة يفوز (أو الأعلى بعد 2:30 دقيقة).'
                  : '• First team to 21 points wins (or highest after 2:30).'}
              </div>
              <div className="text-amber-300/95 font-semibold">
                {lang === 'ar'
                  ? '• لوبي انتظار أونلاين: من 2 إلى 10 لاعبين (1 ضد 1 حتى 5 ضد 5).'
                  : '• Online waiting lobby: 2 to 10 players (1v1 up to 5v5).'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handlePickMode('PY_BASKET')}
              className="w-full py-2.5 px-3 text-xs sm:text-sm font-bold text-[#090b10] bg-gradient-to-r from-orange-400 to-amber-500 hover:brightness-110 border-2 border-black cursor-pointer flex items-center justify-between"
            >
              <span>{t.joinMatch} — PY-basket</span>
              <span className="font-mono-num text-[11px] bg-black/20 px-2 py-0.5 text-[#090b10]">
                {countFor('PY_BASKET')} {playerUnit}
              </span>
            </button>
          </div>
        )}
        {/* 11. ROCKET GHALABA (روكت ليج الغلابه) */}
        {npcType === 'ROCKET_GHALABA' && (
          <div className="space-y-3">
            <div className="bg-[#0e1726] border border-sky-400/40 rounded-lg p-3 space-y-1.5 text-xs text-slate-200 leading-relaxed">
              <div className="font-bold text-sky-300">
                {lang === 'ar' ? 'قوانين الملعب:' : 'Match Rules:'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• مباراة سيارات وكرة عملاقة — مدة المباراة 5 دقائق كاملة.'
                  : '• Car soccer with a giant ball — full 5:00 match.'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• في حال التعادل عند 0:00: وقت إضافي (أوفر تايم) واللي يسجل يفوز فوراً!'
                  : '• Tied at 0:00? Golden Goal Overtime — next goal wins!'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• انفجار للمرمى مع كل هدف + بوق الملعب + Shift للنيترو و Space لدفعة سريعة!'
                  : '• Explosive goal blast + stadium horn · Shift to Boost · Space to Flip!'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handlePickMode('ROCKET_GHALABA')}
              className="w-full py-2.5 px-3 text-xs sm:text-sm font-bold text-[#090b10] bg-gradient-to-r from-sky-400 to-cyan-400 hover:brightness-110 border-2 border-black cursor-pointer flex items-center justify-between"
            >
              <span>{t.joinMatch} — {t.npcRocketGhalaba}</span>
              <span className="font-mono-num text-[11px] bg-black/20 px-2 py-0.5 text-[#090b10]">
                {countFor('ROCKET_GHALABA')} {playerUnit}
              </span>
            </button>
          </div>
        )}
        {/* 12. AHLAM AL-ASR (احلام العصر) */}
        {npcType === 'AHLAM_ALASR' && (
          <div className="space-y-3">
            <div className="bg-[#1e1030] border border-pink-400/45 rounded-lg p-3 space-y-1.5 text-xs text-slate-200 leading-relaxed">
              <div className="font-bold text-pink-300">
                {lang === 'ar' ? 'قوانين الفوضى:' : 'Chaos Rules:'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• شوتر مجنون (الكل ضد الكل) — أول لاعب يوصل 15 قتلة يفوز!'
                  : '• Free-for-all chaos shooter — first to 15 kills wins!'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• مع كل قتلة يتغير سلاحك فوراً: أسلحة عادية أو أشياء غريبة!'
                  : '• Every kill swaps your weapon: normal guns or absurd dream objects!'}
              </div>
              <div className="text-amber-300/95 font-semibold">
                {lang === 'ar'
                  ? '• كرة ثلج · بطيخة · شبشب · مقلاية · موزة · دجاجة مطاطية · شاورما · دلة · طوبة...'
                  : '• Snowball · Watermelon · Flip-Flop · Pan · Banana · Chicken · Shawarma · Brick...'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handlePickMode('AHLAM_ALASR')}
              className="w-full py-2.5 px-3 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-500 hover:brightness-110 border-2 border-black cursor-pointer flex items-center justify-between"
            >
              <span>{t.joinMatch} — {t.npcAhlamAlAsr}</span>
              <span className="font-mono-num text-[11px] bg-black/30 px-2 py-0.5 text-white">
                {countFor('AHLAM_ALASR')} {playerUnit}
              </span>
            </button>
          </div>
        )}

        {/* 13. SHROOM RUSH (سباق الفطر) */}
        {npcType === 'SHROOM_RUSH' && (
          <div className="space-y-3">
            <div className="bg-[#12261a] border border-amber-400/45 rounded-lg p-3 space-y-1.5 text-xs text-slate-200 leading-relaxed">
              <div className="font-bold text-amber-300">
                {lang === 'ar' ? 'قوانين سباق الفطر:' : 'Shroom Rush Rules:'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• اجمع أكبر عدد من الفطر خلال 90 ثانية (أو أول لاعب يصل إلى 50 نقطة يفوز)!'
                  : '• Collect the most mushrooms in 90s (or first to 50 points wins)!'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• الأحمر +1 · الأزرق +2 وسرعة · الذهبي +5 · البنفسجي السام -2!'
                  : '• Red +1 · Blue +2 & Speed · Gold +5 · Purple Poison -2!'}
              </div>
              <div className="text-yellow-300/95 font-semibold">
                {lang === 'ar'
                  ? '• اضغط Space أو نقرة للاندفاع وصدم خصومك لسرقة نقطتين منهم!'
                  : '• Press Space / Click to bump-dash rivals and steal 2 points!'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handlePickMode('SHROOM_RUSH')}
              className="w-full py-2.5 px-3 text-xs sm:text-sm font-bold text-slate-950 bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 hover:brightness-110 border-2 border-black cursor-pointer flex items-center justify-between"
            >
              <span>{t.joinMatch} — {t.npcShroomRush}</span>
              <span className="font-mono-num text-[11px] bg-black/25 px-2 py-0.5 text-slate-950">
                {countFor('SHROOM_RUSH')} {playerUnit}
              </span>
            </button>
          </div>
        )}

        {/* 14. HOT POTATO (البطاطا الحارة) */}
        {npcType === 'HOT_POTATO_SPORE' && (
          <div className="space-y-3">
            <div className="bg-[#29140c] border border-orange-400/50 rounded-lg p-3 space-y-1.5 text-xs text-slate-200 leading-relaxed">
              <div className="font-bold text-orange-300">
                {lang === 'ar' ? 'قوانين البطاطا الحارة:' : 'Hot Potato Rules:'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• لاعب واحد يحمل البطاطا المشتعلة بعداد تنازلي (يأخذ سرعة إضافية)!'
                  : '• One player holds the sizzling Hot Potato bomb (with bonus speed)!'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• المس أي لاعب أو اندفع بـ Space لتمريرها قبل أن تنفجر فيك!'
                  : '• Touch any rival or lunge with Space to pass it before BOOM!'}
              </div>
              <div className="text-red-300/95 font-semibold">
                {lang === 'ar'
                  ? '• آخر لاعب صامد يفوز بالجولة!'
                  : '• Last player standing wins!'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handlePickMode('HOT_POTATO_SPORE')}
              className="w-full py-2.5 px-3 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 hover:brightness-110 border-2 border-black cursor-pointer flex items-center justify-between"
            >
              <span>{t.joinMatch} — {t.npcHotPotato}</span>
              <span className="font-mono-num text-[11px] bg-black/30 px-2 py-0.5 text-white">
                {countFor('HOT_POTATO_SPORE')} {playerUnit}
              </span>
            </button>
          </div>
        )}

        {npcType === 'LOGO_BATTLE' && (
          <div className="space-y-3">
            <div className="bg-[#0e131b] border-2 border-[#ec4899]/50 p-3 text-xs text-slate-200 space-y-1.5 leading-relaxed">
              <div className="text-pink-300 font-bold">
                {lang === 'ar'
                  ? '• يظهر شعار نادي أو لاعب أو كأس لمدة 3 دقائق رسم (Build Battle)!'
                  : '• Draw famous club crests, players & trophies in 3:00!'}
              </div>
              <div>
                {lang === 'ar'
                  ? '• بعد الرسم يبدأ التصويت بالتقييمات: أسطورية · حلوه · جيده · ميه · سيئه.'
                  : '• Vote on each player’s art with 5 ratings (Legendary → Bad).'}
              </div>
              <div className="text-amber-300 font-semibold">
                {lang === 'ar'
                  ? '• أعلى رسمة نقاط تفوز بالتحدي!'
                  : '• Highest voted drawing wins!'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handlePickMode('LOGO_BATTLE')}
              className="w-full py-2.5 px-3 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-pink-600 via-fuchsia-500 to-amber-500 hover:brightness-110 border-2 border-black cursor-pointer flex items-center justify-between"
            >
              <span>{t.joinMatch} — {t.npcLogoBattle}</span>
              <span className="font-mono-num text-[11px] bg-black/30 px-2 py-0.5 text-white">
                {countFor('LOGO_BATTLE')} {playerUnit}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function StadiumDirectoryModal({
  lang,
  stadiums,
  activeIndex,
  onWarp,
  onClose,
}: {
  lang: Language;
  stadiums: StadiumInfo[];
  activeIndex: number;
  onWarp: (index: number) => void;
  onClose: () => void;
}) {
  const t = TRANSLATIONS[lang];
  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="mc-panel w-full max-w-2xl p-5 space-y-4 max-h-[88dvh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-700 pb-3">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-sky-400" />
            <h2 className="font-pixel text-base text-amber-300">{t.openWorldTitle}</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {stadiums.map((st) => (
            <button
              key={st.index}
              type="button"
              onClick={() => {
                soundEngine.click();
                onWarp(st.index);
                onClose();
              }}
              className={`p-2.5 text-start border-2 cursor-pointer ${
                st.index === activeIndex
                  ? 'bg-amber-900/50 border-amber-400'
                  : 'bg-[#141923] border-slate-700 hover:border-slate-500'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate text-xs font-bold text-slate-100">
                  {lang === 'ar'
                    ? st.nameAr || `${t.stadiumLabel} #${st.index + 1}`
                    : st.nameEn || `${t.stadiumLabel} #${st.index + 1}`}
                </span>
                {st.formatLabel && (
                  <span className="shrink-0 rounded bg-sky-900/70 border border-sky-400/60 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-sky-200">
                    {st.formatLabel}
                  </span>
                )}
              </div>
              <div className="text-xs font-mono-num mt-1 flex items-center gap-1.5">
                <span className="text-red-400 font-bold">{st.redScore}</span>
                <span className="text-slate-500">-</span>
                <span className="text-blue-400 font-bold">{st.blueScore}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BedWarsShopModal({
  lang,
  hud,
  onBuy,
  onClose,
}: {
  lang: Language;
  hud: HudSnapshot;
  onBuy: (itemId: string) => void;
  onClose: () => void;
}) {
  const t = TRANSLATIONS[lang];
  const res = hud.humanResources;

  const items = [
    { id: 'wool', label: t.buyWool, cost: `4 ${t.iron}`, canAfford: res.iron >= 4, owned: false },
    {
      id: 'stone_sword',
      label: t.buyStoneSword,
      cost: `10 ${t.iron}`,
      canAfford: res.iron >= 10 && res.swordTier < 1,
      owned: res.swordTier >= 1,
    },
    {
      id: 'iron_sword',
      label: t.buyIronSword,
      cost: `7 ${t.gold}`,
      canAfford: res.gold >= 7 && res.swordTier < 2,
      owned: res.swordTier >= 2,
    },
    {
      id: 'kb_stick',
      label: t.buyKbStick,
      cost: `5 ${t.gold}`,
      canAfford: res.gold >= 5 && !res.hasKbStick,
      owned: res.hasKbStick,
    },
    { id: 'apple', label: t.buyGoldenApple, cost: `3 ${t.gold}`, canAfford: res.gold >= 3, owned: false },
    { id: 'speed', label: t.buySpeedBoots, cost: `2 ${t.diamond}`, canAfford: res.diamond >= 2, owned: false },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="mc-panel w-full max-w-md p-5 space-y-4 max-h-[88dvh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-slate-700 pb-3">
          <h2 className="font-pixel text-base text-amber-300">{t.shopTitle}</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-around bg-[#121620] border border-slate-700 py-2 text-xs font-mono-num">
          <span className="text-slate-200">{t.iron}: {res.iron}</span>
          <span className="text-amber-300">{t.gold}: {res.gold}</span>
          <span className="text-sky-300">{t.diamond}: {res.diamond}</span>
        </div>

        <div className="space-y-2">
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              disabled={!it.canAfford}
              onClick={() => onBuy(it.id)}
              className={`w-full px-3 py-2.5 flex items-center justify-between text-xs font-bold border-2 ${
                it.canAfford
                  ? 'mc-btn text-white cursor-pointer'
                  : 'bg-slate-800 border-slate-900 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span>{it.label}</span>
              <span className="font-mono-num">{it.owned ? 'OWNED' : it.cost}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function KeeperPickerModal({
  lang,
  candidates,
  onPick,
}: {
  lang: Language;
  candidates: HudSnapshot['keeperPickCandidates'];
  onPick: (playerId: string) => void;
}) {
  const t = TRANSLATIONS[lang];
  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="mc-panel w-full max-w-md p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-700 pb-3">
          <Trophy className="w-5 h-5 text-amber-300" />
          <h2 className="font-pixel text-base text-amber-300">{t.chooseNextKeeper}</h2>
        </div>
        <div className="grid grid-cols-2 gap-2.5 max-h-[55dvh] overflow-y-auto">
          {candidates.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                soundEngine.click();
                onPick(c.id);
              }}
              className="mc-btn-secondary p-2.5 text-xs font-bold text-slate-100 flex items-center gap-2 cursor-pointer"
            >
              <span
                className="w-4 h-4 rounded-full border border-black shrink-0"
                style={{ backgroundColor: c.color }}
              />
              <span className="truncate">{c.name}</span>
              <span className="font-mono-num text-amber-300 ms-auto">#{c.number}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
