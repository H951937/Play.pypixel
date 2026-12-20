import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type { HudSnapshot, Language, TwentyFiveTrickId } from '../types/game';

// =========================================================================
// 1. «تسديدات مميزه» — STRICTLY RENDERED ONLY IN MODE === 'TWENTY_FIVE'
// =========================================================================
interface TwentyFiveSpecialShotsBarProps {
  hud: HudSnapshot;
  lang: Language;
  onTrick: (trickId: TwentyFiveTrickId) => void;
}

const TRICKS: {
  id: TwentyFiveTrickId;
  ar: string;
  en: string;
  dmg: number;
  color: string;
}[] = [
  { id: 'header', ar: 'رأس', en: 'Header', dmg: 2, color: '#38bdf8' },
  { id: 'double', ar: 'دبل', en: 'Bicycle', dmg: 3, color: '#a855f7' },
  { id: 'rabona', ar: 'رابونا', en: 'Rabona', dmg: 4, color: '#facc15' },
  { id: 'heel', ar: 'كعب', en: 'Backheel', dmg: 5, color: '#fb7185' },
  { id: 'scorpion', ar: 'عقرب', en: 'Scorpion', dmg: 5, color: '#f97316' },
];

export const TwentyFiveSpecialShotsBar: React.FC<TwentyFiveSpecialShotsBarProps> = ({
  hud,
  lang,
  onTrick,
}) => {
  const [open, setOpen] = useState(false);

  // Absolute guard: NEVER render outside TWENTY_FIVE
  if (hud.mode !== 'TWENTY_FIVE' || hud.phase !== 'PLAYING' || !hud.twentyFive) {
    return null;
  }

  const disabled = hud.humanIsKeeper || hud.twentyFive.trickCooldown > 0.05;

  return (
    <div
      className="pointer-events-auto flex flex-col items-center gap-1.5 select-none"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      {open && !hud.humanIsKeeper && (
        <div className="flex flex-wrap items-center justify-center gap-1 bg-[#0b0e14]/95 border border-amber-400/70 p-1.5 shadow-lg">
          {TRICKS.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={disabled}
              onClick={() => {
                soundEngine.click();
                onTrick(t.id);
                setOpen(false);
              }}
              className="h-8 px-2.5 border border-black font-pixel text-[11px] font-bold text-[#090b10] transition-transform active:translate-y-0.5 disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: t.color }}
            >
              <span>{lang === 'ar' ? t.ar : t.en}</span>
              <span className="ms-1 text-[10px] opacity-80">-{t.dmg}</span>
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        disabled={hud.humanIsKeeper}
        onClick={() => {
          soundEngine.click();
          setOpen((v) => !v);
        }}
        className={`h-9 px-3.5 border-2 border-black font-pixel text-xs font-bold shadow-md transition-transform active:translate-y-0.5 cursor-pointer ${
          hud.humanIsKeeper
            ? 'bg-slate-700 text-slate-300 cursor-not-allowed'
            : open
              ? 'bg-[#facc15] text-[#090b10]'
              : 'bg-[#f97316] hover:bg-[#fb923c] text-[#090b10]'
        }`}
      >
        {hud.humanIsKeeper
          ? lang === 'ar'
            ? 'أنت الحارس'
            : 'KEEPER'
          : lang === 'ar'
            ? 'تسديدات مميزه'
            : 'Special Shots'}
      </button>
    </div>
  );
};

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
