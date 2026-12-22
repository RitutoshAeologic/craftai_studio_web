'use client';

import React from 'react';
import { BackButton } from '@/components/ui/BackButton';

export default function RefundPolicyPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#0A0A0C', color: '#FFFFFF', padding: '32px 20px' }}>
      <div style={{ maxWidth: '760px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
          <BackButton />
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>Refund Policy</h1>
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
            Purchased credit packs and subscription plans are non-refundable once credits have been consumed.
          </p>
          <h2 style={{ color: '#FFFFFF', fontSize: '16px', marginTop: '20px' }}>Failed Generations</h2>
          <p>
            If a generation or tool job fails due to a service error, deducted credits are automatically returned to your wallet balance.
          </p>
          <h2 style={{ color: '#FFFFFF', fontSize: '16px', marginTop: '20px' }}>Billing Support</h2>
          <p style={{ marginBottom: 0 }}>
            For duplicate charges or uncredited purchases, contact support with your transaction ID within 7 days.
          </p>
        </div>
      </div>
    </div>
  );
}
