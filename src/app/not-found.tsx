import Link from 'next/link';
import { Compass, Sparkles } from 'lucide-react';

export default function NotFound() {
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
          padding: '36px 24px',
          textAlign: 'center',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.7)',
        }}
      >
        <div
          style={{
            fontSize: '42px',
            fontWeight: 800,
            background: 'linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '8px',
          }}
        >
          404
        </div>
        <h1 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 700, color: '#FFFFFF' }}>
          Page not found
        </h1>
        <p style={{ margin: '0 0 24px', fontSize: '13.5px', lineHeight: 1.55, color: '#AAAAAA' }}>
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
        </p>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link
            href="/explore"
            style={{
              height: '44px',
              padding: '0 22px',
              borderRadius: '9999px',
              background: 'linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)',
              color: '#000000',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
            }}
          >
            <Compass size={15} />
            <span>Explore Gallery</span>
          </Link>

          <Link
            href="/studio"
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
            <Sparkles size={15} />
            <span>Open Studio</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
