'use client';

import React from 'react';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}

const colors: Record<string, string> = {
  purple: 'rgba(89, 69, 174, 0.1)',
  blue: 'rgba(239, 68, 68, 0.1)',
  orange: 'rgba(249, 115, 22, 0.1)',
  green: 'rgba(34, 197, 94, 0.1)',
};

export default function StatCard({ icon, label, value, color }: StatCardProps) {
  return (
    <div style={{
      background: 'white', borderRadius: 20, padding: '1.5rem',
      border: '1px solid #eef2f6', display: 'flex', alignItems: 'center', gap: '1rem',
    }}>
      <div style={{
        width: 48, height: 48, borderRadius: 14,
        background: colors[color] || colors.purple,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: color === 'blue' ? '#ef4444' : color === 'orange' ? '#f97316' : color === 'green' ? '#22c55e' : 'var(--primary)',
      }}>{icon}</div>
      <div>
        <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>{label}</span>
        <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--secondary)', margin: 0 }}>{value}</h3>
      </div>
    </div>
  );
}
