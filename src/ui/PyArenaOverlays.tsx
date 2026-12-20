import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Car,
  Check,
  Clock,
  Crown,
  DoorOpen,
  Flame,
  Image as ImageIcon,
  Lightbulb,
  LightbulbOff,
  Lock,
  MapPin,
  Maximize2,
  MessageSquare,
  Monitor,
  Music,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Shield,
  Shirt,
  ShoppingBag,
  Sliders,
  Sparkles,
  Store,
  Trash2,
  Trophy,
  Tv,
  Unlock,
  Upload,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  X,
  Youtube,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  PYARENA_FAN_MENU_ITEMS,
  PYARENA_FORMATIONS,
  PYARENA_GATES,
  PYARENA_KIT_PATTERN_LIST,
  PY_REF_KITS,
  buildSafeYouTubeEmbedUrl,
  canAccessPyArenaControl,
  extractYouTubeVideoId,
  resolvePyArenaKitPixel,
  sanitizePyArenaImageInput,
} from '../engine/pyArenaUtils';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { drawCharacter } from '../render/pixelRenderer';
import {
  EntityPlayer,
  HairStyleId,
  HatId,
  KitId,
  PyArenaControlAction,
  PyArenaCornerScreenMode,
  PyArenaExteriorScreenMode,
  PyArenaGateId,
  PyArenaKitPattern,
  PyArenaLineupEntry,
  PyArenaState,
  PyRefKitColorId,
} from '../types/game';

async function compressScreenImageFile(file: File): Promise<string | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('load failed'));
      el.src = objectUrl;
    });
    const encodeAt = (maxW: number, maxH: number, quality: number): string => {
      const ratio = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
      const w = Math.max(1, Math.round(img.naturalWidth * ratio));
      const h = Math.max(1, Math.round(img.naturalHeight * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/jpeg', quality);
    };
    let out = encodeAt(320, 180, 0.78);
    if (out.length > 95_000) out = encodeAt(256, 144, 0.62);
    if (out.length > 115_000) out = encodeAt(200, 112, 0.48);
    const res = sanitizePyArenaImageInput(out);
    return res.ok ? res.value : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function formatHalfClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function MiniPixelPlayerAvatar({
  color,
  skinColor = '#dfb48c',
  kit = 'solid',
  hat = 'none',
  hairStyle = 'short',
  hairColor = '#141418',
  number = 10,
  size = 44,
}: {
  color: string;
  skinColor?: string;
  kit?: KitId;
  hat?: HatId;
  hairStyle?: HairStyleId;
  hairColor?: string;
  number?: number;
  size?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = false;
    drawCharacter(ctx, c.width / 2, c.height * 0.56, Math.PI / 2, color, skinColor, number, '', {
      scale: Math.max(0.85, size / 44),
      hideNumber: true,
      kit,
      hat,
      hairStyle,
      hairColor,
    });
  }, [color, skinColor, kit, hat, hairStyle, hairColor, number, size]);

  return <canvas ref={ref} width={size} height={size} className="block mx-auto" />;
}

export function PyArenaBroadcastScoreboard({
  lang,
  pyArena,
}: {
  lang: Language;
  pyArena: PyArenaState;
}) {
  if (!pyArena.scoreboardVisible) return null;
  const t = TRANSLATIONS[lang];
  const halfLabel = pyArena.half === 2 ? t.secondHalf : t.firstHalf;

  return (
    <div className="fixed top-[54px] left-1/2 -translate-x-1/2 z-20 max-w-[96vw] pointer-events-none select-none">
      <div className="h-10 bg-[#0b1322]/95 border border-cyan-300/20 rounded-xl shadow-[0_6px_18px_rgba(2,6,23,0.45)] flex items-stretch overflow-hidden">
        <div
          dir="ltr"
          className="px-2.5 bg-gradient-to-b from-teal-500 to-cyan-600 text-white flex items-center justify-center shrink-0 select-none"
        >
          <span className="font-pixel text-[11px] font-black tracking-tight text-white leading-none">
            PP
          </span>
        </div>

        {/* Home Team */}
        <div className="flex items-center gap-2 px-2.5 sm:px-3 bg-[#0f172a]/85">
          <span className="w-1.5 h-5 rounded-full shrink-0" style={{ backgroundColor: pyArena.teamA.color }} />
          <span className="font-bold text-xs sm:text-sm text-white max-w-[96px] truncate">
            {pyArena.teamA.name}
          </span>
          <span className="font-mono-num text-base font-black text-white ps-1">{pyArena.teamA.score}</span>
        </div>

        {/* Match Clock */}
        <div className="px-2.5 sm:px-3 bg-[#070d18] border-x border-cyan-300/15 flex flex-col items-center justify-center min-w-[68px]">
          <span className="font-mono-num text-xs sm:text-sm font-black text-cyan-300 leading-none">
            {formatHalfClock(pyArena.clockRemaining)}
          </span>
          <span className="text-[9px] font-bold text-slate-300 leading-tight mt-0.5 whitespace-nowrap">
            {halfLabel}
          </span>
        </div>

        {/* Away Team */}
        <div className="flex items-center gap-2 px-2.5 sm:px-3 bg-[#0f172a]/85">
          <span className="font-mono-num text-base font-black text-white pe-1">{pyArena.teamB.score}</span>
          <span className="font-bold text-xs sm:text-sm text-white max-w-[96px] truncate">
            {pyArena.teamB.name}
          </span>
          <span className="w-1.5 h-5 rounded-full shrink-0" style={{ backgroundColor: pyArena.teamB.color }} />
        </div>
      </div>
    </div>
  );
}

export function PyArenaVipBroadcastFrame({
  lang,
  pyArena,
}: {
  lang: Language;
  pyArena: PyArenaState;
}) {
  const t = TRANSLATIONS[lang];
  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Crisp TV Broadcast Viewfinder Brackets */}
      <div className="absolute top-16 start-4 w-7 h-7 border-t-4 border-s-4 border-emerald-400/80" />
      <div className="absolute top-16 end-4 w-7 h-7 border-t-4 border-e-4 border-emerald-400/80" />
      <div className="absolute bottom-4 start-4 w-7 h-7 border-b-4 border-s-4 border-amber-400/80" />
      <div className="absolute bottom-4 end-4 w-7 h-7 border-b-4 border-e-4 border-amber-400/80" />

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-[#090d14]/92 border-2 border-emerald-500 px-3 py-1.5 flex items-center gap-3 text-[11px]">
        <span className="flex items-center gap-1.5 font-pixel text-emerald-400">
          <Tv className="w-3.5 h-3.5 text-amber-300" />
          <span>{t.vipBroadcastTitle}</span>
        </span>
        <span className="text-slate-400">|</span>
        <span className="font-mono-num text-slate-200">
          {pyArena.teamA.name} {pyArena.teamA.score} - {pyArena.teamB.score} {pyArena.teamB.name}
        </span>
        <span className="bg-red-600 text-white font-pixel text-[9px] px-1.5 py-0.5 animate-pulse">LIVE</span>
      </div>
    </div>
  );
}

