'use client';

import React from 'react';

export const BRAND_GRADIENT =
  'var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))';

interface BrandButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  fullWidth?: boolean;
  pill?: boolean;
}

/**
 * Reusable CraftAI brand-gradient CTA button (web equivalent of mobile's BrandPill).
 * Uses the signature violet -> pink -> peach gradient with crisp black text.
 */
export default function BrandButton({
  children,
  fullWidth = false,
  pill = true,
  disabled,
  style,
  ...props
}: BrandButtonProps) {
  return (
    <button
      disabled={disabled}
      style={{
        width: fullWidth ? '100%' : undefined,
        minHeight: '42px',
        padding: '0 18px',
        borderRadius: pill ? '38px' : '12px',
        border: 'none',
        background: disabled ? 'rgba(140, 140, 140, 0.25)' : BRAND_GRADIENT,
        color: disabled ? 'var(--text-muted, #AAAAAA)' : '#000000',
        fontWeight: 600,
        fontSize: '13px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        transition: 'opacity 0.15s ease, transform 0.15s ease',
        ...style,
      }}
      {...props}
    >
      {children}
    </button>
  );
}
