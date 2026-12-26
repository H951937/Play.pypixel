import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eraser, Eye, EyeOff, PaintBucket, Pencil, RotateCcw, Trash2, Trophy } from 'lucide-react';
import type { HudSnapshot, Language, LogoVoteRating } from '../types/game';
import {
  EMPTY_LOGO_GRID,
  LOGO_COLOR_MAP,
  LOGO_GRID_SIZE,
  LOGO_PALETTE,
  LOGO_VOTE_RATINGS,
} from '../engine/logoBattleBank';

interface LogoBattleOverlayProps {
  hud: HudSnapshot;
  lang: Language;
  localPlayerId: string;
  onSubmitDrawing: (grid: string, ready?: boolean) => void;
  onVote: (targetId: string, rating: LogoVoteRating) => void;
}

type ToolMode = 'brush' | 'eraser' | 'fill';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function floodFill(cells: string[], startIdx: number, replacement: string): string[] {
  const target = cells[startIdx];
  if (target === replacement) return cells;
  const next = cells.slice();
  const stack: number[] = [startIdx];
  while (stack.length > 0) {
    const idx = stack.pop()!;
    if (next[idx] !== target) continue;
    next[idx] = replacement;
    const x = idx % LOGO_GRID_SIZE;
    const y = Math.floor(idx / LOGO_GRID_SIZE);
    if (x > 0) stack.push(idx - 1);
    if (x < LOGO_GRID_SIZE - 1) stack.push(idx + 1);
    if (y > 0) stack.push(idx - LOGO_GRID_SIZE);
    if (y < LOGO_GRID_SIZE - 1) stack.push(idx + LOGO_GRID_SIZE);
  }
  return next;
}

export const PixelGridPreview: React.FC<{
  grid: string;
  pixelSize?: number;
  showGridLines?: boolean;
  className?: string;
}> = ({ grid, pixelSize = 8, showGridLines = false, className = '' }) => {
  const cells = useMemo(() => {
    const padded = (grid + EMPTY_LOGO_GRID).slice(0, LOGO_GRID_SIZE * LOGO_GRID_SIZE);
    return padded.split('');
  }, [grid]);

  const totalSize = LOGO_GRID_SIZE * pixelSize;

  return (
    <div
      className={`grid shrink-0 overflow-hidden rounded-sm border-2 border-[#0f172a] bg-[#f8fafc] ${className}`}
      style={{
        width: totalSize,
        height: totalSize,
        gridTemplateColumns: `repeat(${LOGO_GRID_SIZE}, 1fr)`,
        gridTemplateRows: `repeat(${LOGO_GRID_SIZE}, 1fr)`,
      }}
    >
      {cells.map((ch, i) => (
        <div
          key={i}
          style={{
            backgroundColor: ch === '.' ? '#f8fafc' : LOGO_COLOR_MAP[ch] || '#f8fafc',
            boxShadow: showGridLines ? 'inset 0 0 0 0.5px rgba(15,23,42,0.12)' : undefined,
          }}
        />
      ))}
    </div>
  );
};