export function PyArenaMusicPlayer({
  lang,
  videoId,
}: {
  lang: Language;
  videoId: string | null;
}) {
  const [mutedLocally, setMutedLocally] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [soundHintDismissed, setSoundHintDismissed] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const clientOrigin = typeof window !== 'undefined' ? window.location.origin : undefined;
  const safeSrc = useMemo(
    () => (videoId ? buildSafeYouTubeEmbedUrl(videoId, clientOrigin, { muted: true }) : null),
    [videoId, clientOrigin]
  );

  useEffect(() => {
    setMutedLocally(false);
    setSoundHintDismissed(false);
  }, [videoId]);

  const sendPlayerCommand = (func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube.com');
    } catch {
      // ignore cross-origin postMessage failure
    }
  };

  const triggerPlayAndUnmute = () => {
    sendPlayerCommand('unMute');
    sendPlayerCommand('setVolume', [100]);
    sendPlayerCommand('playVideo');
    setSoundHintDismissed(true);
  };

  if (!safeSrc || mutedLocally) {
    if (!videoId) return null;
    return (
      <div className="fixed top-[102px] md:top-[54px] start-3 z-30 pointer-events-auto">
        <button
          type="button"
          onClick={() => setMutedLocally(false)}
          className="rounded-lg bg-[#0b1322]/95 border border-cyan-300/30 hover:border-cyan-300 px-2.5 py-1.5 text-[11px] font-bold text-sky-100 flex items-center gap-1.5 shadow-lg cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5 text-cyan-300" />
          <span>{lang === 'ar' ? 'تشغيل موسيقى الملعب' : 'Play Stadium Music'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed top-[102px] md:top-[54px] start-3 z-30 pointer-events-auto bg-[#0b1322]/95 border border-cyan-300/30 rounded-xl p-1.5 shadow-xl w-[152px] sm:w-[220px]">
      <div className="flex items-center justify-between gap-2 px-1 pb-1 text-[10px] text-cyan-200 font-bold">
        <span className="flex items-center gap-1 truncate">
          <Music className="w-3 h-3 shrink-0 text-cyan-300" />
          <span className="truncate">{lang === 'ar' ? 'موسيقى PyArena' : 'PyArena Audio'}</span>
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="text-slate-300 hover:text-white px-1 cursor-pointer"
            title={expanded ? 'Compact' : 'Show'}
          >
            {expanded ? '–' : '+'}
          </button>
          <button
            type="button"
            onClick={() => setMutedLocally(true)}
            className="text-rose-300 hover:text-rose-200 cursor-pointer"
            title="Mute Music"
          >
            <VolumeX className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div
        dir="ltr"
        className={
          expanded
            ? 'w-[140px] h-[79px] sm:w-[208px] sm:h-[117px] bg-black rounded-lg overflow-hidden mx-auto'
            : 'w-[112px] h-[63px] bg-black rounded-lg overflow-hidden mx-auto'
        }
      >
        <iframe
          ref={iframeRef}
          key={safeSrc}
          src={safeSrc}
          title="PyArena Stadium Music"
          width="208"
          height="117"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          className="border-0 w-full h-full block"
        />
      </div>

      {!soundHintDismissed && (
        <button
          type="button"
          onClick={triggerPlayAndUnmute}
          className="mt-1.5 w-full rounded-lg bg-teal-600/90 hover:bg-teal-500 border border-cyan-200/30 px-2 py-1 text-[10px] font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Volume2 className="w-3 h-3 text-cyan-200 shrink-0" />
          <span>{lang === 'ar' ? 'تفعيل الصوت' : 'Enable Sound'}</span>
        </button>
      )}
    </div>
  );
}

export function PyArenaLineupOverlay({
  lang,
  pyArena,
  onDismissLocal,
}: {
  lang: Language;
  pyArena: PyArenaState;
  onDismissLocal: () => void;
}) {
  const t = TRANSLATIONS[lang];
  const slots = PYARENA_FORMATIONS[pyArena.lineupFormation] || PYARENA_FORMATIONS['1-2-1'];

  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-3 pointer-events-auto">
      <div
        key={pyArena.lineupSeq}
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="w-full max-w-2xl bg-[#090d14] border-4 border-[#22c55e] shadow-[0_12px_0_rgba(0,0,0,0.6)] p-4 space-y-3"
      >
        <div className="flex items-center justify-between border-b-2 border-emerald-500/40 pb-2">
          <div className="flex items-center gap-2.5">
            <span className="px-2 py-1 bg-emerald-500 text-slate-950 font-pixel text-xs font-black">
              PYARENA
            </span>
            <div>
              <div className="font-pixel text-sm sm:text-base text-emerald-300">{t.lineupTitle}</div>
              <div className="text-[11px] font-mono-num text-slate-300">
                {pyArena.teamA.name} · {pyArena.lineupFormation}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              onDismissLocal();
            }}
            className="mc-btn-secondary w-8 h-8 flex items-center justify-center text-slate-200 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tactical Green & Black Pitch Backdrop with Staggered Animated Player Cards */}
        <div className="relative w-full h-[360px] sm:h-[410px] bg-gradient-to-b from-[#14532d] via-[#166534] to-[#0f3f22] border-2 border-[#05070c] overflow-hidden">
          {/* Pitch Markings */}
          <div className="absolute inset-3 border-2 border-white/50 pointer-events-none" />
          <div className="absolute inset-x-3 top-1/2 h-0.5 bg-white/40 pointer-events-none" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-2 border-white/40 pointer-events-none" />
          <div className="absolute left-1/2 bottom-3 -translate-x-1/2 w-40 h-14 border-2 border-b-0 border-white/45 pointer-events-none" />
          <div className="absolute left-1/2 top-3 -translate-x-1/2 w-40 h-14 border-2 border-t-0 border-white/45 pointer-events-none" />

          {slots.map((slot, idx) => {
            const entry: PyArenaLineupEntry | undefined = pyArena.lineupPlayers[idx];
            const playerName = entry?.name || `PY #${idx + 1}`;
            const playerNumber = entry?.number ?? idx + 1;
            const playerColor = entry?.color || pyArena.teamA.color || '#22c55e';
            return (
              <div
                key={`${pyArena.lineupSeq}-${idx}`}
                style={{
                  left: `${slot.xPct}%`,
                  top: `${slot.yPct}%`,
                  animation: `lineupPop 0.45s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 0.08}s both`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
              >
                <div className="bg-[#090d14]/90 border-2 border-emerald-400 px-1.5 pt-0.5 pb-1 shadow-md flex flex-col items-center min-w-[66px]">
                  <MiniPixelPlayerAvatar
                    color={playerColor}
                    skinColor={entry?.skinColor}
                    kit={entry?.kit}
                    hat={entry?.hat}
                    hairStyle={entry?.hairStyle}
                    hairColor={entry?.hairColor}
                    number={playerNumber}
                    size={38}
                  />
                  <div className="flex items-center gap-1 mt-0.5 text-[10px] leading-none">
                    <span className="bg-emerald-500 text-slate-950 font-pixel text-[8px] px-1 py-0.5">
                      {slot.roleLabel}
                    </span>
                    <span className="font-mono-num text-amber-300 font-bold">#{playerNumber}</span>
                  </div>
                  <div className="text-[10px] font-bold text-white truncate max-w-[78px] mt-0.5">
                    {playerName}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function PyArenaControlModal({
  lang,
  pyArena,
  activePlayers,
  initialTab = 'fx',
  errorMsg,
  onSendAction,
  onClose,
}: {
  lang: Language;
  pyArena: PyArenaState;
  activePlayers: EntityPlayer[];
  initialTab?: 'fx' | 'music' | 'scoreboard' | 'lineup' | 'gates' | 'screens';
  errorMsg: string | null;
  onSendAction: (action: PyArenaControlAction) => void;
  onClose: () => void;
}) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const [tab, setTab] = useState<'fx' | 'music' | 'scoreboard' | 'lineup' | 'gates' | 'screens'>(initialTab);
  const [ytInput, setYtInput] = useState(pyArena.youtubeUrl || '');
  const [localError, setLocalError] = useState<string | null>(null);

  const [cornerMode, setCornerMode] = useState<PyArenaCornerScreenMode>(
    pyArena.cornerScreen?.mode ?? 'score'
  );
  const [cornerYt, setCornerYt] = useState(pyArena.cornerScreen?.youtubeUrl || '');
  const [cornerText, setCornerText] = useState(pyArena.cornerScreen?.text || 'WELCOME TO PYARENA!');

  const [extMode, setExtMode] = useState<PyArenaExteriorScreenMode>(
    pyArena.exteriorScreen?.mode ?? 'date'
  );
  const [extDateText, setExtDateText] = useState(
    pyArena.exteriorScreen?.dateText || 'FRI 20:00 · PYARENA'
  );
  const [extYt, setExtYt] = useState(pyArena.exteriorScreen?.youtubeUrl || '');
  const [extImage, setExtImage] = useState(pyArena.exteriorScreen?.imageDataUrl || '');
  const [extText, setExtText] = useState(pyArena.exteriorScreen?.text || 'WELCOME FANS TO PYARENA!');
  const [imgUploading, setImgUploading] = useState(false);

  const [teamAName, setTeamAName] = useState(pyArena.teamA.name);
  const [teamAColor, setTeamAColor] = useState(pyArena.teamA.color);
  const [teamASecondary, setTeamASecondary] = useState(pyArena.teamA.secondaryColor || '#ffffff');
  const [teamAPattern, setTeamAPattern] = useState<PyArenaKitPattern>(pyArena.teamA.pattern || 'solid');
  const [teamAScore, setTeamAScore] = useState(pyArena.teamA.score);
  const [teamBName, setTeamBName] = useState(pyArena.teamB.name);
  const [teamBColor, setTeamBColor] = useState(pyArena.teamB.color);
  const [teamBSecondary, setTeamBSecondary] = useState(pyArena.teamB.secondaryColor || '#1e293b');
  const [teamBPattern, setTeamBPattern] = useState<PyArenaKitPattern>(pyArena.teamB.pattern || 'solid');
  const [teamBScore, setTeamBScore] = useState(pyArena.teamB.score);

  const [formation, setFormation] = useState<PyArenaState['lineupFormation']>(pyArena.lineupFormation);
  const [lineupDraft, setLineupDraft] = useState<PyArenaLineupEntry[]>(() =>
    (PYARENA_FORMATIONS[pyArena.lineupFormation] || PYARENA_FORMATIONS['1-2-1']).map((slot, idx) => {
      const existing = pyArena.lineupPlayers[idx];
      return (
        existing || {
          slotIndex: idx,
          roleLabel: slot.roleLabel,
          playerId: null,
          name: `PY #${idx + 1}`,
          number: idx + 1,
          color: '#22c55e',
        }
      );
    })
  );

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const pendingColorTimersRef = useRef<Record<string, number | undefined>>({});
  const sendActionRef = useRef(onSendAction);
  sendActionRef.current = onSendAction;

  useEffect(() => {
    const timers = pendingColorTimersRef.current;
    return () => {
      for (const k of Object.keys(timers)) {
        const id = timers[k];
        if (id !== undefined) window.clearTimeout(id);
      }
    };
  }, []);

  const scheduleTeamColorSend = (side: 'A' | 'B', field: 'color' | 'secondaryColor', col: string) => {
    const key = `${side}_${field}`;
    const prev = pendingColorTimersRef.current[key];
    if (prev !== undefined) window.clearTimeout(prev);
    pendingColorTimersRef.current[key] = window.setTimeout(() => {
      delete pendingColorTimersRef.current[key];
      sendActionRef.current({ kind: 'update_team', side, [field]: col });
    }, 140);
  };

  useEffect(() => {
    setTeamAName(pyArena.teamA.name);
    setTeamAColor(pyArena.teamA.color);
    setTeamASecondary(pyArena.teamA.secondaryColor || '#ffffff');
    setTeamAPattern(pyArena.teamA.pattern || 'solid');
    setTeamAScore(pyArena.teamA.score);
    setTeamBName(pyArena.teamB.name);
    setTeamBColor(pyArena.teamB.color);
    setTeamBSecondary(pyArena.teamB.secondaryColor || '#1e293b');
    setTeamBPattern(pyArena.teamB.pattern || 'solid');
    setTeamBScore(pyArena.teamB.score);
  }, [pyArena.teamA, pyArena.teamB]);

  const handleFormationChange = (nextForm: PyArenaState['lineupFormation']) => {
    setFormation(nextForm);
    const defs = PYARENA_FORMATIONS[nextForm];
    setLineupDraft((prev) =>
      defs.map((slot, idx) => {
        const cur = prev[idx];
        return {
          slotIndex: idx,
          roleLabel: slot.roleLabel,
          playerId: cur?.playerId || null,
          name: cur?.name || `PY #${idx + 1}`,
          number: cur?.number ?? idx + 1,
          color: cur?.color || pyArena.teamA.color || '#22c55e',
          kit: cur?.kit,
          hat: cur?.hat,
          skinColor: cur?.skinColor,
          hairStyle: cur?.hairStyle,
          hairColor: cur?.hairColor,
        };
      })
    );
  };

  const autoFillActivePlayers = () => {
    soundEngine.click();
    const defs = PYARENA_FORMATIONS[formation];
    setLineupDraft(
      defs.map((slot, idx) => {
        const p = activePlayers[idx];
        if (p) {
          return {
            slotIndex: idx,
            roleLabel: slot.roleLabel,
            playerId: p.id,
            name: p.name,
            number: p.number,
            color: p.color,
            kit: p.kit,
            hat: p.hat,
            skinColor: p.skinColor,
            hairStyle: p.hairStyle,
            hairColor: p.hairColor,
          };
        }
        return {
          slotIndex: idx,
          roleLabel: slot.roleLabel,
          playerId: null,
          name: `PY #${idx + 1}`,
          number: idx + 1,
          color: pyArena.teamA.color || '#22c55e',
        };
      })
    );
  };

  const assignActivePlayerToSlot = (slotIdx: number, playerId: string) => {
    const p = activePlayers.find((ap) => ap.id === playerId);
    setLineupDraft((prev) =>
      prev.map((item, i) => {
        if (i !== slotIdx) return item;
        if (!p) {
          return { ...item, playerId: null };
        }
        return {
          ...item,
          playerId: p.id,
          name: p.name,
          number: p.number,
          color: p.color,
          kit: p.kit,
          hat: p.hat,
          skinColor: p.skinColor,
          hairStyle: p.hairStyle,
          hairColor: p.hairColor,
        };
      })
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="w-full max-w-2xl bg-[#101622] border-4 border-[#22c55e] shadow-[0_10px_0_rgba(0,0,0,0.6)] p-4 sm:p-5 space-y-4 max-h-[90dvh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b-2 border-emerald-500/35 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-emerald-400" />
            <h2 className="font-pixel text-sm sm:text-base text-emerald-300">{t.controlRoomTitle}</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              onClose();
            }}
            className="mc-btn-secondary w-8 h-8 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {(localError || errorMsg) && (
          <div className="bg-red-950/90 border-2 border-red-500 px-3 py-2 text-xs font-bold text-red-200">
            {localError || errorMsg}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
          {(
            [
              { id: 'fx', label: lang === 'ar' ? 'الأنوار والمؤثرات' : 'Lights & FX', icon: Lightbulb },
              { id: 'music', label: lang === 'ar' ? 'الموسيقى' : 'Music', icon: Music },
              { id: 'scoreboard', label: lang === 'ar' ? 'السكور بورد' : 'Scoreboard', icon: Tv },
              { id: 'screens', label: t.screensTab, icon: Monitor },
              { id: 'lineup', label: lang === 'ar' ? 'التشكيلة' : 'Lineup', icon: Users },
              { id: 'gates', label: t.gatesTab, icon: Shield },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.click();
                  setTab(item.id);
                }}
                className={`py-2 px-2 text-xs font-bold border-2 flex items-center justify-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-emerald-600 border-emerald-300 text-white'
                    : 'mc-btn-secondary text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: LIGHTS & STADIUM FX */}
        {tab === 'fx' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  onSendAction({ kind: 'toggle_lights' });
                }}
                className={`p-3.5 border-2 flex items-center justify-between text-xs font-bold cursor-pointer ${
                  pyArena.lightsOn
                    ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                    : 'bg-slate-900 border-amber-400 text-amber-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  {pyArena.lightsOn ? (
                    <Lightbulb className="w-4 h-4 text-emerald-300" />
                  ) : (
                    <LightbulbOff className="w-4 h-4 text-amber-300" />
                  )}
                  <span>{lang === 'ar' ? 'كشافات الملعب' : 'Stadium Floodlights'}</span>
                </span>
                <span className="font-pixel text-[11px]">{pyArena.lightsOn ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  onSendAction({ kind: 'trigger_flare' });
                }}
                className="mc-btn p-3.5 text-xs font-bold text-white flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-300" />
                  <span>{lang === 'ar' ? 'إشعال ألعاب الأولتراس' : 'Ignite Ultras Flares'}</span>
                </span>
                <Sparkles className="w-4 h-4 text-emerald-200" />
              </button>
            </div>

            <div className="bg-[#090d14] border-2 border-slate-700 p-3 space-y-2">
              <div className="text-xs font-bold text-slate-300">
                {lang === 'ar' ? 'المؤثرات الصوتية والملعب' : 'Stadium SFX & Match Ops'}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => onSendAction({ kind: 'trigger_sfx', sfx: 'horn' })}
                  className="mc-btn-secondary py-2 px-2 text-xs font-bold text-amber-300 cursor-pointer"
                >
                  {lang === 'ar' ? 'بوق الجماهير' : 'Goal Horn'}
                </button>
                <button
                  type="button"
                  onClick={() => onSendAction({ kind: 'trigger_sfx', sfx: 'cheer' })}
                  className="mc-btn-secondary py-2 px-2 text-xs font-bold text-emerald-300 cursor-pointer"
                >
                  {lang === 'ar' ? 'هتاف الأولتراس' : 'Ultras Cheer'}
                </button>
                <button
                  type="button"
                  onClick={() => onSendAction({ kind: 'trigger_sfx', sfx: 'whistle' })}
                  className="mc-btn-secondary py-2 px-2 text-xs font-bold text-sky-300 cursor-pointer"
                >
                  {lang === 'ar' ? 'صافرة الحكم' : 'Whistle'}
                </button>
                <button
                  type="button"
                  onClick={() => onSendAction({ kind: 'reset_ball' })}
                  className="mc-btn-gold py-2 px-2 text-xs font-bold text-slate-950 cursor-pointer"
                >
                  {lang === 'ar' ? 'إرجاع الكرة للمنتصف' : 'Reset Ball'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: YOUTUBE MUSIC */}
        {tab === 'music' && (
          <div className="space-y-3">
            <div className="bg-[#090d14] border-2 border-slate-700 p-3 space-y-2.5">
              <label className="block text-xs font-bold text-emerald-300">
                {lang === 'ar' ? 'رابط يوتيوب لتشغيل الموسيقى في الملعب' : 'YouTube URL for Stadium Music'}
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={ytInput}
                  onChange={(e) => {
                    setLocalError(null);
                    setYtInput(e.target.value);
                  }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="flex-1 bg-[#141b29] border-2 border-slate-600 px-3 py-2 text-xs text-white focus:border-emerald-400 outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const vid = extractYouTubeVideoId(ytInput);
                    if (!vid) {
                      setLocalError(
                        lang === 'ar'
                          ? 'الرجاء إدخال رابط يوتيوب صحيح فقط.'
                          : 'Please enter a valid YouTube link.'
                      );
                      return;
                    }
                    setLocalError(null);
                    soundEngine.click();
                    onSendAction({ kind: 'set_music', youtubeUrl: ytInput });
                  }}
                  className="mc-btn px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  {lang === 'ar' ? 'تشغيل' : 'Play'}
                </button>
              </div>

              <p className="text-[11px] text-amber-200/90 leading-relaxed">
                {lang === 'ar'
                  ? 'ملاحظة: متصفحات الجوال والكمبيوتر تمنع تشغيل صوت يوتيوب تلقائياً — بعد الحفظ اضغط على «اضغط لتفعيل الصوت» أو داخل نافذة الفيديو أعلى اليسار.'
                  : 'Note: Browsers block unmuted autoplay in embedded players — tap "Enable Sound" or the YouTube frame top-left after playing.'}
              </p>

              {pyArena.youtubeVideoId && (
                <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                  <span className="text-emerald-300 flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 animate-pulse" />
                    <span>
                      {lang === 'ar' ? 'قيد التشغيل الآن:' : 'Now Playing:'} {pyArena.youtubeVideoId}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.click();
                      onSendAction({ kind: 'stop_music' });
                    }}
                    className="mc-btn-secondary px-3 py-1 text-xs font-bold text-red-300 cursor-pointer"
                  >
                    {lang === 'ar' ? 'إيقاف الموسيقى' : 'Stop'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SCOREBOARD & 5/10 MIN HALF CLOCK */}
        {tab === 'scoreboard' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => onSendAction({ kind: 'toggle_scoreboard' })}
                className={`py-2.5 px-3 text-xs font-bold border-2 cursor-pointer ${
                  pyArena.scoreboardVisible
                    ? 'bg-emerald-900/70 border-emerald-400 text-emerald-200'
                    : 'mc-btn-secondary text-slate-300'
                }`}
              >
                {pyArena.scoreboardVisible
                  ? lang === 'ar'
                    ? 'السكور بورد: ظاهر'
                    : 'Scoreboard: ON'
                  : lang === 'ar'
                  ? 'السكور بورد: مخفي'
                  : 'Scoreboard: OFF'}
              </button>

              <button
                type="button"
                onClick={() => onSendAction({ kind: 'set_half_duration', seconds: 300 })}
                className={`py-2.5 px-3 text-xs font-bold border-2 cursor-pointer ${
                  pyArena.halfDurationSec === 300
                    ? 'mc-btn-gold text-slate-950'
                    : 'mc-btn-secondary text-slate-200'
                }`}
              >
                {lang === 'ar' ? 'شوط 5 دقائق' : '5 Min Half'}
              </button>

              <button
                type="button"
                onClick={() => onSendAction({ kind: 'set_half_duration', seconds: 600 })}
                className={`py-2.5 px-3 text-xs font-bold border-2 cursor-pointer ${
                  pyArena.halfDurationSec === 600
                    ? 'mc-btn-gold text-slate-950'
                    : 'mc-btn-secondary text-slate-200'
                }`}
              >
                {lang === 'ar' ? 'شوط 10 دقائق' : '10 Min Half'}
              </button>

              <button
                type="button"
                onClick={() => onSendAction({ kind: 'set_half', half: pyArena.half === 1 ? 2 : 1 })}
                className="mc-btn-secondary py-2.5 px-3 text-xs font-bold text-sky-300 cursor-pointer"
              >
                {pyArena.half === 1 ? t.firstHalf : t.secondHalf}
              </button>
            </div>

            <div className="flex items-center justify-between bg-[#090d14] border-2 border-slate-700 px-3 py-2.5">
              <div className="font-mono-num text-lg font-black text-amber-300">
                {formatHalfClock(pyArena.clockRemaining)}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSendAction({ kind: 'clock_toggle' })}
                  className="mc-btn px-3.5 py-2 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  {pyArena.clockRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>
                    {pyArena.clockRunning
                      ? lang === 'ar'
                        ? 'إيقاف مؤقت'
                        : 'Pause'
                      : lang === 'ar'
                      ? 'بدء العداد'
                      : 'Start Clock'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onSendAction({ kind: 'clock_reset' })}
                  className="mc-btn-secondary px-3 py-2 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'تصفير' : 'Reset'}</span>
                </button>
              </div>
            </div>

            {/* Editable Teams (Name, Primary/Secondary Color, Kit Pattern -> syncs Locker Kits & Fan Store) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  side: 'A' as const,
                  title: lang === 'ar' ? 'الفريق الأول (طقم المضيف)' : 'Home Team & Kit',
                  name: teamAName,
                  setName: setTeamAName,
                  color: teamAColor,
                  setColor: setTeamAColor,
                  secondaryColor: teamASecondary,
                  setSecondaryColor: setTeamASecondary,
                  pattern: teamAPattern,
                  setPattern: setTeamAPattern,
                  score: teamAScore,
                  setScore: setTeamAScore,
                },
                {
                  side: 'B' as const,
                  title: lang === 'ar' ? 'الفريق الثاني (طقم الضيف)' : 'Away Team & Kit',
                  name: teamBName,
                  setName: setTeamBName,
                  color: teamBColor,
                  setColor: setTeamBColor,
                  secondaryColor: teamBSecondary,
                  setSecondaryColor: setTeamBSecondary,
                  pattern: teamBPattern,
                  setPattern: setTeamBPattern,
                  score: teamBScore,
                  setScore: setTeamBScore,
                },
              ].map((tm) => {
                const applyLiveColor = (col: string, immediate = true) => {
                  tm.setColor(col);
                  if (immediate) {
                    const key = `${tm.side}_color`;
                    if (pendingColorTimersRef.current[key] !== undefined) {
                      window.clearTimeout(pendingColorTimersRef.current[key]);
                      delete pendingColorTimersRef.current[key];
                    }
                    onSendAction({ kind: 'update_team', side: tm.side, color: col });
                  } else {
                    scheduleTeamColorSend(tm.side, 'color', col);
                  }
                };
                const applyLiveSecondary = (col: string, immediate = true) => {
                  tm.setSecondaryColor(col);
                  if (immediate) {
                    const key = `${tm.side}_secondaryColor`;
                    if (pendingColorTimersRef.current[key] !== undefined) {
                      window.clearTimeout(pendingColorTimersRef.current[key]);
                      delete pendingColorTimersRef.current[key];
                    }
                    onSendAction({ kind: 'update_team', side: tm.side, secondaryColor: col });
                  } else {
                    scheduleTeamColorSend(tm.side, 'secondaryColor', col);
                  }
                };
                const applyLivePattern = (pat: PyArenaKitPattern) => {
                  tm.setPattern(pat);
                  onSendAction({ kind: 'update_team', side: tm.side, pattern: pat });
                };
                return (
                  <div key={tm.side} className="bg-[#090d14] border-2 border-slate-700 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-emerald-300 block">{tm.title}</span>
                        <span className="text-[10px] text-slate-400">
                          {lang === 'ar' ? 'يُحدّث الغرف والمتجر فوراً' : 'Syncs lockers & store'}
                        </span>
                      </div>
                      <PixelTeamJerseySvg
                        primary={tm.color}
                        secondary={tm.secondaryColor}
                        pattern={tm.pattern}
                        size={36}
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={tm.color}
                        onChange={(e) => applyLiveColor(e.target.value, false)}
                        className="w-8 h-8 bg-transparent border border-slate-600 cursor-pointer shrink-0"
                        title={lang === 'ar' ? 'لون الفريق الأساسي' : 'Primary Kit Color'}
                      />
                      <input
                        type="color"
                        value={tm.secondaryColor}
                        onChange={(e) => applyLiveSecondary(e.target.value, false)}
                        className="w-8 h-8 bg-transparent border border-slate-600 cursor-pointer shrink-0"
                        title={t.secondaryColorLabel}
                      />
                      <input
                        type="text"
                        maxLength={14}
                        value={tm.name}
                        onChange={(e) => tm.setName(e.target.value)}
                        className="flex-1 min-w-0 bg-[#141b29] border-2 border-slate-600 px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-slate-400">
                        {lang === 'ar' ? 'اللون الأساسي' : 'Primary'}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {['#16a34a', '#090d16', '#f8fafc', '#dc2626', '#2563eb', '#eab308', '#0284c7', '#7c3aed'].map(
                          (sw) => (
                            <button
                              key={sw}
                              type="button"
                              onClick={() => {
                                soundEngine.click();
                                applyLiveColor(sw);
                              }}
                              style={{ backgroundColor: sw }}
                              className={`w-5 h-5 border-2 cursor-pointer ${
                                tm.color.toLowerCase() === sw
                                  ? 'border-emerald-300 scale-110'
                                  : 'border-slate-600 hover:border-white'
                              }`}
                              aria-label={sw}
                            />
                          )
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-slate-400">{t.secondaryColorLabel}</div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {['#ffffff', '#0f172a', '#facc15', '#dc2626', '#38bdf8', '#22c55e', '#f97316', '#a855f7'].map(
                          (sw) => (
                            <button
                              key={sw}
                              type="button"
                              onClick={() => {
                                soundEngine.click();
                                applyLiveSecondary(sw);
                              }}
                              style={{ backgroundColor: sw }}
                              className={`w-5 h-5 border-2 cursor-pointer ${
                                tm.secondaryColor.toLowerCase() === sw
                                  ? 'border-amber-300 scale-110'
                                  : 'border-slate-600 hover:border-white'
                              }`}
                              aria-label={`secondary-${sw}`}
                            />
                          )
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-slate-400">{t.kitPatternLabel}</div>
                      <div className="grid grid-cols-3 gap-1">
                        {PYARENA_KIT_PATTERN_LIST.map((pat) => {
                          const active = tm.pattern === pat.id;
                          return (
                            <button
                              key={pat.id}
                              type="button"
                              onClick={() => {
                                soundEngine.click();
                                applyLivePattern(pat.id);
                              }}
                              className={`px-1.5 py-1 text-[10px] font-bold border flex items-center gap-1 cursor-pointer truncate ${
                                active
                                  ? 'bg-emerald-700/80 border-emerald-300 text-white'
                                  : 'bg-[#141b29] border-slate-700 text-slate-300 hover:border-slate-500'
                              }`}
                              title={lang === 'ar' ? pat.labelAr : pat.labelEn}
                            >
                              <PixelTeamJerseySvg
                                primary={tm.color}
                                secondary={tm.secondaryColor}
                                pattern={pat.id}
                                size={14}
                              />
                              <span className="truncate">{lang === 'ar' ? pat.labelAr : pat.labelEn}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => tm.setScore((s) => Math.max(0, s - 1))}
                          className="mc-btn-secondary w-7 h-7 font-bold text-white cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-mono-num text-sm font-black w-7 text-center text-white">
                          {tm.score}
                        </span>
                        <button
                          type="button"
                          onClick={() => tm.setScore((s) => Math.min(99, s + 1))}
                          className="mc-btn-secondary w-7 h-7 font-bold text-white cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.click();
                          onSendAction({
                            kind: 'update_team',
                            side: tm.side,
                            name: tm.name,
                            color: tm.color,
                            secondaryColor: tm.secondaryColor,
                            pattern: tm.pattern,
                            score: tm.score,
                          });
                        }}
                        className="mc-btn px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        {lang === 'ar' ? 'تحديث' : 'Apply'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: ANIMATED LINEUP WITH ACTIVE STADIUM PLAYERS */}
        {tab === 'lineup' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['1-2-1', '4-3-3', '4-4-2', '3-5-2'] as const).map((fm) => (
                  <button
                    key={fm}
                    type="button"
                    onClick={() => handleFormationChange(fm)}
                    className={`px-2.5 py-1.5 font-mono-num text-xs font-bold border-2 cursor-pointer ${
                      formation === fm
                        ? 'bg-emerald-600 border-emerald-300 text-white'
                        : 'mc-btn-secondary text-slate-200'
                    }`}
                  >
                    {fm}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={autoFillActivePlayers}
                className="mc-btn-gold px-3 py-1.5 text-xs font-bold text-slate-950 cursor-pointer"
              >
                {lang === 'ar' ? 'تعبئة اللاعبين النشطين بالملعب' : 'Auto-Fill Active Players'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[240px] overflow-y-auto pe-1">
              {lineupDraft.map((slot, idx) => (
                <div
                  key={idx}
                  className="bg-[#090d14] border border-slate-700 p-2 flex items-center gap-2 text-xs"
                >
                  <span className="bg-emerald-500 text-slate-950 font-pixel text-[9px] px-1.5 py-1 shrink-0">
                    {slot.roleLabel}
                  </span>
                  <select
                    value={slot.playerId || ''}
                    onChange={(e) => assignActivePlayerToSlot(idx, e.target.value)}
                    className="w-28 bg-[#141b29] border border-slate-600 px-1.5 py-1 text-[11px] text-emerald-200"
                  >
                    <option value="">{lang === 'ar' ? '-- مخصص --' : '-- Custom --'}</option>
                    {activePlayers.map((ap) => (
                      <option key={ap.id} value={ap.id}>
                        {ap.name} (#{ap.number})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    maxLength={14}
                    value={slot.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLineupDraft((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, name: val } : it))
                      );
                    }}
                    className="flex-1 min-w-0 bg-[#141b29] border border-slate-600 px-2 py-1 text-[11px] text-white"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  onSendAction({ kind: 'hide_lineup' });
                }}
                className="mc-btn-secondary px-3.5 py-2 text-xs font-bold text-slate-200 cursor-pointer"
              >
                {lang === 'ar' ? 'إخفاء التشكيلة' : 'Hide Lineup'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  onSendAction({
                    kind: 'set_lineup',
                    formation,
                    players: lineupDraft,
                    visible: true,
                  });
                  onSendAction({ kind: 'trigger_lineup_anim' });
                }}
                className="mc-btn px-4 py-2 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>{lang === 'ar' ? 'حفظ وتشغيل أنميشن التشكيلة' : 'Show Animated Lineup'}</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 5: STADIUM GATES & FAN CONTAINMENT BARRIERS */}
        {tab === 'gates' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#090d14] border-2 border-slate-700 p-2.5">
              <div className="text-xs font-bold text-slate-200">
                {lang === 'ar'
                  ? 'اختر أي مدخل لإقفاله أو فتحه ومنع خروج المشجعين'
                  : 'Selectively lock or open any gate & fan barrier'}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.click();
                    onSendAction({ kind: 'set_all_gates', locked: false });
                  }}
                  className="mc-btn px-2.5 py-1.5 text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'فتح الكل' : 'Open All'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.click();
                    onSendAction({ kind: 'set_all_gates', locked: true, fanOnly: true });
                  }}
                  className="mc-btn-gold px-2.5 py-1.5 text-[11px] font-bold text-slate-950 flex items-center gap-1 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'قفل مداخل المشجعين' : 'Lock Fan Gates'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.click();
                    onSendAction({ kind: 'set_all_gates', locked: true });
                  }}
                  className="bg-red-700 hover:bg-red-600 border-2 border-red-400 px-2.5 py-1.5 text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'قفل الجميع' : 'Lock All'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[280px] overflow-y-auto pe-1">
              {PYARENA_GATES.map((g) => {
                const locked = Boolean(pyArena.gatesLocked?.[g.id]);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      soundEngine.click();
                      onSendAction({ kind: 'toggle_gate', gateId: g.id });
                    }}
                    className={`p-3 border-2 text-start flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                      locked
                        ? 'bg-red-950/60 border-red-500 text-red-100 hover:border-red-300'
                        : 'bg-[#090d14] border-emerald-500/50 text-slate-100 hover:border-emerald-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">
                        {lang === 'ar' ? g.labelAr : g.labelEn}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                        {lang === 'ar' ? g.descAr : g.descEn}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-1 font-pixel text-[9px] border flex items-center gap-1 ${
                        locked
                          ? 'bg-red-600 border-red-300 text-white'
                          : 'bg-emerald-600 border-emerald-300 text-white'
                      }`}
                    >
                      {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      <span>{locked ? (lang === 'ar' ? 'مغلق' : 'LOCKED') : lang === 'ar' ? 'مفتوح' : 'OPEN'}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 6: CORNER STADIUM SCREEN & EXTERIOR PLAZA SCREEN */}
        {tab === 'screens' && (
          <div className="space-y-4">
            {/* A) Corner Stadium Screen (3 modes: Score+Goal, YouTube, Text) */}
            <div className="bg-[#090d14] border-2 border-slate-700 p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-300">
                  <Monitor className="w-4 h-4 shrink-0" />
                  <span>{t.cornerScreenTitle}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.goal();
                    onSendAction({ kind: 'trigger_goal_screen_anim' });
                  }}
                  className="mc-btn-gold px-3 py-1.5 text-[11px] font-bold text-slate-950 flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.screenTestGoalAnim}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'score', label: t.screenModeScore, icon: Trophy },
                    { id: 'youtube', label: t.screenModeYoutube, icon: Youtube },
                    { id: 'text', label: t.screenModeText, icon: MessageSquare },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  const active = cornerMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setLocalError(null);
                        soundEngine.click();
                        setCornerMode(m.id);
                      }}
                      className={`py-2 px-2.5 text-xs font-bold border-2 flex items-center justify-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-emerald-700/85 border-emerald-300 text-white'
                          : 'bg-[#141b29] border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {cornerMode === 'youtube' && (
                <input
                  type="url"
                  value={cornerYt}
                  onChange={(e) => {
                    setLocalError(null);
                    setCornerYt(e.target.value);
                  }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full bg-[#141b29] border-2 border-slate-600 px-3 py-2 text-xs text-white focus:border-emerald-400 outline-none"
                />
              )}

              {cornerMode === 'text' && (
                <input
                  type="text"
                  maxLength={80}
                  value={cornerText}
                  onChange={(e) => {
                    setLocalError(null);
                    setCornerText(e.target.value);
                  }}
                  placeholder={t.screenTextPlaceholder}
                  className="w-full bg-[#141b29] border-2 border-slate-600 px-3 py-2 text-xs text-white focus:border-emerald-400 outline-none"
                />
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (cornerMode === 'youtube' && !extractYouTubeVideoId(cornerYt)) {
                      setLocalError(
                        lang === 'ar'
                          ? 'الرجاء إدخال رابط يوتيوب صحيح لشاشة الزاوية.'
                          : 'Please enter a valid YouTube link for the Corner Screen.'
                      );
                      return;
                    }
                    setLocalError(null);
                    soundEngine.click();
                    onSendAction({
                      kind: 'set_corner_screen',
                      mode: cornerMode,
                      youtubeUrl: cornerYt,
                      text: cornerText,
                    });
                  }}
                  className="mc-btn px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  {t.screenApplyBtn}
                </button>
              </div>
            </div>

            {/* B) Exterior Plaza Screen (5 modes: Date, YouTube, Image, Score, Text) */}
            <div className="bg-[#090d14] border-2 border-slate-700 p-3 space-y-3">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-300">
                <Tv className="w-4 h-4 shrink-0" />
                <span>{t.exteriorScreenTitle}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {(
                  [
                    { id: 'date', label: t.screenModeDate, icon: Calendar },
                    { id: 'youtube', label: t.screenModeYoutube, icon: Youtube },
                    { id: 'image', label: t.screenModeImage, icon: ImageIcon },
                    { id: 'score', label: t.screenModeScoreShort, icon: Trophy },
                    { id: 'text', label: t.screenModeText, icon: MessageSquare },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  const active = extMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setLocalError(null);
                        soundEngine.click();
                        setExtMode(m.id);
                      }}
                      className={`py-2 px-2 text-[11px] font-bold border-2 flex items-center justify-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-amber-600/90 border-amber-300 text-slate-950'
                          : 'bg-[#141b29] border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {extMode === 'date' && (
                <input
                  type="text"
                  maxLength={50}
                  value={extDateText}
                  onChange={(e) => {
                    setLocalError(null);
                    setExtDateText(e.target.value);
                  }}
                  placeholder={t.screenDatePlaceholder}
                  className="w-full bg-[#141b29] border-2 border-slate-600 px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                />
              )}

              {extMode === 'youtube' && (
                <input
                  type="url"
                  value={extYt}
                  onChange={(e) => {
                    setLocalError(null);
                    setExtYt(e.target.value);
                  }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full bg-[#141b29] border-2 border-slate-600 px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                />
              )}

              {extMode === 'image' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="mc-btn-secondary px-3 py-2 text-xs font-bold text-sky-200 flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {imgUploading
                          ? lang === 'ar'
                            ? 'جاري التحميل...'
                            : 'Processing...'
                          : t.screenUploadImageBtn}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setLocalError(null);
                          setImgUploading(true);
                          const dataUrl = await compressScreenImageFile(file);
                          setImgUploading(false);
                          if (!dataUrl) {
                            setLocalError(
                              lang === 'ar'
                                ? 'تعذر معالجة هذه الصورة، جرب صورة أخرى أو رابطاً مباشراً.'
                                : 'Could not process image. Try another file or paste a direct URL.'
                            );
                            return;
                          }
                          setExtImage(dataUrl);
                        }}
                      />
                    </label>
                    <input
                      type="url"
                      value={extImage.startsWith('data:') ? '' : extImage}
                      onChange={(e) => {
                        setLocalError(null);
                        setExtImage(e.target.value);
                      }}
                      placeholder={t.screenImageUrlPlaceholder}
                      className="flex-1 min-w-[180px] bg-[#141b29] border-2 border-slate-600 px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                    />
                  </div>
                  {sanitizePyArenaImageInput(extImage).value && (
                    <div className="flex items-center gap-3 bg-[#141b29] border border-slate-700 p-2">
                      <img
                        src={sanitizePyArenaImageInput(extImage).value || ''}
                        alt="Screen preview"
                        referrerPolicy="no-referrer"
                        className="w-24 h-14 object-contain bg-black border border-slate-600"
                      />
                      <button
                        type="button"
                        onClick={() => setExtImage('')}
                        className="mc-btn-secondary px-2.5 py-1 text-[11px] font-bold text-red-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{lang === 'ar' ? 'إزالة الصورة' : 'Clear'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {extMode === 'text' && (
                <input
                  type="text"
                  maxLength={80}
                  value={extText}
                  onChange={(e) => {
                    setLocalError(null);
                    setExtText(e.target.value);
                  }}
                  placeholder={t.screenTextPlaceholder}
                  className="w-full bg-[#141b29] border-2 border-slate-600 px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                />
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (extMode === 'youtube' && !extractYouTubeVideoId(extYt)) {
                      setLocalError(
                        lang === 'ar'
                          ? 'الرجاء إدخال رابط يوتيوب صحيح للشاشة الخارجية.'
                          : 'Please enter a valid YouTube link for the Exterior Screen.'
                      );
                      return;
                    }
                    if (extMode === 'image' && extImage.trim() && !sanitizePyArenaImageInput(extImage).ok) {
                      setLocalError(
                        lang === 'ar'
                          ? 'رابط أو ملف الصورة غير صالح.'
                          : 'Invalid image file or URL.'
                      );
                      return;
                    }
                    setLocalError(null);
                    soundEngine.click();
                    onSendAction({
                      kind: 'set_exterior_screen',
                      mode: extMode,
                      dateText: extDateText,
                      youtubeUrl: extYt,
                      imageDataUrl: extImage,
                      text: extText,
                    });
                  }}
                  className="mc-btn-gold px-4 py-1.5 text-xs font-bold text-slate-950 cursor-pointer"
                >
                  {t.screenApplyBtn}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export type PyArenaZoneId =
  | 'gate'
  | 'parking'
  | 'reserve'
  | 'futsal'
  | 'basketball'
  | 'tennis'
  | 'fanzone'
  | 'restaurant'
  | 'store'
  | 'pitch'
  | 'tunnel'
  | 'ultras'
  | 'vip'
  | 'control';

export function PyArenaZoneModal({
  lang,
  rank,
  isOp,
  onSelectZone,
  onUnauthorizedControl,
  onClose,
}: {
  lang: Language;
  rank?: string;
  isOp?: boolean;
  onSelectZone: (zone: PyArenaZoneId) => void;
  onUnauthorizedControl: () => void;
  onClose: () => void;
}) {
  const canControl = canAccessPyArenaControl(rank, isOp);

  const zones: Array<{
    id: PyArenaZoneId;
    titleAr: string;
    titleEn: string;
    descAr: string;
    descEn: string;
    badge: string;
    icon: React.ReactNode;
    accentClass: string;
  }> = [
    {
      id: 'gate',
      titleAr: 'البوابة الرئيسية (الخارج)',
      titleEn: 'Main Gate Plaza (Outside)',
      descAr: 'الواجهة الخارجية، شباك التذاكر، وساحة الفان زون',
      descEn: 'Exterior green & glass facade, ticket office & south plaza',
      badge: 'EXTERIOR',
      icon: <DoorOpen className="w-4 h-4 text-emerald-300" />,
      accentClass: 'border-emerald-500/60 hover:border-emerald-300',
    },
    {
      id: 'store',
      titleAr: 'متجر النادي (الطقوم والشالات)',
      titleEn: 'PY Fan Store (Kits & Scarves)',
      descAr: 'طقوم وشالات وقبعات الفرق بنفس ألوان ونقشة المباراة',
      descEn: 'Official jerseys, scarves & caps synced to live match kits',
      badge: 'STORE',
      icon: <Store className="w-4 h-4 text-emerald-300" />,
      accentClass: 'border-emerald-400/70 hover:border-emerald-300',
    },
    {
      id: 'fanzone',
      titleAr: 'ساحة الفان زون والشاشة العملاقة',
      titleEn: 'Fan Zone & Watch-Party Screen',
      descAr: 'شاشة عرض مباشر للمباراة، جلسات جماهير، وكشك مشجعين',
      descEn: 'Live match Watch-Party LED screen, seating & merch kiosk',
      badge: 'FAN ZONE',
      icon: <Tv className="w-4 h-4 text-sky-300" />,
      accentClass: 'border-sky-500/60 hover:border-sky-300',
    },
    {
      id: 'restaurant',
      titleAr: 'مطعم وكافيه PY Bistro',
      titleEn: 'PY Bistro Stadium Restaurant',
      descAr: 'برجر، شاورما، بوب كورن وعصائر تعطي سرعة بالملعب',
      descEn: 'Matchday grill & cafe offering instant speed boosts',
      badge: 'BISTRO',
      icon: <Utensils className="w-4 h-4 text-amber-300" />,
      accentClass: 'border-amber-500/60 hover:border-amber-300',
    },
    {
      id: 'futsal',
      titleAr: 'صالة كرة القدم المغلقة (بجدران)',
      titleEn: 'Walled Indoor Futsal Hall',
      descAr: 'ملعب صالات محاط بجدران لارتداد الكرة وتسجيل الأهداف',
      descEn: 'Indoor walled arena with lively wall-rebound physics',
      badge: 'FUTSAL',
      icon: <Shield className="w-4 h-4 text-emerald-300" />,
      accentClass: 'border-emerald-500/60 hover:border-emerald-300',
    },
    {
      id: 'basketball',
      titleAr: 'ملعب كرة السلة',
      titleEn: 'PyArena Basketball Court',
      descAr: 'أرضية خشبية بسلتين يمين ويسار وكرة سلة قابلة للتصويب',
      descEn: 'Maple hardwood court with playable ball & working hoops',
      badge: 'HOOPS',
      icon: <Trophy className="w-4 h-4 text-orange-400" />,
      accentClass: 'border-orange-500/60 hover:border-orange-300',
    },
    {
      id: 'tennis',
      titleAr: 'ملعب التنس',
      titleEn: 'PyArena Tennis Court',
      descAr: 'ملعب تنس متكامل بشبكة وسطية وكرة تنس قابلة للعب',
      descEn: 'Hardcourt tennis complex with center net & live tennis ball',
      badge: 'TENNIS',
      icon: <Sparkles className="w-4 h-4 text-lime-300" />,
      accentClass: 'border-lime-500/60 hover:border-lime-300',
    },
    {
      id: 'parking',
      titleAr: 'مواقف السيارات وحافلة الفريق',
      titleEn: 'Parking Lot & Team Bus',
      descAr: 'مواقف الجماهير والوفود الرسمية غرب الملعب',
      descEn: 'West spectator parking lot & team coach bay',
      badge: 'WEST',
      icon: <Car className="w-4 h-4 text-sky-300" />,
      accentClass: 'border-sky-500/50 hover:border-sky-300',
    },
    {
      id: 'reserve',
      titleAr: 'الملعب الرديف للتدريب',
      titleEn: 'Reserve Training Pitch',
      descAr: 'ملعب إحماء مسيّج بكرة مستقلة شرق الاستاد',
      descEn: 'Fenced east training pitch with its own playable ball',
      badge: 'EAST',
      icon: <Trophy className="w-4 h-4 text-lime-300" />,
      accentClass: 'border-lime-500/50 hover:border-lime-300',
    },
    {
      id: 'pitch',
      titleAr: 'أرضية ملعب PyArena',
      titleEn: 'Main Stadium Pitch',
      descAr: 'العشب الرسمي وسط المدرجات الخضراء والسوداء',
      descEn: 'Main match turf inside the Green & Black bowl',
      badge: 'PITCH',
      icon: <MapPin className="w-4 h-4 text-emerald-400" />,
      accentClass: 'border-emerald-400/70 hover:border-emerald-300',
    },
    {
      id: 'tunnel',
      titleAr: 'مدخل الملعب وغرف الملابس',
      titleEn: 'Players Tunnel & Locker Complex',
      descAr: 'نفق اللاعبين، غرف الملابس، منطقة التصريحات، العيادة، وفحص المنشطات',
      descEn: 'Pitch tunnel, Home/Away lockers, Mixed Zone, Medical, Referees & Doping Control',
      badge: 'TUNNEL',
      icon: <DoorOpen className="w-4 h-4 text-emerald-300" />,
      accentClass: 'border-emerald-500/70 hover:border-emerald-300',
    },
    {
      id: 'ultras',
      titleAr: 'مدرج الأولتراس (المنحنى الغربي)',
      titleEn: 'Ultras Standing Curva',
      descAr: 'مدرجات الوقوف بالحدائد الحديدية خلف المرمى الغربي',
      descEn: 'West goal standing terrace with steel crush-barrier rails',
      badge: 'ULTRAS',
      icon: <Flame className="w-4 h-4 text-amber-300" />,
      accentClass: 'border-amber-500/50 hover:border-amber-300',
    },
    {
      id: 'vip',
      titleAr: 'لاونج VIP (ذهبي وأسود)',
      titleEn: 'VIP Gold & Black Lounge',
      descAr: 'صالة الضيافة الواسعة ومقاعد كبار الشخصيات بالذهبي والأسود',
      descEn: 'Spacious Gold & Black VIP hospitality lounge & luxury seating',
      badge: 'VIP LOUNGE',
      icon: <Crown className="w-4 h-4 text-yellow-300" />,
      accentClass: 'border-yellow-500/60 hover:border-yellow-300',
    },
    {
      id: 'control',
      titleAr: 'غرفة الكنترول المركزية',
      titleEn: 'Director Control Room',
      descAr: canControl
        ? 'تحكم بالإنارة والموسيقى والسكوربورد والتشكيلة'
        : 'ممنوع الدخول إلا لأصحاب الرتب المتقدمة',
      descEn: canControl
        ? 'Control floodlights, stadium music, scoreboard & lineup'
        : 'Restricted to authorized high-rank staff only',
      badge: canControl ? 'STAFF' : 'LOCKED',
      icon: <Sliders className={`w-4 h-4 ${canControl ? 'text-emerald-300' : 'text-red-400'}`} />,
      accentClass: canControl
        ? 'border-emerald-400/60 hover:border-emerald-300'
        : 'border-red-500/50 hover:border-red-400',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="mc-panel w-full max-w-2xl max-h-[90dvh] overflow-y-auto p-4 sm:p-5 space-y-4 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            onClose();
          }}
          className="mc-btn-secondary w-8 h-8 flex items-center justify-center text-slate-300 hover:text-white absolute top-3 end-3 cursor-pointer"
          aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 pe-10">
          <div className="w-9 h-9 bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <h2 className="font-pixel text-sm sm:text-base text-emerald-300">
              {lang === 'ar' ? 'مناطق مجمع PyArena' : 'PyArena Complex Zones'}
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {lang === 'ar'
                ? 'تنقل سريعاً بين البوابة، المواقف، الملعب الرديف، والمدرجات'
                : 'Quickly warp across the exterior gate, parking, reserve pitch & stands'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {zones.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => {
                soundEngine.click();
                if (z.id === 'control' && !canControl) {
                  onClose();
                  onUnauthorizedControl();
                  return;
                }
                onSelectZone(z.id);
                onClose();
              }}
              className={`bg-[#0b1019] border-2 ${z.accentClass} p-3 text-start transition-colors cursor-pointer flex items-start gap-3`}
            >
              <div className="w-9 h-9 bg-[#131b29] border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                {z.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white truncate">
                    {lang === 'ar' ? z.titleAr : z.titleEn}
                  </span>
                  <span className="font-pixel text-[8px] px-1.5 py-0.5 bg-[#182235] text-emerald-300 border border-emerald-500/40 shrink-0">
                    {z.badge}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                  {lang === 'ar' ? z.descAr : z.descEn}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PyArenaRefKitModal({
  lang,
  currentRefKit,
  onSelectRefKit,
  onClose,
}: {
  lang: Language;
  currentRefKit?: PyRefKitColorId | null;
  onSelectRefKit: (colorId: PyRefKitColorId | null) => void;
  onClose: () => void;
}) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="w-full max-w-2xl bg-[#101622] border-4 border-amber-400 shadow-[0_10px_0_rgba(0,0,0,0.6)] p-4 sm:p-5 space-y-4 max-h-[90dvh] overflow-y-auto relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            onClose();
          }}
          className="mc-btn-secondary w-8 h-8 flex items-center justify-center text-slate-300 hover:text-white absolute top-3 end-3 cursor-pointer"
          aria-label={t.cancel}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 pe-10">
          <div className="w-9 h-9 bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center shrink-0">
            <Shirt className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <h2 className="font-pixel text-sm sm:text-base text-amber-300">{t.refKitsTitle}</h2>
            <p className="text-[11px] text-slate-300 mt-0.5">{t.refKitsSubtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {PY_REF_KITS.map((rk) => {
            const active = currentRefKit === rk.id;
            return (
              <button
                key={rk.id}
                type="button"
                onClick={() => {
                  soundEngine.click();
                  onSelectRefKit(rk.id);
                  onClose();
                }}
                className={`p-3 border-2 flex flex-col items-center gap-2 cursor-pointer transition-colors relative ${
                  active
                    ? 'bg-amber-950/50 border-amber-300 ring-2 ring-amber-400/40'
                    : 'bg-[#090d14] border-slate-700 hover:border-amber-300'
                }`}
              >
                {active && (
                  <span className="absolute top-1.5 end-1.5 w-5 h-5 bg-amber-400 text-slate-950 flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}

                {/* Pixel Adidas-2026-inspired Referee Kit Preview (P emblem ONLY, NO Adidas logo) */}
                <svg
                  width="64"
                  height="64"
                  viewBox="0 0 16 16"
                  shapeRendering="crispEdges"
                  aria-hidden="true"
                >
                  {/* Dark outer silhouette */}
                  <rect x="2" y="2" width="12" height="8" fill="#05070c" />
                  <rect x="4" y="10" width="8" height="5" fill="#05070c" />
                  {/* Shirt base */}
                  <rect x="3" y="3" width="10" height="6" fill={rk.body} />
                  <rect x="5" y="2" width="6" height="8" fill={rk.body} />
                  {/* Crewneck collar trim */}
                  <rect x="6" y="2" width="4" height="1" fill={rk.trim} />
                  {/* Signature shoulder stripes */}
                  <rect x="4" y="3" width="1" height="2" fill={rk.trim} />
                  <rect x="11" y="3" width="1" height="2" fill={rk.trim} />
                  {/* Twin horizontal chest pockets */}
                  <rect x="4" y="6" width="2" height="1" fill={rk.trim} />
                  <rect x="10" y="6" width="2" height="1" fill={rk.trim} />
                  {/* Centered crisp "P" emblem ONLY */}
                  <rect x="7" y="4" width="2" height="1" fill={rk.letterColor} />
                  <rect x="7" y="5" width="1" height="1" fill={rk.letterColor} />
                  <rect x="8" y="5" width="1" height="1" fill={rk.letterColor} />
                  <rect x="7" y="6" width="2" height="1" fill={rk.letterColor} />
                  <rect x="7" y="7" width="1" height="1" fill={rk.letterColor} />
                  {/* Dark referee shorts */}
                  <rect x="5" y="10" width="6" height="4" fill={rk.shorts} />
                  <rect x="7" y="13" width="2" height="1" fill="#05070c" />
                </svg>

                <span className="text-xs font-bold text-white text-center">
                  {lang === 'ar' ? rk.labelAr : rk.labelEn}
                </span>
              </button>
            );
          })}
        </div>

        {currentRefKit && (
          <div className="pt-1 flex justify-end border-t border-slate-700/80">
            <button
              type="button"
              onClick={() => {
                soundEngine.click();
                onSelectRefKit(null);
                onClose();
              }}
              className="bg-red-700 hover:bg-red-600 border-2 border-red-400 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {t.refKitRemove}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface CommentatorNote {
  id: string;
  stamp: string;
  text: string;
}

const COMMENTATOR_NOTES_KEY = 'pypixel_commentator_notes_v1';

export function PyArenaNotebookModal({
  lang,
  pyArena,
  onClose,
}: {
  lang: Language;
  pyArena?: PyArenaState;
  onClose: () => void;
}) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const [notes, setNotes] = useState<CommentatorNote[]>(() => {
    try {
      const raw = localStorage.getItem(COMMENTATOR_NOTES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [draft, setDraft] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(COMMENTATOR_NOTES_KEY, JSON.stringify(notes));
    } catch {
      // ignore storage errors
    }
  }, [notes]);

  const buildMatchStamp = () => {
    if (!pyArena) return 'PyArena';
    const clk = formatHalfClock(pyArena.clockRemaining);
    const halfTxt = pyArena.half === 2 ? (lang === 'ar' ? 'ش2' : 'H2') : (lang === 'ar' ? 'ش1' : 'H1');
    return `${clk} (${halfTxt}) · ${pyArena.teamA.name} ${pyArena.teamA.score}-${pyArena.teamB.score} ${pyArena.teamB.name}`;
  };

  const addNote = () => {
    const clean = draft.trim();
    if (!clean) return;
    soundEngine.pickup();
    setNotes((prev) => [
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        stamp: buildMatchStamp(),
        text: clean,
      },
      ...prev,
    ]);
    setDraft('');
  };

  const quickTags = lang === 'ar'
    ? ['⚽ هدف!', '🟨 كرت أصفر', '🟥 طرد', '🔥 فرصة خطيرة', '🔁 تبديل']
    : ['⚽ GOAL!', '🟨 Yellow Card', '🟥 Red Card', '🔥 Big Chance', '🔁 Sub'];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="w-full max-w-xl bg-[#111827] border-4 border-amber-400 shadow-[0_12px_0_rgba(0,0,0,0.65)] p-4 sm:p-5 space-y-3.5 max-h-[88dvh] flex flex-col relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            onClose();
          }}
          className="mc-btn-secondary w-8 h-8 flex items-center justify-center text-slate-300 hover:text-white absolute top-3 end-3 cursor-pointer"
          aria-label={t.cancel}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 pe-10">
          <div className="w-9 h-9 bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <h2 className="font-pixel text-sm sm:text-base text-amber-300">
              {t.commentaryNotebookTitle}
            </h2>
            {pyArena && (
              <p className="font-mono-num text-[11px] text-emerald-300 mt-0.5">
                {buildMatchStamp()}
              </p>
            )}
          </div>
        </div>

        {/* Quick tag stamps */}
        <div className="flex flex-wrap gap-1.5">
          {quickTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                soundEngine.click();
                setDraft((cur) => (cur ? `${cur} ${tag}` : `${tag} `));
              }}
              className="px-2.5 py-1 text-[11px] font-bold bg-[#1e293b] hover:bg-[#334155] border border-slate-600 text-slate-100 cursor-pointer"
            >
              {tag}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              const st = buildMatchStamp();
              setDraft((cur) => (cur ? `${cur} [${st}] ` : `[${st}] `));
            }}
            className="px-2.5 py-1 text-[11px] font-bold bg-emerald-900/70 hover:bg-emerald-800 border border-emerald-500 text-emerald-200 flex items-center gap-1 cursor-pointer"
          >
            <Clock className="w-3 h-3" />
            <span>{t.commentaryInsertClock}</span>
          </button>
        </div>

        {/* Note input */}
        <div className="flex flex-col sm:flex-row gap-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                addNote();
              }
            }}
            rows={2}
            placeholder={t.commentaryNotebookPlaceholder}
            className="flex-1 bg-[#fefce8] text-slate-900 placeholder:text-slate-500 border-2 border-amber-500 px-3 py-2 text-xs font-medium outline-none resize-none"
          />
          <button
            type="button"
            onClick={addNote}
            className="mc-btn px-4 py-2 text-xs font-bold text-white flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.commentaryAddNote}</span>
          </button>
        </div>

        {/* Saved notes list */}
        <div className="flex-1 overflow-y-auto space-y-2 pe-1 min-h-[140px] max-h-[300px] bg-[#090d14] border-2 border-slate-800 p-2.5">
          {notes.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-8">{t.commentaryNoNotes}</p>
          ) : (
            notes.map((n) => (
              <div
                key={n.id}
                className="bg-[#fef9c3] text-slate-900 border-s-4 border-amber-500 px-3 py-2 flex items-start justify-between gap-2 shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-mono-num text-[10px] font-bold text-amber-900/80 mb-0.5">
                    {n.stamp}
                  </div>
                  <p className="text-xs font-semibold whitespace-pre-wrap break-words leading-relaxed">
                    {n.text}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.click();
                    setNotes((prev) => prev.filter((item) => item.id !== n.id));
                  }}
                  className="text-rose-700 hover:text-rose-900 p-1 shrink-0 cursor-pointer"
                  aria-label="Delete note"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function PyArenaMonitorModal({
  lang,
  pyArena,
  getPitchSnapshot,
  onClose,
}: {
  lang: Language;
  pyArena?: PyArenaState;
  getPitchSnapshot: () => {
    pitchBounds?: { x: number; y: number; w: number; h: number; goalH: number };
    players: EntityPlayer[];
    ball?: { x: number; y: number };
  };
  onClose: () => void;
}) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const render = () => {
      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        const snap = getPitchSnapshot();
        const pb = snap.pitchBounds;
        if (ctx && pb) {
          const w = c.width;
          const h = c.height;
          ctx.fillStyle = '#07110d';
          ctx.fillRect(0, 0, w, h);

          const padX = 28;
          const padY = 20;
          const pw = w - padX * 2;
          const ph = h - padY * 2;

          // Striped green pixel turf
          const stripeW = pw / 10;
          for (let i = 0; i < 10; i++) {
            ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#166534';
            ctx.fillRect(padX + i * stripeW, padY, Math.ceil(stripeW), ph);
          }

          // White lines
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 2;
          ctx.strokeRect(padX, padY, pw, ph);
          ctx.beginPath();
          ctx.moveTo(padX + pw / 2, padY);
          ctx.lineTo(padX + pw / 2, padY + ph);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(padX + pw / 2, padY + ph / 2, ph * 0.17, 0, Math.PI * 2);
          ctx.stroke();

          // Penalty boxes & Goals
          const penW = pw * 0.13;
          const penH = ph * 0.44;
          ctx.strokeRect(padX, padY + (ph - penH) / 2, penW, penH);
          ctx.strokeRect(padX + pw - penW, padY + (ph - penH) / 2, penW, penH);
          const goalH = (pb.goalH / pb.h) * ph;
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(padX - 10, padY + (ph - goalH) / 2, 10, goalH);
          ctx.fillRect(padX + pw, padY + (ph - goalH) / 2, 10, goalH);

          // Live players
          for (const pl of snap.players) {
            if (!pl.alive) continue;
            const nx = (pl.x - pb.x) / pb.w;
            const ny = (pl.y - pb.y) / pb.h;
            if (nx < -0.1 || nx > 1.1 || ny < -0.1 || ny > 1.1) continue;
            const px = padX + nx * pw;
            const py = padY + ny * ph;
            ctx.fillStyle = '#05070c';
            ctx.fillRect(Math.round(px - 7), Math.round(py - 7), 14, 14);
            ctx.fillStyle = pl.color || '#22c55e';
            ctx.fillRect(Math.round(px - 5), Math.round(py - 5), 10, 10);
            ctx.fillStyle = '#ffffff';
            ctx.font = '700 8px "Silkscreen", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(pl.number), px, py);
          }

          // Live ball
          if (snap.ball) {
            const bx = padX + ((snap.ball.x - pb.x) / pb.w) * pw;
            const by = padY + ((snap.ball.y - pb.y) / pb.h) * ph;
            ctx.fillStyle = '#05070c';
            ctx.beginPath();
            ctx.arc(bx, by, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [getPitchSnapshot]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="w-full max-w-2xl bg-[#0c1220] border-4 border-sky-400 shadow-[0_12px_0_rgba(0,0,0,0.7)] p-4 space-y-3 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            onClose();
          }}
          className="mc-btn-secondary w-8 h-8 flex items-center justify-center text-slate-300 hover:text-white absolute top-3 end-3 cursor-pointer"
          aria-label={t.cancel}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 pe-10">
          <div className="flex items-center gap-2">
            <Monitor className="w-5 h-5 text-sky-400" />
            <h2 className="font-pixel text-xs sm:text-sm text-sky-300">
              {t.commentaryScreenTitle}
            </h2>
          </div>
          {pyArena && (
            <div className="flex items-center gap-2 bg-[#06090f] border border-slate-700 px-3 py-1 font-mono-num text-xs">
              <span style={{ color: pyArena.teamA.color }} className="font-bold">
                {pyArena.teamA.name} {pyArena.teamA.score}
              </span>
              <span className="text-slate-500">-</span>
              <span style={{ color: pyArena.teamB.color }} className="font-bold">
                {pyArena.teamB.score} {pyArena.teamB.name}
              </span>
              <span className="text-amber-300 font-bold ms-1">
                {formatHalfClock(pyArena.clockRemaining)}
              </span>
            </div>
          )}
        </div>

        <canvas
          ref={canvasRef}
          width={640}
          height={360}
          className="w-full h-auto border-2 border-slate-700 bg-[#07110d]"
        />
      </div>
    </div>
  );
}

const PixelTeamJerseySvg = React.memo(function PixelTeamJerseySvg({
  primary,
  secondary,
  pattern,
  size = 32,
}: {
  primary: string;
  secondary: string;
  pattern: PyArenaKitPattern;
  size?: number;
}) {
  const cells: React.ReactNode[] = [];
  for (let gy = -1; gy <= 4; gy++) {
    for (let gx = -4; gx <= 3; gx++) {
      const col = resolvePyArenaKitPixel(gx, gy, 4, primary, secondary, pattern);
      cells.push(
        <rect key={`${gx}_${gy}`} x={gx + 4} y={gy + 1} width={1} height={1} fill={col} />
      );
    }
  }
  return (
    <svg
      width={size}
      height={Math.round(size * 0.75)}
      viewBox="0 0 8 6"
      shapeRendering="crispEdges"
      className="border border-black shrink-0"
      aria-hidden="true"
    >
      {cells}
    </svg>
  );
});

export function PyArenaFanStoreModal({
  lang,
  pyArena,
  activeKitSide,
  activeScarfSide,
  activeHatSide,
  onEquipStore,
  onClose,
}: {
  lang: Language;
  pyArena: PyArenaState;
  activeKitSide?: 'A' | 'B' | null;
  activeScarfSide?: 'A' | 'B' | null;
  activeHatSide?: 'A' | 'B' | null;
  onEquipStore: (kind: 'kit' | 'scarf' | 'hat' | 'clear_all', side: 'A' | 'B' | null) => void;
  onClose: () => void;
}) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const teams = [
    { side: 'A' as const, info: pyArena.teamA, badge: lang === 'ar' ? 'المضيف' : 'HOME' },
    { side: 'B' as const, info: pyArena.teamB, badge: lang === 'ar' ? 'الضيف' : 'AWAY' },
  ];

  const hasAnyGear = Boolean(activeKitSide || activeScarfSide || activeHatSide);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="w-full max-w-2xl bg-[#101622] border-4 border-emerald-400 shadow-[0_10px_0_rgba(0,0,0,0.65)] p-4 sm:p-5 space-y-4 max-h-[90dvh] overflow-y-auto relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            onClose();
          }}
          className="mc-btn-secondary w-8 h-8 flex items-center justify-center text-slate-300 hover:text-white absolute top-3 end-3 cursor-pointer"
          aria-label={t.cancel}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 pe-10 border-b-2 border-emerald-500/35 pb-3">
          <div className="w-9 h-9 bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <h2 className="font-pixel text-sm sm:text-base text-emerald-300">{t.fanStoreTitle}</h2>
            <p className="text-[11px] text-slate-300 mt-0.5">{t.fanStoreSubtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {teams.map(({ side, info, badge }) => {
            const primary = info.color || '#22c55e';
            const secondary = info.secondaryColor || '#ffffff';
            const pattern = info.pattern || 'solid';
            const kitOn = activeKitSide === side;
            const scarfOn = activeScarfSide === side;
            const hatOn = activeHatSide === side;

            return (
              <div
                key={side}
                className="bg-[#090d14] border-2 border-slate-700 p-3.5 space-y-3"
                style={{ borderTopColor: primary, borderTopWidth: 4 }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-pixel text-slate-400 block">{badge}</span>
                    <div className="text-sm font-black text-white truncate">{info.name}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-4 h-4 border border-black" style={{ backgroundColor: primary }} />
                    <span className="w-4 h-4 border border-black" style={{ backgroundColor: secondary }} />
                  </div>
                </div>

                {/* 1. Official Match Kit */}
                <div className="bg-[#121926] border border-slate-700 p-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PixelTeamJerseySvg
                      primary={primary}
                      secondary={secondary}
                      pattern={pattern}
                      size={36}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{t.fanStoreKits}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {(() => {
                          const def = PYARENA_KIT_PATTERN_LIST.find((p) => p.id === pattern);
                          return def ? (lang === 'ar' ? def.labelAr : def.labelEn) : pattern;
                        })()}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEquipStore('kit', kitOn ? null : side)}
                    className={`px-3 py-1.5 text-[11px] font-bold cursor-pointer shrink-0 ${
                      kitOn ? 'mc-btn-gold text-slate-950' : 'mc-btn text-white'
                    }`}
                  >
                    {kitOn ? t.fanStoreRemove : lang === 'ar' ? 'ارتداء' : 'Wear'}
                  </button>
                </div>

                {/* 2. Match Scarf */}
                <div className="bg-[#121926] border border-slate-700 p-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <svg
                      width="36"
                      height="24"
                      viewBox="0 0 12 8"
                      shapeRendering="crispEdges"
                      className="border border-black bg-[#090d14] shrink-0"
                      aria-hidden="true"
                    >
                      <rect x="1" y="2" width="3" height="2" fill={primary} />
                      <rect x="4" y="2" width="3" height="2" fill={secondary} />
                      <rect x="7" y="2" width="4" height="2" fill={primary} />
                      <rect x="8" y="4" width="2" height="3" fill={secondary} />
                      <rect x="8" y="6" width="2" height="1" fill={primary} />
                    </svg>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{t.fanStoreScarves}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {lang === 'ar' ? 'يلوّح بلون الفريق بالتشجيع' : 'Syncs with scarf cheer emotes'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEquipStore('scarf', scarfOn ? null : side)}
                    className={`px-3 py-1.5 text-[11px] font-bold cursor-pointer shrink-0 ${
                      scarfOn ? 'mc-btn-gold text-slate-950' : 'mc-btn text-white'
                    }`}
                  >
                    {scarfOn ? t.fanStoreRemove : lang === 'ar' ? 'ارتداء' : 'Wear'}
                  </button>
                </div>

                {/* 3. Team Cap */}
                <div className="bg-[#121926] border border-slate-700 p-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <svg
                      width="36"
                      height="24"
                      viewBox="0 0 12 8"
                      shapeRendering="crispEdges"
                      className="border border-black bg-[#090d14] shrink-0"
                      aria-hidden="true"
                    >
                      <rect x="3" y="2" width="6" height="3" fill={primary} />
                      <rect x="4" y="1" width="4" height="1" fill={primary} />
                      <rect x="4" y="3" width="4" height="1" fill={secondary} />
                      <rect x="3" y="5" width="8" height="1" fill={secondary} />
                    </svg>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{t.fanStoreCaps}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {lang === 'ar' ? 'ألوان النادي الرسمية' : 'Team match cap'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEquipStore('hat', hatOn ? null : side)}
                    className={`px-3 py-1.5 text-[11px] font-bold cursor-pointer shrink-0 ${
                      hatOn ? 'mc-btn-gold text-slate-950' : 'mc-btn text-white'
                    }`}
                  >
                    {hatOn ? t.fanStoreRemove : lang === 'ar' ? 'ارتداء' : 'Wear'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
          {hasAnyGear ? (
            <button
              type="button"
              onClick={() => onEquipStore('clear_all', null)}
              className="mc-btn-secondary px-4 py-2 text-xs font-bold text-red-300 border-red-500/60 cursor-pointer flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.fanStoreClearAll}</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-400">
              {lang === 'ar'
                ? 'غيّر ألوان ونقشة الفرق من غرفة الكنترول وستتحدث ملابس المتجر تلقائياً!'
                : 'Change team colors or patterns in Control Room to update store stock live!'}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              onClose();
            }}
            className="mc-btn-secondary px-4 py-2 text-xs font-bold text-slate-200 cursor-pointer"
          >
            {t.cancel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PyArenaRestaurantModal({
  lang,
  speedBoostSeconds,
  onOrderFood,
  onClose,
}: {
  lang: Language;
  speedBoostSeconds: number;
  onOrderFood: (itemId: string) => void;
  onClose: () => void;
}) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';

  const renderFoodIcon = (icon: (typeof PYARENA_FAN_MENU_ITEMS)[number]['icon']) => {
    switch (icon) {
      case 'burger':
        return (
          <svg width="32" height="32" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="2" y="2" width="8" height="2" fill="#f59e0b" />
            <rect x="2" y="4" width="8" height="1" fill="#22c55e" />
            <rect x="2" y="5" width="8" height="2" fill="#78350f" />
            <rect x="2" y="7" width="8" height="1" fill="#fde047" />
            <rect x="2" y="8" width="8" height="2" fill="#d97706" />
          </svg>
        );
      case 'shawarma':
        return (
          <svg width="32" height="32" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="3" y="2" width="6" height="8" fill="#fef3c7" />
            <rect x="4" y="3" width="4" height="3" fill="#92400e" />
            <rect x="4" y="6" width="4" height="1" fill="#ef4444" />
            <rect x="5" y="7" width="2" height="1" fill="#22c55e" />
          </svg>
        );
      case 'popcorn':
        return (
          <svg width="32" height="32" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="3" y="2" width="6" height="3" fill="#fef9c3" />
            <rect x="4" y="1" width="4" height="2" fill="#fde047" />
            <rect x="3" y="5" width="2" height="5" fill="#dc2626" />
            <rect x="5" y="5" width="2" height="5" fill="#ffffff" />
            <rect x="7" y="5" width="2" height="5" fill="#dc2626" />
          </svg>
        );
      case 'juice':
        return (
          <svg width="32" height="32" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="6" y="1" width="1" height="3" fill="#22c55e" />
            <rect x="3" y="4" width="6" height="6" fill="#fb923c" />
            <rect x="4" y="5" width="4" height="2" fill="#fde047" />
          </svg>
        );
      case 'espresso':
      default:
        return (
          <svg width="32" height="32" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="3" y="4" width="5" height="5" fill="#cbd5e1" />
            <rect x="4" y="5" width="3" height="2" fill="#451a03" />
            <rect x="8" y="5" width="2" height="3" fill="#94a3b8" />
            <rect x="2" y="9" width="7" height="1" fill="#64748b" />
          </svg>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="w-full max-w-xl bg-[#101622] border-4 border-amber-400 shadow-[0_10px_0_rgba(0,0,0,0.65)] p-4 sm:p-5 space-y-4 max-h-[90dvh] overflow-y-auto relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            onClose();
          }}
          className="mc-btn-secondary w-8 h-8 flex items-center justify-center text-slate-300 hover:text-white absolute top-3 end-3 cursor-pointer"
          aria-label={t.cancel}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center justify-between gap-2 pe-10 border-b-2 border-amber-500/35 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center shrink-0">
              <Utensils className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-pixel text-sm sm:text-base text-amber-300">{t.restaurantTitle}</h2>
              <p className="text-[11px] text-slate-300 mt-0.5">{t.restaurantSubtitle}</p>
            </div>
          </div>
          {speedBoostSeconds > 0 && (
            <div className="bg-sky-950/90 border border-sky-400 px-2.5 py-1 text-xs font-mono-num font-bold text-sky-300 shrink-0">
              ⚡ {speedBoostSeconds}s
            </div>
          )}
        </div>

        <div className="space-y-2">
          {PYARENA_FAN_MENU_ITEMS.map((item) => (
            <div
              key={item.id}
              className="bg-[#090d14] border-2 border-slate-700 hover:border-amber-400/70 p-2.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 bg-[#141c2c] border border-slate-600 flex items-center justify-center shrink-0">
                  {renderFoodIcon(item.icon)}
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-white truncate">
                    {lang === 'ar' ? item.labelAr : item.labelEn}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {lang === 'ar' ? item.descAr : item.descEn}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono-num text-[11px] font-bold text-sky-300">
                  +{item.boostSeconds}s ⚡
                </span>
                <button
                  type="button"
                  onClick={() => onOrderFood(item.id)}
                  className="mc-btn-gold px-3.5 py-1.5 text-xs font-bold text-slate-950 cursor-pointer"
                >
                  {t.restaurantOrder}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PyArenaExternalScreenModal({
  lang,
  screen,
  pyArena,
  canEdit,
  onOpenControlScreens,
  onClose,
}: {
  lang: Language;
  screen: 'corner' | 'exterior';
  pyArena: PyArenaState;
  canEdit: boolean;
  onOpenControlScreens: () => void;
  onClose: () => void;
}) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [modalMuted, setModalMuted] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const cs = pyArena.cornerScreen;
  const es = pyArena.exteriorScreen;
  const goalActive = screen === 'corner' && Boolean(cs && nowMs < (cs.goalAnimUntil || 0));

  useEffect(() => {
    setModalMuted(true);
  }, [screen, cs?.youtubeVideoId, es?.youtubeVideoId]);

  useEffect(() => {
    if (screen !== 'corner' || !cs || Date.now() >= (cs.goalAnimUntil || 0)) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [screen, cs]);

  const sendCmd = (func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube.com');
    } catch {
      // ignore
    }
  };

  const activeMode = screen === 'corner' ? cs?.mode ?? 'score' : es?.mode ?? 'date';
  const activeVideoId = screen === 'corner' ? cs?.youtubeVideoId : es?.youtubeVideoId;
  const origin = typeof window !== 'undefined' ? window.location.origin : undefined;
  const embedUrl = activeVideoId
    ? buildSafeYouTubeEmbedUrl(activeVideoId, origin, { muted: true })
    : null;
  const safeImageUrl =
    screen === 'exterior' && es?.mode === 'image' ? sanitizePyArenaImageInput(es.imageDataUrl).value : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="w-full max-w-2xl bg-[#0e1420] border-4 border-[#22c55e] shadow-[0_12px_0_rgba(0,0,0,0.65)] p-4 sm:p-5 space-y-4 max-h-[90dvh] overflow-y-auto relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-emerald-500/35 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 bg-emerald-500/15 border-2 border-emerald-400 flex items-center justify-center shrink-0">
              <Monitor className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-pixel text-sm sm:text-base text-emerald-300 truncate">
                {screen === 'corner' ? t.cornerScreenTitle : t.exteriorScreenTitle}
              </h2>
              <div className="text-[11px] text-slate-400">
                PyArena · {activeMode.toUpperCase()}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              onClose();
            }}
            className="mc-btn-secondary w-8 h-8 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
            aria-label={t.cancel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Display Surface */}
        <div className="bg-[#05070c] border-4 border-slate-800 p-4 min-h-[240px] flex flex-col items-center justify-center text-center">
          {goalActive && cs ? (
            <div
              style={{ borderColor: cs.lastGoalTeamColor || '#facc15' }}
              className="w-full border-4 bg-[#0b111c] p-6 space-y-3 animate-pulse"
            >
              <div className="font-pixel text-3xl sm:text-4xl text-amber-300 tracking-wide">
                GOAL! · قول!
              </div>
              <div className="text-sm sm:text-base font-bold text-emerald-300">
                {cs.lastGoalTeamName || pyArena.teamA.name}
                {cs.lastGoalScorer ? ` — ${cs.lastGoalScorer}` : ''}
              </div>
              <div className="font-mono-num text-xl font-black text-white">
                {pyArena.teamA.score} - {pyArena.teamB.score}
              </div>
            </div>
          ) : activeMode === 'youtube' ? (
            embedUrl ? (
              <div className="w-full space-y-2">
                <div
                  dir="ltr"
                  className="w-full max-w-[min(100%,calc(52dvh*16/9))] aspect-video mx-auto bg-black border-2 border-slate-700 overflow-hidden"
                >
                  <iframe
                    ref={iframeRef}
                    key={embedUrl}
                    src={embedUrl}
                    title={screen === 'corner' ? 'PyArena Corner YouTube' : 'PyArena Exterior YouTube'}
                    className="w-full h-full border-0 block"
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.click();
                      if (modalMuted) {
                        sendCmd('unMute');
                        sendCmd('setVolume', [100]);
                        sendCmd('playVideo');
                        setModalMuted(false);
                      } else {
                        sendCmd('mute');
                        setModalMuted(true);
                      }
                    }}
                    className="mc-btn px-3 py-1.5 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    {modalMuted ? <Volume2 className="w-3.5 h-3.5 text-amber-300" /> : <VolumeX className="w-3.5 h-3.5 text-red-300" />}
                    <span>
                      {modalMuted
                        ? lang === 'ar'
                          ? 'تشغيل الصوت'
                          : 'Enable Sound'
                        : lang === 'ar'
                        ? 'كتم الصوت'
                        : 'Mute'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 py-8">
                <Youtube className="w-10 h-10 text-red-400 mx-auto" />
                <div className="text-xs sm:text-sm font-bold text-slate-300">{t.screenNoVideo}</div>
              </div>
            )
          ) : activeMode === 'image' && screen === 'exterior' ? (
            safeImageUrl ? (
              <div className="w-full bg-black border-2 border-slate-700 p-2 flex items-center justify-center">
                <img
                  src={safeImageUrl}
                  alt="PyArena Exterior Screen"
                  referrerPolicy="no-referrer"
                  className="max-h-[340px] w-auto object-contain"
                />
              </div>
            ) : (
              <div className="space-y-2 py-8">
                <ImageIcon className="w-10 h-10 text-sky-400 mx-auto" />
                <div className="text-xs sm:text-sm font-bold text-slate-300">{t.screenNoImage}</div>
              </div>
            )
          ) : activeMode === 'text' ? (
            <div className="w-full border-2 border-emerald-500/60 bg-[#0b1220] px-5 py-10">
              <p className="text-lg sm:text-2xl font-bold text-white leading-relaxed break-words">
                {(screen === 'corner' ? cs?.text : es?.text) || 'WELCOME TO PYARENA!'}
              </p>
            </div>
          ) : activeMode === 'date' && screen === 'exterior' ? (
            <div className="w-full bg-[#0b1220] border-2 border-amber-400/70 p-6 space-y-4">
              <div className="flex items-center justify-center gap-2 text-xs font-bold text-emerald-300">
                <Calendar className="w-4 h-4" />
                <span>{t.screenModeDate}</span>
              </div>
              <div className="font-pixel text-lg sm:text-2xl text-amber-300 break-words">
                {es?.dateText || 'FRI 20:00 · PYARENA'}
              </div>
              <div className="flex items-center justify-center gap-4 pt-2">
                <div className="flex items-center gap-2">
                  <PixelTeamJerseySvg
                    primary={pyArena.teamA.color}
                    secondary={pyArena.teamA.secondaryColor || '#ffffff'}
                    pattern={pyArena.teamA.pattern || 'solid'}
                    size={30}
                  />
                  <span className="text-sm font-bold text-white">{pyArena.teamA.name}</span>
                </div>
                <span className="font-pixel text-xs text-slate-400">VS</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">{pyArena.teamB.name}</span>
                  <PixelTeamJerseySvg
                    primary={pyArena.teamB.color}
                    secondary={pyArena.teamB.secondaryColor || '#1e293b'}
                    pattern={pyArena.teamB.pattern || 'solid'}
                    size={30}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full bg-[#0b1220] border-2 border-emerald-500/60 p-6 space-y-4">
              <div className="grid grid-cols-3 items-center gap-3">
                <div className="flex flex-col items-center gap-2">
                  <PixelTeamJerseySvg
                    primary={pyArena.teamA.color}
                    secondary={pyArena.teamA.secondaryColor || '#ffffff'}
                    pattern={pyArena.teamA.pattern || 'solid'}
                    size={42}
                  />
                  <span className="text-xs sm:text-sm font-bold text-white truncate max-w-full">
                    {pyArena.teamA.name}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className="font-mono-num text-3xl sm:text-4xl font-black text-white">
                    {pyArena.teamA.score} - {pyArena.teamB.score}
                  </div>
                  <div className="font-mono-num text-xs font-bold text-amber-300">
                    {pyArena.half === 1 ? t.firstHalf : t.secondHalf} · {formatHalfClock(pyArena.clockRemaining)}
                  </div>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <PixelTeamJerseySvg
                    primary={pyArena.teamB.color}
                    secondary={pyArena.teamB.secondaryColor || '#1e293b'}
                    pattern={pyArena.teamB.pattern || 'solid'}
                    size={42}
                  />
                  <span className="text-xs sm:text-sm font-bold text-white truncate max-w-full">
                    {pyArena.teamB.name}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {canEdit ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.click();
                onOpenControlScreens();
              }}
              className="mc-btn px-4 py-2 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{t.screenEditInCtrl}</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-400">
              {lang === 'ar'
                ? 'تُدار الشاشات من غرفة تحكم PyArena'
                : 'Screens are managed from the PyArena Control Room'}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              onClose();
            }}
            className="mc-btn-secondary px-4 py-2 text-xs font-bold text-slate-200 cursor-pointer"
          >
            {t.cancel}
          </button>
        </div>
      </div>
    </div>
  );
}

function LiveWorldScreenTile({
  containerRef,
  width,
  height,
  videoId,
  lang,
  onOpenModal,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
  width: number;
  height: number;
  videoId: string;
  lang: Language;
  onOpenModal: () => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [muted, setMuted] = useState(true);
  const origin = typeof window !== 'undefined' ? window.location.origin : undefined;
  const embedUrl = useMemo(
    () => buildSafeYouTubeEmbedUrl(videoId, origin, { muted: true }),
    [videoId, origin]
  );

  useEffect(() => {
    setMuted(true);
  }, [videoId]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.dataset.vis = '';
    el.dataset.lastPos = '';
    el.style.visibility = 'hidden';
  }, [containerRef]);

  if (!embedUrl) return null;

  const postCmd = (func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube.com');
    } catch {
      // ignore
    }
  };

  return (
    <div
      ref={containerRef}
      dir="ltr"
      style={{
        width: `${width}px`,
        height: `${height}px`,
        willChange: 'transform',
        backfaceVisibility: 'hidden',
        visibility: 'hidden',
      }}
      className="fixed left-0 top-0 z-10 bg-black border border-emerald-400/60 select-none"
    >
      {/* Controls sit along the top bezel outside the video frame so nothing covers the YouTube player */}
      <div className="absolute -top-6 end-0 flex items-center gap-1 z-20">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.click();
            if (muted) {
              postCmd('unMute');
              postCmd('setVolume', [100]);
              postCmd('playVideo');
              setMuted(false);
            } else {
              postCmd('mute');
              setMuted(true);
            }
          }}
          className="h-5 px-1.5 rounded bg-[#0b1322]/95 hover:bg-teal-600 border border-cyan-300/60 flex items-center justify-center text-white cursor-pointer"
          title={muted ? (lang === 'ar' ? 'تشغيل الصوت' : 'Unmute') : (lang === 'ar' ? 'كتم' : 'Mute')}
        >
          {muted ? <VolumeX className="w-3 h-3 text-sky-300" /> : <Volume2 className="w-3 h-3 text-teal-300" />}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.click();
            onOpenModal();
          }}
          className="h-5 px-1.5 rounded bg-[#0b1322]/95 hover:bg-teal-600 border border-cyan-300/60 flex items-center justify-center text-white cursor-pointer"
          title={lang === 'ar' ? 'تكبير' : 'Expand'}
        >
          <Maximize2 className="w-3 h-3" />
        </button>
      </div>
      <iframe
        ref={iframeRef}
        key={embedUrl}
        src={embedUrl}
        title="PyArena Live LED Screen"
        width={width}
        height={height}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        className="w-full h-full border-0 block"
      />
    </div>
  );
}

export function PyArenaWorldScreenVideos({
  lang,
  pyArena,
  cornerVisible,
  exteriorVisible,
  cornerElRef,
  exteriorElRef,
  onOpenScreen,
}: {
  lang: Language;
  pyArena: PyArenaState;
  cornerVisible: boolean;
  exteriorVisible: boolean;
  cornerElRef: React.RefObject<HTMLDivElement | null>;
  exteriorElRef: React.RefObject<HTMLDivElement | null>;
  onOpenScreen: (screen: 'corner' | 'exterior') => void;
}) {
  const cs = pyArena.cornerScreen;
  const es = pyArena.exteriorScreen;

  return (
    <>
      {cornerVisible && cs?.mode === 'youtube' && cs.youtubeVideoId && (
        <LiveWorldScreenTile
          containerRef={cornerElRef}
          width={288}
          height={162}
          videoId={cs.youtubeVideoId}
          lang={lang}
          onOpenModal={() => onOpenScreen('corner')}
        />
      )}
      {exteriorVisible && es?.mode === 'youtube' && es.youtubeVideoId && (
        <LiveWorldScreenTile
          containerRef={exteriorElRef}
          width={240}
          height={135}
          videoId={es.youtubeVideoId}
          lang={lang}
          onOpenModal={() => onOpenScreen('exterior')}
        />
      )}
    </>
  );
}
