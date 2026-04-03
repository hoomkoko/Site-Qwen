'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  trendText?: string;
}

export default function StatCard({
  icon,
  label,
  value,
  trendText = 'vs previous period',
}: StatCardProps) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="flex items-start gap-3 pt-5">
        <div className="bg-teal-wash text-teal flex size-10 shrink-0 items-center justify-center rounded-lg [&>svg]:size-5">
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            {label}
          </span>
          <h3 className="mt-0.5 text-2xl font-bold tabular-nums">{value}</h3>
          <div
            className="text-muted-foreground mt-1 flex items-center gap-1.5 text-xs"
            aria-label={`${label} trend`}
          >
            <span className="bg-teal size-1.5 rounded-full" />
            <span>{trendText}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
