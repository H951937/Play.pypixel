import React from 'react';
import { EMOTE_BY_ID } from '../engine/emotes';
import type { EmoteId } from '../types/game';

interface PixelEmoteIconProps {
  emoteId: EmoteId;
  size?: number;
  className?: string;
}

export function PixelEmoteIcon({ emoteId, size = 24, className = '' }: PixelEmoteIconProps) {
  const def = EMOTE_BY_ID[emoteId];
  if (!def) return null;

  const rects: React.ReactElement[] = [];
  for (let row = 0; row < def.bitmap.length; row++) {
    const line = def.bitmap[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === '.') continue;
      const fill = ch === '1' ? def.color : ch === '2' ? def.accentColor : '#090b10';
      rects.push(<rect key={`${row}-${col}`} x={col} y={row} width={1} height={1} fill={fill} />);
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {rects}
    </svg>
  );
}
