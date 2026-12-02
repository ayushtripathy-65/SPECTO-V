import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--surface-1)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        textAlign: 'center',
      }}
    >
      <ShieldCheck size={28} style={{ color: 'var(--accent)', marginBottom: 12 }} />
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: 4 }}>
        404 · ROUTE NOT FOUND
      </div>
      <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 8px' }}>
        This page doesn&apos;t exist
      </h1>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 20px', maxWidth: 380 }}>
        No data was collected or transmitted. Return to the home page or open your dashboard.
      </p>
      <Link
        to="/"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '9px 16px',
          fontSize: '13px',
          fontWeight: 600,
          color: 'var(--text-inverse)',
          background: 'var(--accent)',
          borderRadius: 'var(--r-md)',
          textDecoration: 'none',
        }}
      >
        <ArrowLeft size={14} />
        Back to home
      </Link>
    </div>
  );
};
