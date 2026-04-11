'use client';

import Link from 'next/link';
import { type ColumnDef } from '@tanstack/react-table';
import { Copy, Eye, Trash2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import {
  mergeTourColumnVisibility,
  statusTone,
  type TourColumnVisibility,
} from '@/features/admin/tours/components/tours-page-utils';
import { type AdminTourRecord } from '@/lib/api-client';

export function createTourTableColumns({
  allSelectedOnPage,
  formatPrice,
  onCloneTour,
  onDeleteTour,
  onSelectAllOnPage,
  onToggleTourSelection,
  selectedIds,
}: {
  allSelectedOnPage: boolean;
  formatPrice: (value: number) => string;
  onCloneTour: (id: string) => void;
  onDeleteTour: (tour: AdminTourRecord) => void;
  onSelectAllOnPage: (checked: boolean) => void;
  onToggleTourSelection: (id: string, checked: boolean) => void;
  selectedIds: string[];
}): ColumnDef<AdminTourRecord>[] {
  return [
    {
      id: 'select',
      header: () => (
        <Checkbox
          checked={allSelectedOnPage}
          onCheckedChange={(value) => onSelectAllOnPage(Boolean(value))}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={selectedIds.includes(row.original.id)}
          onCheckedChange={(value) => onToggleTourSelection(row.original.id, Boolean(value))}
        />
      ),
    },
    {
      id: 'tour',
      header: 'Tour',
      accessorKey: 'title',
      cell: ({ row }) => (
        <div className="flex min-w-[16rem] flex-col gap-1">
          <span className="font-semibold text-slate-900">{row.original.title}</span>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{row.original.category?.name || 'No category'}</span>
            <span>-</span>
            <span>{row.original.location?.name || 'No location'}</span>
            {row.original.slug ? (
              <>
                <span>-</span>
                <span className="truncate">/{row.original.slug}</span>
              </>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      accessorKey: 'status',
      cell: ({ row }) => (
        <div className="flex flex-col gap-2">
          <Badge className={statusTone(row.original.status)} variant="outline">
            {row.original.status || 'draft'}
          </Badge>
          {row.original.isFeatured ? <Badge variant="secondary">Featured</Badge> : null}
        </div>
      ),
    },
    {
      header: 'Pricing',
      id: 'pricing',
      cell: ({ row }) => (
        <div className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-900">
            {formatPrice(
              row.original.basePrice ??
                row.original.price ??
                row.original.adultPrice ??
                row.original.otaPrice ??
                0
            )}
          </span>
          <span className="text-slate-500">{row.original.pricingType || 'No pricing type'}</span>
        </div>
      ),
    },
    {
      header: 'Reviews',
      id: 'reviews',
      cell: ({ row }) => (
        <div className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-900">{row.original.rating ?? 0}/5</span>
          <span className="text-slate-500">{row.original._count?.reviews ?? 0} reviews</span>
        </div>
      ),
    },
    {
      header: 'Completeness',
      id: 'completeness',
      cell: ({ row }) => (
        <div className="min-w-[11rem] space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-900">
              {row.original.completeness?.score ?? 0}%
            </span>
            <span className="text-slate-500">
              {row.original.completeness?.issues.length ?? 0} issues
            </span>
          </div>
          <Progress value={row.original.completeness?.score ?? 0} className="h-2" />
          <p className="line-clamp-2 text-xs text-slate-500">
            {row.original.completeness?.issues.join(', ') || 'Ready for publishing'}
          </p>
        </div>
      ),
    },
    {
      id: 'updated',
      header: 'Updated',
      accessorKey: 'updatedAt',
      cell: ({ row }) => (
        <span className="text-sm text-slate-500">
          {row.original.updatedAt ? new Date(row.original.updatedAt).toLocaleString() : 'N/A'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" asChild>
            <Link href={adminRoutes.tour(row.original.id)}>
              <Eye data-icon="inline-start" />
              Edit
            </Link>
          </Button>
          <Button size="sm" variant="outline" asChild>
            <Link href={adminRoutes.tourOptions(row.original.id)}>Options</Link>
          </Button>
          <Button size="sm" variant="outline" onClick={() => onCloneTour(row.original.id)}>
            <Copy data-icon="inline-start" />
            Clone
          </Button>
          <Button size="sm" variant="outline" onClick={() => onDeleteTour(row.original)}>
            <Trash2 data-icon="inline-start" />
            Delete
          </Button>
        </div>
      ),
    },
  ];
}

export function getVisibleTourColumns(
  columns: ColumnDef<AdminTourRecord>[],
  columnVisibility: TourColumnVisibility
) {
  const mergedVisibility = mergeTourColumnVisibility(columnVisibility);

  return columns.filter((column) => {
    const key =
      ('id' in column && column.id) ||
      ('accessorKey' in column && typeof column.accessorKey === 'string'
        ? column.accessorKey
        : undefined);

    if (!key) {
      return true;
    }

    return mergedVisibility[key] !== false;
  });
}
