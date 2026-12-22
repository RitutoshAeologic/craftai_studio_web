'use client';

import React from 'react';
import { BackButton } from '@/components/ui/BackButton';

export default function PrivacyPolicyPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#0A0A0C', color: '#FFFFFF', padding: '32px 20px' }}>
      <div style={{ maxWidth: '760px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
          <BackButton />
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>Privacy Policy</h1>
        </div>
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '24px',
            padding: '28px',
            lineHeight: 1.7,
            color: '#D1D5DB',
            fontSize: '14px',
          }}
        >
          <p style={{ marginTop: 0 }}>
            CraftAI Studio respects your privacy. Reference photos uploaded for generation or remixing are automatically purged 30 seconds after generation dispatch, and abandoned uploads are cleared within 30 minutes.
          </p>
          <h2 style={{ color: '#FFFFFF', fontSize: '16px', marginTop: '20px' }}>Data We Store</h2>
          <p>
            We store your account credentials via Supabase Auth, your saved library creations, collections, and credit balance protected by Row-Level Security (RLS).
          </p>
          <h2 style={{ color: '#FFFFFF', fontSize: '16px', marginTop: '20px' }}>Account Deletion</h2>
          <p style={{ marginBottom: 0 }}>
            You may permanently delete your account and all associated creations at any time from your Profile settings.
          </p>
        </div>
      </div>
    </div>
  );
}
