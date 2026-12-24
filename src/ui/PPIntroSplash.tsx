import { useEffect, useState } from 'react';

export function PPIntroSplash({ onDone }: { onDone: () => void }) {
  const [fading, setFading] = useState(false);
  const [canSkip, setCanSkip] = useState(false);

  useEffect(() => {
    const skipTimer = window.setTimeout(() => setCanSkip(true), 450);
    const fadeTimer = window.setTimeout(() => setFading(true), 2400);
    const doneTimer = window.setTimeout(() => onDone(), 2950);
    return () => {
      window.clearTimeout(skipTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  const skip = () => {
    if (fading || !canSkip) return;
    setFading(true);
    window.setTimeout(() => onDone(), 220);
  };

  return (
    <button
      type="button"
      onClick={skip}
      aria-label="PP Intro"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#060b14] overflow-hidden cursor-pointer select-none border-0 p-0 transition-opacity duration-500 ease-out ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Cool radial stadium night halo (pure CSS, zero blur filter) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(20, 184, 166, 0.22) 0%, rgba(14, 165, 233, 0.08) 32%, rgba(6, 11, 20, 0) 68%)',
        }}
      />

      {/* Crisp geometric pitch center ring */}
      <div
        aria-hidden="true"
        className="pp-intro-ring absolute w-52 h-52 sm:w-72 sm:h-72 rounded-full border-2 border-cyan-300/25 pointer-events-none"
      />

      {/* Main PP Emblem */}
      <div className="relative flex flex-col items-center gap-4">
        <div className="pp-intro-badge relative flex items-center justify-center w-48 h-36 sm:w-60 sm:h-44 rounded-3xl bg-gradient-to-br from-[#0f1f38] via-[#0b1527] to-[#07101f] border-2 border-cyan-300/50 shadow-[0_0_52px_rgba(34,211,238,0.28),inset_0_2px_0_rgba(255,255,255,0.2)] overflow-hidden">
          {/* Diagonal shimmer sweep */}
          <div
            aria-hidden="true"
            className="pp-intro-sweep absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent pointer-events-none"
          />

          {/* Bold Two-Letter Wide Stadium "PP" */}
          <div dir="ltr" className="relative flex items-center justify-center gap-1 sm:gap-2 px-4">
            <span className="pp-intro-p1 font-pixel text-5xl sm:text-6xl font-black leading-none text-transparent bg-clip-text bg-gradient-to-b from-cyan-200 via-teal-300 to-cyan-500 drop-shadow-[0_5px_0_rgba(3,105,161,0.75)]">
              P
            </span>
            <span className="pp-intro-p2 font-pixel text-5xl sm:text-6xl font-black leading-none text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-cyan-200 to-teal-400 drop-shadow-[0_5px_0_rgba(13,148,136,0.75)]">
              P
            </span>
          </div>
        </div>

        {/* Minimal glowing accent bar */}
        <div className="w-28 sm:w-36 h-1 rounded-full bg-slate-800/90 overflow-hidden">
          <div className="pp-intro-bar h-full rounded-full bg-gradient-to-r from-teal-400 via-cyan-300 to-amber-300" />
        </div>
      </div>
    </button>
  );
}