export const LogoBattleOverlay: React.FC<LogoBattleOverlayProps> = ({
  hud,
  lang,
  localPlayerId,
  onSubmitDrawing,
  onVote,
}) => {
  const isAr = lang === 'ar';
  const lb = hud.mode === 'LOGO_BATTLE' ? hud.logoBattleState : undefined;

  const [cells, setCells] = useState<string[]>(() => EMPTY_LOGO_GRID.split(''));
  const [history, setHistory] = useState<string[][]>([]);
  const [activeColor, setActiveColor] = useState<string>('0');
  const [tool, setTool] = useState<ToolMode>('brush');
  const [showRef, setShowRef] = useState(true);
  const [localDone, setLocalDone] = useState(false);

  const isPaintingRef = useRef(false);
  const lastPaintedIdxRef = useRef<number>(-1);
  const lastPromptIdRef = useRef<string>('');
  const dirtyRef = useRef(false);
  const cellsRef = useRef<string[]>(cells);
  cellsRef.current = cells;
  const boardRef = useRef<HTMLDivElement | null>(null);

  // Reset local editor whenever a fresh round/prompt starts
  useEffect(() => {
    if (!lb) return;
    if (lb.phase === 'drawing' && lb.promptId !== lastPromptIdRef.current) {
      lastPromptIdRef.current = lb.promptId;
      const blank = EMPTY_LOGO_GRID.split('');
      setCells(blank);
      setHistory([]);
      setLocalDone(false);
      dirtyRef.current = false;
    }
  }, [lb?.promptId, lb?.phase]);

  // Periodically sync drawing to server so it's always captured before timer hits 0
  useEffect(() => {
    if (!lb || lb.phase !== 'drawing' || hud.phase !== 'PLAYING') return;
    const id = window.setInterval(() => {
      if (dirtyRef.current) {
        dirtyRef.current = false;
        onSubmitDrawing(cellsRef.current.join(''), false);
      }
    }, 2200);
    return () => window.clearInterval(id);
  }, [lb?.phase, hud.phase, onSubmitDrawing]);

  // Push one final snapshot right as drawing time approaches 0
  useEffect(() => {
    if (!lb || lb.phase !== 'drawing' || hud.phase !== 'PLAYING') return;
    if (lb.timeLeft <= 2 && dirtyRef.current) {
      dirtyRef.current = false;
      onSubmitDrawing(cellsRef.current.join(''), false);
    }
  }, [lb?.phase, lb?.timeLeft, hud.phase, onSubmitDrawing]);

  const applyAtIndex = useCallback(
    (idx: number, pushHistory: boolean) => {
      if (idx < 0 || idx >= LOGO_GRID_SIZE * LOGO_GRID_SIZE) return;
      const replacement = tool === 'eraser' ? '.' : activeColor;
      setCells((prev) => {
        if (tool === 'fill') {
          if (prev[idx] === replacement) return prev;
          if (pushHistory) setHistory((h) => [...h.slice(-18), prev]);
          dirtyRef.current = true;
          return floodFill(prev, idx, replacement);
        }
        if (prev[idx] === replacement) return prev;
        if (pushHistory) setHistory((h) => [...h.slice(-18), prev]);
        const next = prev.slice();
        next[idx] = replacement;
        dirtyRef.current = true;
        return next;
      });
    },
    [activeColor, tool]
  );

  const getIndexFromPoint = useCallback((clientX: number, clientY: number): number => {
    const el = boardRef.current;
    if (!el) return -1;
    const rect = el.getBoundingClientRect();
    const rx = (clientX - rect.left) / rect.width;
    const ry = (clientY - rect.top) / rect.height;
    if (rx < 0 || rx >= 1 || ry < 0 || ry >= 1) return -1;
    const gx = Math.floor(rx * LOGO_GRID_SIZE);
    const gy = Math.floor(ry * LOGO_GRID_SIZE);
    return gy * LOGO_GRID_SIZE + gx;
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!lb || lb.phase !== 'drawing' || localDone) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const idx = getIndexFromPoint(e.clientX, e.clientY);
    if (idx < 0) return;
    isPaintingRef.current = true;
    lastPaintedIdxRef.current = idx;
    applyAtIndex(idx, true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPaintingRef.current || tool === 'fill' || localDone) return;
    const idx = getIndexFromPoint(e.clientX, e.clientY);
    if (idx < 0 || idx === lastPaintedIdxRef.current) return;
    lastPaintedIdxRef.current = idx;
    applyAtIndex(idx, false);
  };

  const handlePointerUp = () => {
    isPaintingRef.current = false;
    lastPaintedIdxRef.current = -1;
  };

  const handleUndo = () => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const last = h[h.length - 1];
      setCells(last);
      dirtyRef.current = true;
      return h.slice(0, -1);
    });
  };

  const handleClear = () => {
    setHistory((h) => [...h.slice(-18), cellsRef.current]);
    setCells(EMPTY_LOGO_GRID.split(''));
    dirtyRef.current = true;
  };

  const handleDone = () => {
    dirtyRef.current = false;
    setLocalDone(true);
    onSubmitDrawing(cellsRef.current.join(''), true);
  };

  if (!lb) return null;

  const promptTitle = isAr ? lb.promptNameAr : lb.promptNameEn;
  const catLabel =
    lb.promptCategory === 'club'
      ? isAr
        ? 'نادي'
        : 'Club'
      : lb.promptCategory === 'player'
      ? isAr
        ? 'لاعب'
        : 'Player'
      : lb.promptCategory === 'nation'
      ? isAr
        ? 'منتخب'
        : 'Nation'
      : isAr
      ? 'كأس / كرة'
      : 'Trophy';

  // ---- RESULTS PODIUM (displayed cleanly at top of screen above victory banner) ----
  if (hud.phase === 'ENDED' || lb.phase === 'results') {
    const order =
      lb.voteOrder.length > 0 ? lb.voteOrder : Object.keys(lb.scores || {});
    const ranked = [...order]
      .map((id) => ({
        id,
        name: lb.artistNames[id] || id.slice(0, 6),
        score: lb.scores[id] ?? 0,
        grid: lb.submissions[id] || EMPTY_LOGO_GRID,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (ranked.length === 0) return null;

    return (
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="pointer-events-none fixed inset-x-0 top-14 z-40 flex justify-center px-3"
      >
        <div className="pointer-events-auto w-full max-w-xl rounded-lg border-2 border-[#f59e0b] bg-[#0f172a]/95 p-3 shadow-2xl">
          <div className="mb-2 flex items-center justify-center gap-2 text-sm font-black text-[#facc15]">
            <Trophy className="h-4 w-4" />
            <span>
              {isAr ? `أفضل الرسومات — ${promptTitle}` : `Top Drawings — ${promptTitle}`}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {ranked.map((entry, idx) => (
              <div
                key={entry.id}
                className={`flex flex-col items-center rounded-md border p-2 ${
                  idx === 0
                    ? 'border-[#facc15] bg-[#422006]/50'
                    : 'border-[#334155] bg-[#1e293b]/80'
                }`}
              >
                <span className="mb-1 text-[11px] font-black text-[#facc15]">
                  #{idx + 1} · {entry.score} {isAr ? 'ن' : 'pt'}
                </span>
                <PixelGridPreview grid={entry.grid} pixelSize={5} />
                <span className="mt-1 max-w-full truncate text-[11px] font-bold text-white">
                  {entry.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase !== 'PLAYING') return null;

  // ---- PHASE 1: DRAWING STUDIO (3:00) ----
  if (lb.phase === 'drawing') {
    const lowTime = lb.timeLeft <= 30;
    const readyCount = lb.readyIds.length;
    const isReady = localDone || lb.readyIds.includes(localPlayerId);

    return (
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="pointer-events-auto fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#090d16]/75 p-2 sm:p-4 backdrop-blur-[2px]"
      >
        <div className="flex w-full max-w-4xl flex-col gap-2 rounded-xl border-2 border-[#ec4899]/80 bg-[#0f172a]/96 p-2.5 sm:p-4 shadow-2xl max-h-[96vh] overflow-y-auto">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#334155] pb-2">
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#ec4899] px-2 py-0.5 text-[11px] font-black text-white">
                {catLabel}
              </span>
              <span className="text-sm sm:text-base font-black text-white">{promptTitle}</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded border border-[#334155] bg-[#1e293b] px-2 py-0.5 text-[11px] font-bold text-[#94a3b8]">
                {isAr ? `جاهز ${readyCount}/${hud.playerCount}` : `Ready ${readyCount}/${hud.playerCount}`}
              </span>
              <span
                className={`rounded px-2.5 py-0.5 font-mono text-sm sm:text-base font-black ${
                  lowTime
                    ? 'animate-pulse bg-[#dc2626] text-white'
                    : 'bg-[#1e293b] text-[#facc15] border border-[#f59e0b]/50'
                }`}
              >
                {formatClock(lb.timeLeft)}
              </span>
            </div>
          </div>

          {/* Main Studio Body */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start justify-center gap-3 sm:gap-5">
            {/* Reference Crest Column */}
            <div className="flex sm:flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => setShowRef((v) => !v)}
                className="flex items-center gap-1 rounded border border-[#475569] bg-[#1e293b] px-2 py-1 text-[11px] font-bold text-[#e2e8f0] hover:bg-[#334155]"
              >
                {showRef ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{isAr ? (showRef ? 'إخفاء المرجع' : 'إظهار المرجع') : showRef ? 'Hide Ref' : 'Show Ref'}</span>
              </button>
              {showRef && (
                <div className="flex flex-col items-center rounded-lg border border-[#334155] bg-[#1e293b]/80 p-2">
                  <span className="mb-1 text-[10px] font-bold text-[#cbd5e1]">
                    {isAr ? 'الشعار المطلوب' : 'Reference'}
                  </span>
                  <PixelGridPreview grid={lb.promptGrid} pixelSize={8} showGridLines />
                </div>
              )}
            </div>

            {/* Interactive 16x16 Drawing Canvas */}
            <div className="flex flex-col items-center gap-2">
              <div
                ref={boardRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`grid select-none touch-none overflow-hidden rounded-md border-[3px] ${
                  isReady ? 'border-[#22c55e] opacity-85' : 'border-[#f472b6]'
                } bg-[#f8fafc] shadow-lg cursor-crosshair w-[256px] h-[256px] sm:w-[320px] sm:h-[320px]`}
                style={{
                  gridTemplateColumns: `repeat(${LOGO_GRID_SIZE}, 1fr)`,
                  gridTemplateRows: `repeat(${LOGO_GRID_SIZE}, 1fr)`,
                }}
              >
                {cells.map((ch, i) => (
                  <div
                    key={i}
                    style={{
                      backgroundColor: ch === '.' ? '#f8fafc' : LOGO_COLOR_MAP[ch] || '#f8fafc',
                      boxShadow: 'inset 0 0 0 0.5px rgba(15,23,42,0.12)',
                    }}
                  />
                ))}
              </div>

              {isReady && (
                <div className="rounded-md bg-[#14532d]/90 border border-[#22c55e] px-3 py-1 text-xs font-black text-[#bbf7d0]">
                  {isAr ? 'تم إرسال رسمتك! بانتظار البقية للتصويت...' : 'Submitted! Waiting for others...'}
                </div>
              )}
            </div>

            {/* Tools & Palette Column */}
            <div className="flex w-full sm:w-[196px] flex-col gap-2">
              {/* Tools */}
              <div className="grid grid-cols-5 sm:grid-cols-3 gap-1.5">
                <button
                  type="button"
                  disabled={isReady}
                  onClick={() => setTool('brush')}
                  title={isAr ? 'قلم' : 'Brush'}
                  className={`flex flex-col items-center justify-center rounded border py-1.5 text-[10px] font-bold transition ${
                    tool === 'brush'
                      ? 'border-[#f472b6] bg-[#be185d] text-white'
                      : 'border-[#334155] bg-[#1e293b] text-[#cbd5e1] hover:bg-[#334155]'
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{isAr ? 'قلم' : 'Draw'}</span>
                </button>
                <button
                  type="button"
                  disabled={isReady}
                  onClick={() => setTool('fill')}
                  title={isAr ? 'تعبئة' : 'Fill'}
                  className={`flex flex-col items-center justify-center rounded border py-1.5 text-[10px] font-bold transition ${
                    tool === 'fill'
                      ? 'border-[#f472b6] bg-[#be185d] text-white'
                      : 'border-[#334155] bg-[#1e293b] text-[#cbd5e1] hover:bg-[#334155]'
                  }`}
                >
                  <PaintBucket className="h-3.5 w-3.5" />
                  <span>{isAr ? 'تعبئة' : 'Fill'}</span>
                </button>
                <button
                  type="button"
                  disabled={isReady}
                  onClick={() => setTool('eraser')}
                  title={isAr ? 'ممحاة' : 'Eraser'}
                  className={`flex flex-col items-center justify-center rounded border py-1.5 text-[10px] font-bold transition ${
                    tool === 'eraser'
                      ? 'border-[#f472b6] bg-[#be185d] text-white'
                      : 'border-[#334155] bg-[#1e293b] text-[#cbd5e1] hover:bg-[#334155]'
                  }`}
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>{isAr ? 'ممحاة' : 'Erase'}</span>
                </button>
                <button
                  type="button"
                  disabled={isReady || history.length === 0}
                  onClick={handleUndo}
                  title={isAr ? 'تراجع' : 'Undo'}
                  className="flex flex-col items-center justify-center rounded border border-[#334155] bg-[#1e293b] py-1.5 text-[10px] font-bold text-[#cbd5e1] hover:bg-[#334155] disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{isAr ? 'تراجع' : 'Undo'}</span>
                </button>
                <button
                  type="button"
                  disabled={isReady}
                  onClick={handleClear}
                  title={isAr ? 'مسح' : 'Clear'}
                  className="flex flex-col items-center justify-center rounded border border-[#7f1d1d] bg-[#450a0a]/70 py-1.5 text-[10px] font-bold text-[#fecaca] hover:bg-[#7f1d1d] disabled:opacity-40 sm:col-span-2"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{isAr ? 'مسح الكل' : 'Clear'}</span>
                </button>
              </div>

              {/* 14-Color Palette */}
              <div className="grid grid-cols-7 sm:grid-cols-4 gap-1.5 rounded-lg border border-[#334155] bg-[#1e293b]/80 p-2">
                {LOGO_PALETTE.map((swatch) => {
                  const selected = tool !== 'eraser' && activeColor === swatch.key;
                  return (
                    <button
                      key={swatch.key}
                      type="button"
                      disabled={isReady}
                      title={isAr ? swatch.labelAr : swatch.labelEn}
                      onClick={() => {
                        setActiveColor(swatch.key);
                        if (tool === 'eraser') setTool('brush');
                      }}
                      className={`h-7 w-full rounded-sm border-2 transition ${
                        selected
                          ? 'scale-110 border-[#facc15] ring-2 ring-[#facc15]/60'
                          : 'border-[#0f172a] hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
              </div>

              {/* Done Early Button */}
              <button
                type="button"
                disabled={isReady}
                onClick={handleDone}
                className="flex w-full items-center justify-center gap-1.5 rounded-md border-2 border-[#4ade80] bg-[#16a34a] py-2 text-xs sm:text-sm font-black text-white shadow-lg transition hover:bg-[#15803d] disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>{isAr ? (isReady ? 'تم التسليم ✓' : 'انتهيت! (جاهز)') : isReady ? 'Submitted ✓' : 'Done Early!'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---- PHASE 2: VOTING (Exact 5 ratings: أسطورية، حلوه، جيده، ميه، سيئه) ----
  const activeArtistId = lb.voteOrder[lb.voteIndex];
  if (!activeArtistId) return null;
  const activeArtistName = lb.artistNames[activeArtistId] || activeArtistId.slice(0, 6);
  const activeGrid = lb.submissions[activeArtistId] || EMPTY_LOGO_GRID;
  const isOwnDrawing = activeArtistId === localPlayerId;
  const myCurrentVote = lb.votes[activeArtistId]?.[localPlayerId];
  const votesReceived = Object.keys(lb.votes[activeArtistId] || {}).length;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="pointer-events-auto fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#090d16]/80 p-3 backdrop-blur-[2px]"
    >
      <div className="flex w-full max-w-2xl flex-col gap-3 rounded-xl border-2 border-[#f59e0b] bg-[#0f172a]/96 p-3.5 sm:p-5 shadow-2xl">
        {/* Voting Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#334155] pb-2">
          <div>
            <div className="text-[11px] font-bold text-[#facc15]">
              {isAr
                ? `التصويت ${lb.voteIndex + 1} / ${lb.voteOrder.length}`
                : `Voting ${lb.voteIndex + 1} / ${lb.voteOrder.length}`}
            </div>
            <div className="text-base sm:text-lg font-black text-white">
              {isAr ? `رسمة: ${activeArtistName}` : `Drawing by: ${activeArtistName}`}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded border border-[#334155] bg-[#1e293b] px-2 py-0.5 text-xs font-bold text-[#94a3b8]">
              {isAr ? `${votesReceived} تصويت` : `${votesReceived} votes`}
            </span>
            <span className="rounded border border-[#f59e0b]/60 bg-[#422006] px-2.5 py-0.5 font-mono text-base font-black text-[#facc15]">
              {formatClock(lb.timeLeft)}
            </span>
          </div>
        </div>

        {/* Comparison Showcase */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-7 py-1">
          <div className="flex flex-col items-center gap-1">
            <span className="text-[11px] font-bold text-[#94a3b8]">
              {isAr ? `الأصل (${promptTitle})` : `Ref (${promptTitle})`}
            </span>
            <PixelGridPreview grid={lb.promptGrid} pixelSize={9} />
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-[11px] font-black text-[#f472b6]">
              {isAr ? `رسمة ${activeArtistName}` : `${activeArtistName}'s Art`}
            </span>
            <PixelGridPreview grid={activeGrid} pixelSize={12} showGridLines />
          </div>
        </div>

        {/* Exact 5 Rating Buttons */}
        {isOwnDrawing ? (
          <div className="rounded-lg border border-[#475569] bg-[#1e293b] py-3 text-center text-sm font-black text-[#facc15]">
            {isAr ? 'هذه رسمتك! انتظر تقييم باقي اللاعبين ✨' : 'Your drawing! Waiting for ratings ✨'}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <div className="text-center text-xs font-bold text-[#cbd5e1]">
              {isAr ? 'اختر تقييمك للرسمة:' : 'Rate this drawing:'}
            </div>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {LOGO_VOTE_RATINGS.map((opt) => {
                const picked = myCurrentVote === opt.rating;
                return (
                  <button
                    key={opt.rating}
                    type="button"
                    onClick={() => onVote(activeArtistId, opt.rating)}
                    style={{
                      backgroundColor: picked ? opt.activeBg : opt.bg,
                      borderColor: opt.border,
                      color: picked ? '#0f172a' : opt.text,
                    }}
                    className={`flex flex-col items-center justify-center rounded-lg border-2 py-2 sm:py-2.5 px-1 transition ${
                      picked ? 'scale-105 shadow-lg ring-2 ring-white/80' : 'hover:scale-105'
                    }`}
                  >
                    <span className="text-xs sm:text-sm font-black leading-tight">
                      {isAr ? opt.labelAr : opt.labelEn}
                    </span>
                    <span className="mt-0.5 text-[10px] font-bold opacity-85">
                      {opt.points}★
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
