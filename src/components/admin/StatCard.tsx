'use client';

import React from 'react';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  trendText?: string;
}

export default function StatCard({ icon, label, value, trendText = 'vs previous period' }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div className="stat-content">
        <span>{label}</span>
        <h3>{value}</h3>
        <div className="stat-trend" aria-label={`${label} trend`}>
          <span className="stat-trend-dot" />
          <span>{trendText}</span>
        </div>
      </div>
    </div>
  );
}
