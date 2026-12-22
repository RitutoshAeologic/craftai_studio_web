'use client';

import React from 'react';
import { useRouter } from 'next/navigation';

interface BackButtonProps {
  onClick?: () => void;
  ariaLabel?: string;
}

/**
 * Unified circular dark-glass Back button (§4.5 & §6.4):
 * Bold rounded-cap left arrow (18.56 × 15.18 proportion) inside a 44×44 circular button.
 */
export function BackButton({ onClick, ariaLabel = 'Back' }: BackButtonProps) {
  const router = useRouter();

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick ?? (() => router.back())}
      style={{
        width: '44px',
        height: '44px',
        minWidth: '44px',
        minHeight: '44px',
        flexShrink: 0,
        borderRadius: '9999px',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        background: 'linear-gradient(170deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.05) 100%)',
        color: '#FFFFFF',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        padding: 0,
      }}
    >
      <svg
        width="19"
        height="16"
        viewBox="0 0 19 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M17.28 8H1.72M1.72 8L8.15 1.57M1.72 8L8.15 14.43"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
