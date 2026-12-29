'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.warn('[Global Error Boundary]', error?.message || error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          background: '#000000',
          color: '#FFFFFF',
          fontFamily: 'Inter, system-ui, sans-serif',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '440px',
            background: '#0E0E0E',
            border: '1px solid #1C1C1C',
            borderRadius: '24px',
            padding: '32px 24px',
            textAlign: 'center',
          }}
        >
          <h1 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 700 }}>
            CraftAI Studio encountered an error
          </h1>
          <p style={{ margin: '0 0 22px', fontSize: '13.5px', lineHeight: 1.55, color: '#AAAAAA' }}>
            Please reload the page to restore your session.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              height: '44px',
              padding: '0 24px',
              borderRadius: '9999px',
              border: 'none',
              background: 'linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)',
              color: '#000000',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Reload App
          </button>
        </div>
      </body>
    </html>
  );
}
