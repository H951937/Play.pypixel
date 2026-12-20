import React, { useEffect, useRef } from 'react';
import {
  CHEER_FLAG_BY_ID,
  DEFAULT_CHEER_FLAG_ID,
  drawCheerFlagToCanvas,
} from '../engine/cheerFlags';
import type { CheerFlagId } from '../types/game';

interface PixelFlagBadgeProps {
  flagId: CheerFlagId;
  width?: number;
  height?: number;
  className?: string;
}

export function PixelFlagBadge({
  flagId,
  width = 36,
  height = 23,
  className = '',
}: PixelFlagBadgeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    drawCheerFlagToCanvas(ctx, flagId, cvs.width, cvs.height);
  }, [flagId]);

  return (
    <canvas
      ref={canvasRef}
      width={28}
      height={18}
      style={{ width, height, imageRendering: 'pixelated' }}
      className={`shrink-0 block ${className}`}
      aria-hidden="true"
    />
  );
}

interface PixelScarfBadgeProps {
  flagId: CheerFlagId;
  width?: number;
  height?: number;
  className?: string;
}

export function PixelScarfBadge({
  flagId,
  width = 38,
  height = 14,
  className = '',
}: PixelScarfBadgeProps) {
  const cols = CHEER_FLAG_BY_ID[flagId]?.scarfColors ?? CHEER_FLAG_BY_ID[DEFAULT_CHEER_FLAG_ID].scarfColors;
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 19 7"
      shapeRendering="crispEdges"
      className={`shrink-0 block ${className}`}
      aria-hidden="true"
    >
      {/* Left & right tassels */}
      <rect x="0" y="1" width="2" height="1" fill="#f8fafc" />
      <rect x="0" y="3" width="2" height="1" fill={cols[2]} />
      <rect x="0" y="5" width="2" height="1" fill="#f8fafc" />
      <rect x="17" y="1" width="2" height="1" fill="#f8fafc" />
      <rect x="17" y="3" width="2" height="1" fill={cols[2]} />
      <rect x="17" y="5" width="2" height="1" fill="#f8fafc" />
      {/* Scarf pixel outline */}
      <rect x="2" y="1" width="15" height="5" fill="#090b10" />
      {/* Striped team bands */}
      <rect x="3" y="2" width="3" height="3" fill={cols[0]} />
      <rect x="6" y="2" width="2" height="3" fill={cols[1]} />
      <rect x="8" y="2" width="3" height="3" fill={cols[2]} />
      <rect x="11" y="2" width="2" height="3" fill={cols[1]} />
      <rect x="13" y="2" width="3" height="3" fill={cols[0]} />
    </svg>
  );
}
