import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type { HudSnapshot, Language } from '../types/game';
import { AHLAM_WEAPON_BY_ID } from '../engine/ahlamWeapons';

// =========================================================================
// 2. «سمكة» (BALL_TAG) — Compact Final-20-Shot Showdown Alert Only
//    (Round & Alive counts are cleanly shown in the top LaLigaScoreboard)
// =========================================================================
export const BallTagOverlay: React.FC<{ hud: HudSnapshot; lang: Language }> = ({ hud, lang }) => {
  if (hud.mode !== 'BALL_TAG' || hud.phase !== 'PLAYING' || !hud.ballTag || !hud.ballTag.finalShowdown) return null;
  const bt = hud.ballTag;

  return (
    <div
      className="pointer-events-none flex items-center justify-center select-none"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      <div className="bg-[#7f1d1d]/92 border border-amber-400 px-3 py-1 shadow-md flex items-center gap-2 font-pixel text-[11px]">
        <span className="text-[#fde047] font-bold">
          {lang === 'ar' ? 'الصامد الأخير!' : 'FINAL SURVIVOR!'}
        </span>
        <span className="text-white font-mono-num font-black">
          {bt.attemptsRemaining}/{bt.maxAttempts}
        </span>
        <span className="text-amber-200 text-[10px]">
          {lang === 'ar' ? 'محاولة' : 'left'}
        </span>
      </div>
    </div>
  );
};

// =========================================================================
// 3. «مخ» (BRAIN_QUIZ) — Compact 30-Round Football Trivia Card
// =========================================================================
interface BrainQuizOverlayProps {
  hud: HudSnapshot;
  lang: Language;
  localPlayerId: string;
  onAnswer: (choiceIndex: number) => void;
}

