'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { useUser } from '@/context/UserContext';
import { useLocale } from '@/context/LocaleContext';

interface GuestAuthGateModalProps {
  open: boolean;
  actionLabel?: string;
  onClose: () => void;
}

export function GuestAuthGateModal({
  open,
  actionLabel = 'continue',
  onClose,
}: GuestAuthGateModalProps) {
  const router = useRouter();
  const { t } = useLocale();
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in required"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        backgroundColor: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '380px',
          backgroundColor: '#16161A',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '24px',
          padding: '28px 24px 24px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '9999px',
            margin: '0 auto 14px',
            background: 'linear-gradient(135deg, rgba(148,109,240,0.22), rgba(232,125,179,0.22))',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Lock size={20} color="#E87DB3" />
        </div>
        <h3
          style={{
            margin: '0 0 8px',
            fontSize: '18px',
            fontWeight: 700,
            color: '#FFFFFF',
          }}
        >
          Sign in required
        </h3>
        <p
          style={{
            margin: '0 0 22px',
            fontSize: '14px',
            lineHeight: 1.5,
            color: '#9CA3AF',
          }}
        >
          Sign in to {actionLabel} and sync your creations, likes, and credits across devices.
        </p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              flex: 1,
              height: '44px',
              borderRadius: '9999px',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              backgroundColor: 'rgba(255, 255, 255, 0.06)',
              color: '#FFFFFF',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {t('cancel', 'Cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              router.push('/auth/login');
            }}
            style={{
              flex: 1,
              height: '44px',
              borderRadius: '9999px',
              border: 'none',
              background: 'linear-gradient(90deg, #946DF0 0%, #E87DB3 54%, #F3B178 100%)',
              color: '#000000',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {t('signIn', 'Sign In')}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Hook for gating guest actions (Like, Save, Generate/Remix, Publish, Profile).
 */
export function useGuestAuthGate() {
  const { user } = useUser();
  const [gateOpen, setGateOpen] = useState(false);
  const [actionLabel, setActionLabel] = useState('continue');

  const requireAuth = useCallback(
    (label = 'continue'): boolean => {
      if (user) return true;
      setActionLabel(label);
      setGateOpen(true);
      return false;
    },
    [user]
  );

  const closeGate = useCallback(() => setGateOpen(false), []);

  return {
    isAuthenticated: Boolean(user),
    gateOpen,
    actionLabel,
    requireAuth,
    closeGate,
  };
}
