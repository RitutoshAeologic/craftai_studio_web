'use client';

import React from 'react';
import { LogOut } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';

interface SignOutConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Standardized Sign-Out confirmation modal (§4.5):
 * "Sign out?" + "You will need to sign in again to access your creations and credits."
 * with gradient Sign Out pill button and dark Cancel pill button.
 */
export function SignOutConfirmModal({
  open,
  onCancel,
  onConfirm,
}: SignOutConfirmModalProps) {
  const { t } = useLocale();
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign out confirmation"
      onClick={onCancel}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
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
            background: 'rgba(232, 125, 179, 0.14)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <LogOut size={20} color="#E87DB3" />
        </div>
        <h3
          style={{
            margin: '0 0 8px',
            fontSize: '18px',
            fontWeight: 700,
            color: '#FFFFFF',
          }}
        >
          {t('signOutTitle', 'Sign out?')}
        </h3>
        <p
          style={{
            margin: '0 0 22px',
            fontSize: '14px',
            lineHeight: 1.5,
            color: '#9CA3AF',
          }}
        >
          {t('signOutBody', 'You will need to sign in again to access your creations and credits.')}
        </p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={onCancel}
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
            onClick={onConfirm}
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
            {t('signOut', 'Sign Out')}
          </button>
        </div>
      </div>
    </div>
  );
}
