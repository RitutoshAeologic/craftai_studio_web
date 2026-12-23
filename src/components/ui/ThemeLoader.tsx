'use client';

import React from 'react';
import { useTheme } from '@/context/ThemeContext';

interface ThemeLoaderProps {
  label?: string;
  sublabel?: string;
  size?: 'sm' | 'md' | 'lg';
  overlay?: boolean;
}

export function ThemeLoader({
  label = 'Loading...',
  sublabel,
  size = 'md',
  overlay = false,
}: ThemeLoaderProps) {
  const { colors } = useTheme();
  const dim = size === 'sm' ? 22 : size === 'lg' ? 48 : 34;
  const stroke = size === 'sm' ? 2.5 : size === 'lg' ? 4 : 3;

  const content = (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: size === 'sm' ? '8px' : '12px',
        padding: overlay ? '20px 24px' : '28px 16px',
        borderRadius: overlay ? '18px' : undefined,
        background: overlay
          ? colors.isDark
            ? 'rgba(10, 10, 14, 0.86)'
            : 'rgba(255, 255, 255, 0.92)'
          : 'transparent',
        border: overlay ? `1px solid ${colors.border}` : 'none',
        backdropFilter: overlay ? 'blur(12px)' : undefined,
        textAlign: 'center',
      }}
    >
      <div
        style={{
          width: `${dim}px`,
          height: `${dim}px`,
          borderRadius: '50%',
          border: `${stroke}px solid ${colors.border}`,
          borderTopColor: colors.primary,
          borderRightColor: colors.cyan,
          boxShadow: `0 0 18px ${colors.primaryGlow}`,
          animation: 'craftaiThemeSpin 0.85s linear infinite',
          flexShrink: 0,
        }}
      />
      {label && (
        <div
          style={{
            fontSize: size === 'sm' ? '12px' : '13.5px',
            fontWeight: 600,
            color: colors.textPrimary,
          }}
        >
          {label}
        </div>
      )}
      {sublabel && (
        <div
          style={{
            fontSize: '12px',
            color: colors.textSecondary,
            maxWidth: '260px',
            lineHeight: 1.4,
          }}
        >
          {sublabel}
        </div>
      )}
      <style>{`
        @keyframes craftaiThemeSpin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );

  if (overlay) {
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 20,
          background: 'rgba(0, 0, 0, 0.52)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
        }}
      >
        {content}
      </div>
    );
  }

  return content;
}
