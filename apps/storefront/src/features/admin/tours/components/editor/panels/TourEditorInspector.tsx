'use client';

import { useMemo } from 'react';

import { Badge } from '@/components/ui/badge';
import type { ProductState } from '@/features/admin/tours/components/editor/tour-editor-config';

export interface TourReadinessCheck {
  label: string;
  pass: boolean;
}

export function getTourReadinessChecks(product: ProductState): TourReadinessCheck[] {
  return [
    { label: 'Title', pass: product.title.trim().length > 0 },
    {
      label: 'Pricing',
      pass: Number(product.basePrice) > 0 || Number(product.adultPrice) > 0,
    },
    { label: 'Cover image', pass: product.mainImage.trim().length > 0 },
    {
      label: 'Description',
      pass: product.shortDesc.trim().length > 0 || product.fullDesc.trim().length > 0,
    },
    { label: 'Itinerary', pass: product.itinerary.length > 0 },
    {
      label: 'Meeting details',
      pass:
        Boolean(product.meetingInfo?.pickupDetails?.trim()) ||
        (product.meetingInfo?.meetingPoints.length ?? 0) > 0,
    },
  ];
}

export interface TourEditorInspectorProps {
  featuredCount: number;
  product: ProductState;
}

export function TourEditorInspector({ featuredCount, product }: TourEditorInspectorProps) {
  const tourReadinessChecks = useMemo(() => getTourReadinessChecks(product), [product]);
  const passedTourChecks = tourReadinessChecks.filter((item) => item.pass).length;
  const tourReadinessScore = Math.round((passedTourChecks / tourReadinessChecks.length) * 100);

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">Launch snapshot</p>
            <p className="mt-1 text-xs text-slate-500">
              Critical storefront inputs for this tour draft.
            </p>
          </div>
          <Badge variant="secondary">{tourReadinessScore}% ready</Badge>
        </div>

        <div className="mt-4 space-y-3">
          {[
            ['Status', product.status || 'draft'],
            ['Category', product.category || 'Unassigned'],
            ['Featured tours', String(featuredCount)],
            ['Base price', Number(product.basePrice) > 0 ? String(product.basePrice) : 'Missing'],
            ['Gallery', `${product.gallery.filter(Boolean).length} images`],
            ['Itinerary', `${product.itinerary.length} stops`],
            ['Options', product.id ? 'Available' : 'Save first'],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-500">{label}</span>
              <span className="font-medium text-slate-900">{value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-semibold text-slate-900">Readiness checklist</p>
        <div className="mt-4 space-y-2">
          {tourReadinessChecks.map((check) => (
            <div
              key={check.label}
              className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                check.pass
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              <span>{check.label}</span>
              <span>{check.pass ? 'Ready' : 'Missing'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
