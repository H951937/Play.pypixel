import { useEffect, useRef } from 'react';
import { drawCharacter } from '../render/pixelRenderer';
import { HairStyleId, HatId, KitId } from '../types/game';

interface Props {
  color: string;
  kit: KitId;
  hat: HatId;
  skinColor: string;
  hairStyle: HairStyleId;
  hairColor: string;
  number: number;
  name: string;
}

export function CharacterPreviewCanvas({
  color,
  kit,
  hat,
  skinColor,
  hairStyle,
  hairColor,
  number,
  name,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = canvasEl.width;
    bgCanvas.height = canvasEl.height;
    const bgCtx = bgCanvas.getContext('2d');
    if (bgCtx) {
      bgCtx.imageSmoothingEnabled = false;
      for (let x = 0; x < bgCanvas.width; x += 24) {
        for (let y = 0; y < bgCanvas.height; y += 24) {
          const alt = ((x / 24 + y / 24) & 1) === 0;
          bgCtx.fillStyle = alt ? '#3f8435' : '#49933d';
          bgCtx.fillRect(x, y, 24, 24);
          if ((x + y * 3) % 48 === 0) {
            bgCtx.fillStyle = '#5da84b';
            bgCtx.fillRect(x + 6, y + 8, 2, 4);
            bgCtx.fillRect(x + 8, y + 10, 2, 2);
          }
        }
      }
      bgCtx.fillStyle = 'rgba(255,255,255,0.65)';
      const r = 22;
      let px = r;
      let py = 0;
      let err = 1 - px;
      const cx = bgCanvas.width / 2;
      const cy = bgCanvas.height / 2 + 8;
      while (px >= py) {
        for (const [dx, dy] of [
          [px, py],
          [py, px],
          [-py, px],
          [-px, py],
          [-px, -py],
          [-py, -px],
          [py, -px],
          [px, -py],
        ]) {
          bgCtx.fillRect(Math.round(cx + dx * 2), Math.round(cy + dy * 2), 2, 2);
        }
        py++;
        if (err < 0) err += 2 * py + 1;
        else {
          px--;
          err += 2 * (py - px + 1);
        }
      }
    }

    const renderFrame = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(bgCanvas, 0, 0);

          const angle = Math.sin((now - start) * 0.0018) * 0.6 + Math.PI / 2;
          drawCharacter(
            ctx,
            canvas.width / 2,
            canvas.height / 2 + 12,
            angle,
            color,
            skinColor || '#dfb48c',
            number,
            name || 'Player',
            {
              scale: 1.55,
              isHuman: true,
              kit,
              hat,
              hairStyle,
              hairColor,
            }
          );
        }
      }
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [color, kit, hat, skinColor, hairStyle, hairColor, number, name]);

  return (
    <canvas
      ref={canvasRef}
      width={200}
      height={160}
      className="w-full max-w-[200px] h-[160px] border-2 border-[#0b0e13] mx-auto"
    />
  );
}
