'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw, Compass } from 'lucide-react';

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.warn('[App Error Boundary]', error?.message || error);
  }, [error]);

  return (
    <div
      style={{
        minHeight: '75dvh',
        background: '#000000',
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
          maxWidth: '460px',
          background: '#0E0E0E',
          border: '1px solid #1C1C1C',
          borderRadius: '24px',
          padding: '32px 24px',
          textAlign: 'center',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.7)',
        }}
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: 'rgba(248, 113, 113, 0.12)',
            border: '1px solid rgba(248, 113, 113, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            color: '#F87171',
          }}
        >
          <AlertTriangle size={26} />
        </div>

        <h1 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 700, color: '#FFFFFF' }}>
          Something went wrong
        </h1>
        <p style={{ margin: '0 0 22px', fontSize: '13.5px', lineHeight: 1.55, color: '#AAAAAA' }}>
          We ran into an unexpected issue loading this view. Try refreshing or head back to Explore.
        </p>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              height: '44px',
              padding: '0 22px',
              borderRadius: '9999px',
              border: 'none',
              background: 'linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)',
              color: '#000000',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
            }}
          >
            <RotateCcw size={15} />
            <span>Try Again</span>
          </button>

          <Link
            href="/explore"
            style={{
              height: '44px',
              padding: '0 20px',
              borderRadius: '9999px',
              border: '1px solid #1C1C1C',
              background: 'rgba(255, 255, 255, 0.06)',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 600,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
            }}
          >
            <Compass size={15} />
            <span>Go to Explore</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
