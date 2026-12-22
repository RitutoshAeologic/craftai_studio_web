'use client';

import React from 'react';
import { BackButton } from '@/components/ui/BackButton';

export default function TermsOfServicePage() {
  return (
    <div style={{ minHeight: '100vh', background: '#0A0A0C', color: '#FFFFFF', padding: '32px 20px' }}>
      <div style={{ maxWidth: '760px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
          <BackButton />
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>Terms of Service</h1>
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
            By using CraftAI Studio, you agree to generate and publish content responsibly and only upload reference images you have rights to use.
          </p>
          <h2 style={{ color: '#FFFFFF', fontSize: '16px', marginTop: '20px' }}>Credits &amp; Usage</h2>
          <p>
            AI generations and Creative Tools consume credits as displayed before dispatch. Failed generations are automatically refunded to your wallet.
          </p>
          <h2 style={{ color: '#FFFFFF', fontSize: '16px', marginTop: '20px' }}>Community Explore</h2>
          <p style={{ marginBottom: 0 }}>
            Creations you publish to Explore become visible to other users and may be remixed in accordance with platform royalty rules.
          </p>
        </div>
      </div>
    </div>
  );
}
