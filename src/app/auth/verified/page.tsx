'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';

export default function EmailVerifiedPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0A0A0C',
        color: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '400px',
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '28px',
          padding: '36px 28px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '9999px',
            margin: '0 auto 16px',
            background: 'rgba(74, 222, 128, 0.14)',
            border: '1px solid rgba(74, 222, 128, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <CheckCircle2 size={28} color="#4ADE80" />
        </div>
        <h1 style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: 700 }}>
          Email Verified!
        </h1>
        <p style={{ margin: '0 0 24px', fontSize: '14px', lineHeight: 1.5, color: '#9CA3AF' }}>
          Your CraftAI Studio account is confirmed and ready. Sign in to start creating.
        </p>
        <Link
          href="/auth/login"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            height: '48px',
            borderRadius: '9999px',
            background: 'linear-gradient(90deg, #946DF0 0%, #E87DB3 54%, #F3B178 100%)',
            color: '#000000',
            fontSize: '15px',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Continue to Sign In
        </Link>
      </div>
    </div>
  );
}
