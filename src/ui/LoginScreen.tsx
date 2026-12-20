import React, { useEffect, useRef, useState } from 'react';
import { Globe, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { drawCharacter, drawPixelBall } from '../render/pixelRenderer';

interface Props {
  lang: Language;
  muted: boolean;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onLogin: (username: string, password: string) => Promise<void>;
  onRegister: (username: string, password: string) => Promise<void>;
  onGuest: () => Promise<void>;
  errorMsg: string | null;
}

export function LoginScreen({
  lang,
  muted,
  onToggleLang,
  onToggleMute,
  onLogin,
  onRegister,
  onGuest,
  errorMsg,
}: Props) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live atmospheric top-down pixel stadium camera pan backdrop
  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const drawBackdrop = (now: number) => {
      const canvas = bgCanvasRef.current;
      if (canvas) {
        const targetW = window.innerWidth;
        const targetH = window.innerHeight;
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const w = canvas.width;
        const h = canvas.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          const tSec = (now - start) * 0.001;
          const panX = Math.sin(tSec * 0.25) * 80;
          const panY = Math.cos(tSec * 0.18) * 45;

          ctx.fillStyle = '#1b2b1a';
          ctx.fillRect(0, 0, w, h);

          ctx.save();
          ctx.translate(Math.round(w / 2 - 480 + panX), Math.round(h / 2 - 300 + panY));

          // Grass stripes
          const pw = 960;
          const ph = 600;
          for (let sx = 0; sx < pw; sx += 64) {
            ctx.fillStyle = (sx / 64) % 2 === 0 ? '#3b7d32' : '#458d3b';
            ctx.fillRect(sx, 0, 64, ph);
          }

          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 3;
          ctx.strokeRect(0, 0, pw, ph);
          ctx.beginPath();
          ctx.moveTo(pw / 2, 0);
          ctx.lineTo(pw / 2, ph);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(pw / 2, ph / 2, 84, 0, Math.PI * 2);
          ctx.stroke();

          // Animated pixel-art demo players & pixel ball
          const bx = pw / 2 + Math.sin(tSec * 1.4) * 190;
          const by = ph / 2 + Math.cos(tSec * 1.1) * 110;
          drawCharacter(ctx, bx - 60, by - 25, 0.2, '#ef4444', '#dfb48c', 10, 'Red_10', {
            hairStyle: 'spiky',
            hairColor: '#141418',
          });
          drawCharacter(ctx, bx + 75, by + 35, Math.PI, '#3b82f6', '#ffffff', 7, 'Blue_7', {
            hairStyle: 'curly',
            hairColor: '#eab308',
          });
          drawCharacter(ctx, pw * 0.22, ph * 0.45, 0, '#ef4444', '#a1663c', 1, 'Keeper_1', {
            hairStyle: 'short',
            hairColor: '#4a2c18',
          });
          drawPixelBall(ctx, bx, by, 12, tSec * 3.5, 0);

          // Pixel turf grass flecks
          ctx.fillStyle = '#5da84b';
          for (let gx = 16; gx < pw; gx += 48) {
            for (let gy = 16; gy < ph; gy += 48) {
              ctx.fillRect(gx, gy, 4, 2);
              ctx.fillRect(gx + 2, gy - 2, 2, 2);
            }
          }

          ctx.restore();

          // Contrast scrim for crisp foreground card legibility
          ctx.fillStyle = 'rgba(10, 15, 22, 0.56)';
          ctx.fillRect(0, 0, w, h);
        }
      }
      rafId = requestAnimationFrame(drawBackdrop);
    };

    rafId = requestAnimationFrame(drawBackdrop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleSubmit = async (mode: 'login' | 'register') => {
    soundEngine.unlock();
    soundEngine.click();
    setBusy(true);
    try {
      if (mode === 'login') await onLogin(username, password);
      else await onRegister(username, password);
    } finally {
      setBusy(false);
    }
  };

  const handleGuest = async () => {
    soundEngine.unlock();
    soundEngine.click();
    setBusy(true);
    try {
      await onGuest();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="relative w-full h-[100dvh] overflow-hidden flex flex-col justify-between p-4 sm:p-6">
      <canvas ref={bgCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Top utility row */}
      <div className="relative z-10 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            onToggleMute();
          }}
          className="mc-btn-secondary px-3 py-2 text-xs font-bold text-slate-100 flex items-center gap-1.5 cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span className="whitespace-nowrap">{muted ? t.soundOff : t.soundOn}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            onToggleLang();
          }}
          className="mc-btn-secondary px-3 py-2 text-xs font-bold text-slate-100 flex items-center gap-1.5 cursor-pointer"
        >
          <Globe className="w-4 h-4" />
          <span className="whitespace-nowrap">{lang === 'en' ? 'العربية' : 'English'}</span>
        </button>
      </div>

      {/* Center Hero Title Lockup + Auth Panel */}
      <div className="relative z-10 flex flex-col items-center justify-center my-auto w-full max-w-md mx-auto">
        {/* Bespoke Pixel SVG Title Lockup */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center gap-3 mb-2">
            <svg width="40" height="40" viewBox="0 0 16 16" shapeRendering="crispEdges" className="shrink-0">
              <rect x="0" y="0" width="16" height="16" fill="#0b0f17" />
              <rect x="1" y="1" width="14" height="14" fill="#3f8435" />
              <rect x="6" y="2" width="4" height="1" fill="#0b0f17" />
              <rect x="5" y="3" width="6" height="4" fill="#0b0f17" />
              <rect x="6" y="3" width="4" height="3" fill="#dfb48c" />
              <rect x="7" y="4" width="1" height="1" fill="#0b0f17" />
              <rect x="9" y="4" width="1" height="1" fill="#0b0f17" />
              <rect x="5" y="7" width="6" height="2" fill="#0b0f17" />
              <rect x="4" y="9" width="8" height="4" fill="#0b0f17" />
              <rect x="6" y="8" width="4" height="2" fill="#facc15" />
              <rect x="5" y="10" width="6" height="2" fill="#facc15" />
            </svg>
            <h1 className="font-pixel text-3xl sm:text-4xl tracking-wider text-amber-300 drop-shadow-[0_3px_0_#0b0e13]">
              {t.brand}
            </h1>
          </div>
          <p className="text-sm text-slate-200 font-semibold">{t.tagline}</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit('login');
          }}
          className="mc-panel w-full p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">{t.username}</label>
            <input
              type="text"
              value={username}
              maxLength={16}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#10141c] border-2 border-[#363e4d] text-slate-100 text-sm focus:outline-none focus:border-amber-400"
              placeholder="PixelStriker"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">{t.password}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#10141c] border-2 border-[#363e4d] text-slate-100 text-sm focus:outline-none focus:border-amber-400"
              placeholder="••••••"
            />
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-red-400 bg-red-950/60 border border-red-800 px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="mc-btn py-2.5 px-4 text-sm font-bold text-white cursor-pointer whitespace-nowrap"
            >
              {t.login}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSubmit('register')}
              className="mc-btn-gold py-2.5 px-4 text-sm font-bold text-slate-950 cursor-pointer whitespace-nowrap"
            >
              {t.createAccount}
            </button>
          </div>

          <div className="pt-2 border-t border-slate-700/70">
            <button
              type="button"
              disabled={busy}
              onClick={handleGuest}
              className="mc-btn-secondary w-full py-2.5 px-4 text-sm font-bold text-slate-100 cursor-pointer whitespace-nowrap"
            >
              {t.playAsGuest}
            </button>
          </div>
        </form>
      </div>

      {/* Single Flat Control-Hint Line */}
      <div className="relative z-10 text-center text-xs text-slate-300 font-medium">
        {t.controlsHint}
      </div>
    </div>
  );
}
