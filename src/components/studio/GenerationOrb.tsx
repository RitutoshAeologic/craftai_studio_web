'use client';

import React from 'react';

interface GenerationOrbProps {
  progressPercent?: number;
  message?: string;
}

const ORB_CHIPS = [
  { label: 'Character', top: '10%', right: '10%', delay: '0s' },
  { label: 'Scene', top: '38%', left: '4%', delay: '0.4s' },
  { label: 'Lighting', top: '52%', right: '4%', delay: '0.8s' },
  { label: 'Environment', bottom: '18%', left: '10%', delay: '1.2s' },
  { label: 'Style', bottom: '6%', right: '16%', delay: '1.6s' },
] as const;

/**
 * Glowing concentric Generation Orb matching Mobile ResultScreen design.
 */
export function GenerationOrb({ progressPercent, message }: GenerationOrbProps) {
  return (
    <div className="relative flex flex-col items-center justify-center w-full max-w-[460px] py-8 px-4 select-none z-20">
      <div className="relative w-64 h-64 flex items-center justify-center">
        {/* Outer ambient aurora glow */}
        <div
          className="absolute inset-0 rounded-full blur-3xl opacity-55 animate-pulse"
          style={{
            background:
              'radial-gradient(circle, rgba(148,109,240,0.65) 0%, rgba(232,125,179,0.45) 45%, rgba(45,212,191,0.25) 80%, transparent 100%)',
          }}
        />
        {/* Outer ring */}
        <div
          className="absolute w-52 h-52 rounded-full animate-pulse"
          style={{
            background: 'rgba(148, 109, 240, 0.16)',
            border: '1px solid rgba(255,255,255,0.12)',
          }}
        />
        {/* Middle ring */}
        <div
          className="absolute w-40 h-40 rounded-full"
          style={{
            background: 'rgba(168, 85, 247, 0.24)',
            border: '1px solid rgba(255,255,255,0.16)',
          }}
        />
        {/* Core glowing orb */}
        <div
          className="relative w-28 h-28 rounded-full flex items-center justify-center shadow-2xl"
          style={{
            background:
              'radial-gradient(circle at 35% 30%, #C084FC 0%, #946DF0 45%, #E87DB3 100%)',
            boxShadow: '0 0 48px rgba(148, 109, 240, 0.65)',
          }}
        >
          {typeof progressPercent === 'number' && progressPercent > 0 ? (
            <span className="text-xl font-extrabold text-white drop-shadow">
              {progressPercent}%
            </span>
          ) : null}
        </div>

        {/* Floating glass stage chips */}
        {ORB_CHIPS.map((chip) => (
          <span
            key={chip.label}
            className="absolute px-3 py-1 rounded-full text-[11px] font-medium text-white/90 backdrop-blur-md animate-pulse"
            style={{
              ...('top' in chip ? { top: chip.top } : {}),
              ...('bottom' in chip ? { bottom: chip.bottom } : {}),
              ...('left' in chip ? { left: chip.left } : {}),
              ...('right' in chip ? { right: chip.right } : {}),
              animationDelay: chip.delay,
              background: 'rgba(255, 255, 255, 0.12)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
            }}
          >
            {chip.label}
          </span>
        ))}
      </div>

      <p className="mt-4 text-sm font-semibold text-white">
        {message || 'Creating your artwork...'}
      </p>
      <p className="mt-1 text-xs text-white/55 text-center">
        You can browse other tabs — it keeps generating and saves to your Library.
      </p>
    </div>
  );
}
