import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Pause,
  Play,
  RotateCcw,
  Target,
  User,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { GoalReplayClip } from '../types/game';

interface ReplayOverlayProps {
  lang: Language;
  clips: GoalReplayClip[];
  activeClip: GoalReplayClip;
  playbackTime: number;
  playing: boolean;
  speed: number;
  cameraFocus: 'BALL' | 'SCORER';
  onSelectClip: (clipId: string) => void;
  onSeek: (time: number) => void;
  onTogglePlay: () => void;
  onStep: (deltaSec: number) => void;
  onRestart: () => void;
  onChangeSpeed: (speed: number) => void;
  onToggleCamera: () => void;
  onClose: () => void;
}

const SPEED_OPTIONS = [0.25, 0.5, 1, 2];

export function ReplayOverlay({
  lang,
  clips,
  activeClip,
  playbackTime,
  playing,
  speed,
  cameraFocus,
  onSelectClip,
  onSeek,
  onTogglePlay,
  onStep,
  onRestart,
  onChangeSpeed,
  onToggleCamera,
  onClose,
}: ReplayOverlayProps) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const duration = Math.max(0.1, activeClip.duration);
  const progressPct = Math.max(0, Math.min(100, (playbackTime / duration) * 100));
  const goalPct = Math.max(0, Math.min(100, (activeClip.goalMomentTime / duration) * 100));

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-3 sm:p-5"
    >
      {/* Top Broadcast Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 pointer-events-auto">
        <div className="bg-[#0d1118]/92 border-2 border-[#05070a] px-3 py-2 flex flex-wrap items-center gap-3 shadow-lg">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-red-500 animate-pulse border border-red-200 inline-block" />
            <Film className="w-4 h-4 text-amber-300" />
            <span className="font-pixel text-xs sm:text-sm text-amber-300 tracking-wide">
              {t.instantReplay}
            </span>
          </div>

          <div className="h-4 w-0.5 bg-slate-700 hidden sm:block" />

          <div className="flex items-center gap-2 text-xs">
            <span
              className="px-1.5 py-0.5 font-bold text-[11px] text-slate-950 border border-[#05070a]"
              style={{ backgroundColor: activeClip.teamColor || '#facc15' }}
            >
              {t.replayGoalLabel} #{activeClip.goalIndex}
            </span>
            <span className="font-bold text-white truncate max-w-[140px]">
              {activeClip.scorerName}
            </span>
            <span className="font-mono-num text-amber-200 bg-[#151b26] border border-slate-700 px-1.5 py-0.5">
              {activeClip.scoreLabel}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            onClose();
          }}
          className="mc-btn-secondary h-10 px-3 flex items-center gap-1.5 text-xs font-bold text-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4 text-red-300" />
          <span>{t.replayExit}</span>
          <span className="hidden sm:inline font-mono-num text-[10px] text-slate-400">[R]</span>
        </button>
      </div>

      {/* Goal Selector + Broadcast Control Deck */}
      <div className="w-full max-w-2xl mx-auto space-y-2 pointer-events-auto">
        {clips.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 justify-start sm:justify-center">
            {clips.map((c) => {
              const selected = c.id === activeClip.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    soundEngine.click();
                    onSelectClip(c.id);
                  }}
                  className={`shrink-0 px-2.5 py-1.5 text-xs font-bold border-2 flex items-center gap-1.5 cursor-pointer ${
                    selected
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-[#0d1118]/90 text-slate-200 border-[#05070a] hover:border-slate-500'
                  }`}
                >
                  <span
                    className="w-2 h-2 border border-black/50 inline-block"
                    style={{ backgroundColor: c.teamColor || '#facc15' }}
                  />
                  <span>
                    #{c.goalIndex} {c.scorerName}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="bg-[#0d1118]/95 border-2 border-[#05070a] p-3 space-y-2.5 shadow-xl">
          {/* Interactive Timeline Scrubber with Goal-Line Marker */}
          <div className="flex items-center gap-2.5" dir="ltr">
            <span className="font-mono-num text-[11px] text-slate-200 w-10 text-right shrink-0">
              {playbackTime.toFixed(1)}s
            </span>
            <div className="relative flex-1 h-6 flex items-center">
              <div className="w-full h-2.5 bg-[#1b2230] border border-[#05070a] relative overflow-hidden">
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${progressPct}%` }}
                />
                {/* Exact Goal Moment Marker */}
                <div
                  title={t.replayGoalLabel}
                  className="absolute top-0 bottom-0 w-1 bg-amber-300 shadow-[0_0_6px_#fde047]"
                  style={{ left: `calc(${goalPct}% - 2px)` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration}
                step={0.02}
                value={Math.min(duration, Math.max(0, playbackTime))}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label={t.instantReplay}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
            <span className="font-mono-num text-[11px] text-slate-400 w-10 shrink-0">
              {duration.toFixed(1)}s
            </span>
          </div>

          {/* Transport + Speed + Camera Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5" dir="ltr">
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  onRestart();
                }}
                className="mc-btn-secondary w-9 h-9 flex items-center justify-center text-slate-100 cursor-pointer"
                title="Restart"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  onStep(-0.5);
                }}
                className="mc-btn-secondary h-9 px-2 flex items-center gap-0.5 text-[11px] font-mono-num font-bold text-slate-100 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>0.5s</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  onTogglePlay();
                }}
                className="mc-btn h-9 px-3.5 flex items-center justify-center text-white cursor-pointer"
                aria-label={playing ? 'Pause' : 'Play'}
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  onStep(0.5);
                }}
                className="mc-btn-secondary h-9 px-2 flex items-center gap-0.5 text-[11px] font-mono-num font-bold text-slate-100 cursor-pointer"
              >
                <span>0.5s</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex items-center gap-1 bg-[#141923] border border-[#05070a] p-0.5" dir="ltr">
                {SPEED_OPTIONS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => {
                      soundEngine.click();
                      onChangeSpeed(sp);
                    }}
                    className={`px-2 py-1 text-[11px] font-mono-num font-bold cursor-pointer ${
                      speed === sp
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  onToggleCamera();
                }}
                className="mc-btn-secondary h-9 px-2.5 flex items-center gap-1.5 text-xs font-bold text-sky-300 cursor-pointer"
              >
                {cameraFocus === 'BALL' ? (
                  <Target className="w-3.5 h-3.5" />
                ) : (
                  <User className="w-3.5 h-3.5" />
                )}
                <span>
                  {cameraFocus === 'BALL' ? t.replayCameraBall : t.replayCameraScorer}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