export const BrainQuizOverlay: React.FC<BrainQuizOverlayProps> = ({
  hud,
  lang,
  localPlayerId,
  onAnswer,
}) => {
  const bq = hud.mode === 'BRAIN_QUIZ' && hud.phase === 'PLAYING' ? hud.brainQuiz : undefined;
  const myChoice = bq ? bq.submittedAnswers[localPlayerId] : undefined;
  const hasAnswered = myChoice !== undefined;
  const isReveal = bq?.status === 'reveal';
  const choices = bq ? (lang === 'ar' ? bq.choicesAr : bq.choicesEn) : [];

  useEffect(() => {
    if (!bq) return;
    const onKey = (e: KeyboardEvent) => {
      if (hasAnswered || isReveal) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4') {
        const idx = Number(e.code.slice(5)) - 1;
        if (idx >= 0 && idx < choices.length) {
          soundEngine.click();
          onAnswer(idx);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bq, hasAnswered, isReveal, choices.length, onAnswer]);

  if (!bq) return null;

  const diffBadge =
    bq.difficulty === 'easy'
      ? { label: lang === 'ar' ? 'سهل' : 'EASY', color: '#22c55e' }
      : bq.difficulty === 'medium'
        ? { label: lang === 'ar' ? 'متوسط' : 'MED', color: '#f59e0b' }
        : { label: lang === 'ar' ? 'صعب' : 'HARD', color: '#ef4444' };

  const myScore = bq.playerScores[localPlayerId] ?? 0;
  const myStreak = bq.playerStreaks[localPlayerId] ?? 0;

  return (
    <div
      className="fixed inset-0 z-10 flex items-center justify-center pointer-events-auto bg-black/35 px-3 pt-20 pb-6 overflow-y-auto"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      <div className="w-full max-w-lg bg-[#0d121b]/95 border-2 border-amber-400/80 shadow-xl p-3.5 sm:p-4 font-pixel">
        <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 border-b border-white/15">
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 bg-amber-400 text-[#090b10] text-[11px] font-bold">
              {bq.roundIndex + 1}/30
            </span>
            <span
              className="px-2 py-0.5 text-[11px] font-bold text-[#090b10]"
              style={{ backgroundColor: diffBadge.color }}
            >
              {diffBadge.label}
            </span>
            {bq.isFun && (
              <span className="px-2 py-0.5 bg-pink-500 text-white text-[11px] font-bold">
                {lang === 'ar' ? 'يونس 🎉' : 'FUN 🎉'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="text-amber-300 font-bold">
              {lang === 'ar' ? `نقاط: ${myScore}` : `PTS: ${myScore}`}
            </span>
            {myStreak > 1 && <span className="text-emerald-400 font-bold">🔥x{myStreak}</span>}
            <span
              className={`px-2 py-0.5 border border-black font-mono-num font-bold ${
                bq.timeLeft <= 4 && !isReveal
                  ? 'bg-red-600 text-white'
                  : 'bg-[#172030] text-sky-300'
              }`}
            >
              {Math.ceil(bq.timeLeft)}s
            </span>
          </div>
        </div>

        <div className="w-full h-1.5 bg-[#07090e] my-2.5 overflow-hidden">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${((bq.roundIndex + 1) / 30) * 100}%`,
              backgroundColor: diffBadge.color,
            }}
          />
        </div>

        <div className="text-[10px] text-sky-400 mb-1">
          {lang === 'ar' ? bq.categoryAr : bq.categoryEn}
        </div>
        <h2 className="text-sm sm:text-base font-bold text-white leading-snug mb-3">
          {lang === 'ar' ? bq.promptAr : bq.promptEn}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {choices.map((label, idx) => {
            const isSelected = myChoice === idx;
            const isCorrect = isReveal && bq.correctIndex === idx;
            const isWrongSelected = isReveal && isSelected && bq.correctIndex !== idx;

            let bg = 'bg-[#172030] hover:bg-[#243147] border-white/15 text-white';
            if (isCorrect) {
              bg = 'bg-emerald-600 border-emerald-200 text-white';
            } else if (isWrongSelected) {
              bg = 'bg-red-600 border-red-200 text-white';
            } else if (isSelected) {
              bg = 'bg-amber-400 border-white text-[#090b10]';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={hasAnswered || isReveal}
                onClick={() => {
                  soundEngine.click();
                  onAnswer(idx);
                }}
                className={`min-h-[42px] px-3 py-2 border-2 text-xs sm:text-sm font-bold text-start transition-colors flex items-center justify-between gap-2 cursor-pointer ${bg} disabled:cursor-default`}
              >
                <span>{label}</span>
                <span className="text-[10px] opacity-65 shrink-0">{idx + 1}</span>
              </button>
            );
          })}
        </div>

        {isReveal && (
          <div className="mt-2.5 px-2.5 py-2 bg-[#07090e] border border-sky-400/50 text-[11px] text-slate-200">
            <span className="text-amber-300 font-bold me-1">
              {lang === 'ar' ? 'معلومة:' : 'Fact:'}
            </span>
            {lang === 'ar' ? bq.factAr : bq.factEn}
          </div>
        )}
      </div>
    </div>
  );
};

// =========================================================================
// 4. «روكت ليج الغلابه» (ROCKET_GHALABA) — Rocket Scoreboard + Boost Gauge
// =========================================================================
function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export const RocketGhalabaHud: React.FC<{ hud: HudSnapshot; lang: Language }> = ({ hud, lang }) => {
  if (hud.mode !== 'ROCKET_GHALABA' || (hud.phase !== 'PLAYING' && hud.phase !== 'GOAL_FREEZE')) {
    return null;
  }
  const rs = hud.rocketState;
  const isOT = Boolean(rs?.isOvertime);
  const boost = Math.max(0, Math.min(100, Math.round(hud.humanBoost ?? 100)));
  const redScore = hud.scores.red || 0;
  const blueScore = hud.scores.blue || 0;

  return (
    <>
      {/* Sleek Rocket League top-center scoreboard */}
      <div className="fixed top-[50px] left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none">
        <div
          dir="ltr"
          className="flex items-stretch shadow-[0_6px_22px_rgba(0,0,0,0.55)] border-2 border-slate-900 overflow-hidden"
        >
          <div className="bg-[#dc2626] min-w-[54px] px-2.5 py-1 flex items-center justify-center">
            <span className="font-mono-num text-xl sm:text-2xl font-black text-white leading-none">
              {redScore}
            </span>
          </div>
          <div
            className={`px-3.5 py-1 flex flex-col items-center justify-center min-w-[92px] ${
              isOT ? 'bg-amber-500 text-slate-950' : 'bg-[#0b1322] text-white'
            }`}
          >
            {isOT && (
              <span className="text-[8px] font-black uppercase tracking-widest leading-none mb-0.5">
                {lang === 'ar' ? 'أوفر تايم!' : 'OVERTIME'}
              </span>
            )}
            <span className="font-mono-num text-sm sm:text-base font-black leading-none">
              {isOT ? `+${fmtTime(rs?.overtimeElapsed ?? 0)}` : fmtTime(hud.timeRemaining)}
            </span>
          </div>
          <div className="bg-[#2563eb] min-w-[54px] px-2.5 py-1 flex items-center justify-center">
            <span className="font-mono-num text-xl sm:text-2xl font-black text-white leading-none">
              {blueScore}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom-center Boost Meter */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none">
        <div className="flex flex-col items-center gap-1">
          <div className="bg-[#090e1a]/92 border-2 border-sky-400/50 rounded-full px-3 py-1 flex items-center gap-2 shadow-lg">
            <span className="text-[10px] font-black text-amber-300 tracking-wider">
              {lang === 'ar' ? 'نيترو' : 'BOOST'}
            </span>
            <div className="w-28 sm:w-36 h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-950">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${boost}%`,
                  background:
                    boost > 60
                      ? 'linear-gradient(90deg, #facc15, #f97316)'
                      : 'linear-gradient(90deg, #38bdf8, #facc15)',
                }}
              />
            </div>
            <span className="font-mono-num text-xs font-black text-white w-7 text-end">
              {boost}
            </span>
          </div>
          <div className="hidden sm:block text-[10px] font-bold text-slate-200/85 bg-[#090e1a]/75 px-2 py-0.5 rounded">
            {lang === 'ar' ? 'Shift نيترو · Space دفعة · هدف ذهبي في الأوفر تايم' : 'Shift Boost · Space Flip · Golden Goal OT'}
          </div>
        </div>
      </div>
    </>
  );
};

// =========================================================================
// 5. «احلام العصر» (AHLAM_ALASR) — FFA Leaderboard, Killfeed & Weapon Card
// =========================================================================

const AHLAM_WEAPON_ICON: Record<string, string> = {
  pistol: '🔫',
  shotgun: '💥',
  smg: '🔥',
  sniper: '🎯',
  snowball: '❄️',
  watermelon: '🍉',
  shibshib: '🩴',
  pan: '🍳',
  banana: '🍌',
  chicken: '🐔',
  shawarma: '🌯',
  plunger: '🪠',
  dallah: '🫖',
  keyboard: '⌨️',
  pizza: '🍕',
  cactus: '🌵',
  brick: '🧱',
  ladle: '🥄',
};

export const AhlamAlAsrHud: React.FC<{ hud: HudSnapshot; lang: Language }> = ({ hud, lang }) => {
  if (hud.mode !== 'AHLAM_ALASR' || hud.phase !== 'PLAYING') return null;
  const st = hud.ahlamState;
  const target = st?.targetKills ?? 15;
  const wep = AHLAM_WEAPON_BY_ID[hud.humanWeapon ?? 'pistol'] || AHLAM_WEAPON_BY_ID.pistol;

  return (
    <>
      {/* Top-center compact FFA clock + leaders */}
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="fixed top-[50px] left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none max-w-[96vw]"
      >
        <div className="bg-[#1b0b2e]/92 border-2 border-pink-400/60 rounded-xl px-3 py-1.5 flex items-center gap-2.5 shadow-xl">
          <span className="font-mono-num text-xs sm:text-sm font-black text-amber-300 bg-black/40 px-2 py-0.5 rounded">
            {fmtTime(hud.timeRemaining)}
          </span>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {hud.scoreboardRows.map((r, i) => (
              <span key={i} className="flex items-center gap-1 text-[11px] font-bold whitespace-nowrap">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: r.color || '#f43f5e' }} />
                <span className="text-white">{r.label}</span>
                <span className="font-mono-num text-pink-300">{r.value}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Killfeed (top-right) */}
      {st?.killFeed && st.killFeed.length > 0 && (
        <div
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          className="fixed top-[98px] right-3 z-20 pointer-events-none select-none flex flex-col items-end gap-1"
        >
          {st.killFeed.map((kf) => (
            <div
              key={kf.id}
              className="bg-[#0b0e16]/88 border border-pink-400/40 px-2 py-0.5 rounded text-[10px] sm:text-[11px] font-bold text-white flex items-center gap-1 shadow"
            >
              <span className="text-amber-300">{kf.killerName}</span>
              <span>{AHLAM_WEAPON_ICON[kf.weaponId] || '✨'}</span>
              <span className="text-slate-300">{kf.victimName}</span>
            </div>
          ))}
        </div>
      )}

      {/* Bottom-center Active Weird Weapon Card */}
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none"
      >
        <div
          className="bg-[#1b0b2e]/94 border-2 rounded-xl px-3.5 py-2 flex items-center gap-3 shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
          style={{ borderColor: wep.isWeird ? '#f43f5e' : '#38bdf8' }}
        >
          <span className="text-2xl sm:text-3xl leading-none">{AHLAM_WEAPON_ICON[wep.id] || '🔫'}</span>
          <div className="flex flex-col leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-xs sm:text-sm font-black text-white">
                {lang === 'ar' ? wep.nameAr : wep.nameEn}
              </span>
              <span
                className={`text-[9px] font-black px-1.5 py-0.5 rounded ${
                  wep.isWeird ? 'bg-pink-500 text-white' : 'bg-sky-500 text-slate-950'
                }`}
              >
                {wep.isWeird ? (lang === 'ar' ? 'غريب!' : 'WEIRD!') : (lang === 'ar' ? 'عادي' : 'NORMAL')}
              </span>
            </div>
            <span className="font-mono-num text-[10px] text-amber-300 font-bold mt-0.5">
              {lang === 'ar'
                ? `قتلاتك: ${hud.humanKills ?? 0}/${target}`
                : `Kills: ${hud.humanKills ?? 0}/${target}`}
            </span>
          </div>
        </div>
      </div>
    </>
  );
};

// =========================================================================
// 6. «سباق الفطر» (SHROOM_RUSH) — Compact Top Leaderboard & Bottom Legend
// =========================================================================
export const ShroomRushHud: React.FC<{ hud: HudSnapshot; lang: Language }> = ({ hud, lang }) => {
  if (hud.mode !== 'SHROOM_RUSH' || hud.phase !== 'PLAYING') return null;
  const target = hud.shroomRushState?.targetScore ?? 50;
  return (
    <>
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="fixed top-[50px] left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none max-w-[96vw]"
      >
        <div className="bg-[#11261a]/94 border-2 border-amber-400/70 rounded-xl px-3 py-1.5 flex items-center gap-2.5 shadow-xl">
          <span className="font-mono-num text-xs sm:text-sm font-black text-amber-300 bg-black/40 px-2 py-0.5 rounded">
            {fmtTime(hud.timeRemaining)}
          </span>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {hud.scoreboardRows.map((r, i) => (
              <span key={i} className="flex items-center gap-1 text-[11px] font-bold whitespace-nowrap">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: r.color || '#facc15' }} />
                <span className="text-white">{r.label}</span>
                <span className="font-mono-num text-amber-300">{r.value}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none"
      >
        <div className="bg-[#0d1f15]/92 border border-amber-400/50 rounded-full px-3.5 py-1 flex items-center gap-2.5 text-[11px] font-bold text-slate-100 shadow-lg whitespace-nowrap">
          <span className="text-amber-300 font-mono-num">
            🍄 {hud.humanMushrooms ?? 0}/{target}
          </span>
          <span className="hidden sm:inline text-slate-300">
            {lang === 'ar'
              ? '🔴+1 · 🔵+2 · 🟡+5 · 🟣-2 · Space لسرقة 2'
              : '🔴+1 · 🔵+2 · 🟡+5 · 🟣-2 · Space Steal 2'}
          </span>
        </div>
      </div>
    </>
  );
};

// =========================================================================
// 7. «البطاطا الحارة» (HOT_POTATO_SPORE) — Fuse Timer & Alive Counter
// =========================================================================
export const HotPotatoHud: React.FC<{ hud: HudSnapshot; lang: Language }> = ({ hud, lang }) => {
  if (hud.mode !== 'HOT_POTATO_SPORE' || hud.phase !== 'PLAYING') return null;
  const st = hud.hotPotatoState;
  const fuse = Math.max(0, Math.ceil(st?.fuseLeft ?? 0));
  const urgent = fuse <= 3 && fuse > 0;
  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="fixed top-[50px] left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none"
    >
      <div
        className={`border-2 rounded-xl px-4 py-1.5 flex items-center gap-3 shadow-xl ${
          urgent
            ? 'bg-red-900/95 border-yellow-300 animate-pulse'
            : 'bg-[#2a120a]/94 border-orange-400/80'
        }`}
      >
        <span className="text-sm sm:text-base font-black text-amber-200">
          {lang === 'ar' ? `الجولة ${st?.round ?? 1}` : `RD ${st?.round ?? 1}`}
        </span>
        <span className="font-mono-num text-base sm:text-lg font-black text-white bg-black/45 px-2.5 py-0.5 rounded">
          {st?.resetTimer && st.resetTimer > 0 ? '💥' : `🥔 ${fuse}s`}
        </span>
        <span className="text-xs font-bold text-orange-200 font-mono-num">
          {hud.scoreboardRows[0]?.value ?? ''}
        </span>
      </div>
    </div>
  );
};

