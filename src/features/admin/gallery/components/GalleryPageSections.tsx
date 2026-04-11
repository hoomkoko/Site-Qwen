'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { Dispatch, SetStateAction } from 'react';
import { ExternalLink, FileImage, LayoutTemplate, Sparkles, Trash2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AdminBulkActionsBar,
  AdminEntityDrawer,
  AdminFiltersBar,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import type {
  GalleryUploadDateFilter,
  MediaDraft,
} from '@/features/admin/gallery/components/gallery-page-utils';
import { formatDate, getAspectLabel } from '@/features/admin/gallery/components/gallery-page-utils';
import type { ApiGalleryImage } from '@/lib/api-client';

type GalleryFiltersState = {
  alt: string;
  aspect: string;
  category: string;
  status: string;
  uploadDate: string;
  usage: string;
};

export function GalleryStatsSection({
  images,
  usageMap,
}: {
  images: ApiGalleryImage[];
  usageMap: Map<string, string[]>;
}) {
  return (
    <AdminStatsStrip
      items={[
        {
          label: 'Unused assets',
          value: images.filter((image) => (usageMap.get(image.url) ?? []).length === 0).length,
          icon: FileImage,
          hint: 'Candidates for cleanup or repurposing',
        },
        {
          label: 'Missing alt text',
          value: images.filter((image) => !image.alt?.trim()).length,
          icon: Sparkles,
          hint: 'Assets that still need accessibility metadata',
        },
        {
          label: 'Archived assets',
          value: images.filter((image) => image.isDeleted).length,
          icon: Trash2,
          hint: 'Assets kept in archive and ready to restore',
        },
        {
          label: 'Homepage referenced',
          value: images.filter((image) =>
            (usageMap.get(image.url) ?? []).some((label) => label.startsWith('Homepage'))
          ).length,
          icon: LayoutTemplate,
          hint: 'Assets currently serving homepage modules',
        },
      ]}
      className="xl:grid-cols-4 2xl:grid-cols-4"
    />
  );
}

export function GalleryFiltersSection({
  categoryOptions,
  filters,
  onSetAspect,
  onSetCategory,
  onSetStatus,
  onSetUploadDate,
  onSetUsage,
  onToggleMissingAlt,
}: {
  categoryOptions: string[];
  filters: GalleryFiltersState;
  onSetAspect: (value: string) => void;
  onSetCategory: (value: string) => void;
  onSetStatus: (value: string) => void;
  onSetUploadDate: (value: GalleryUploadDateFilter) => void;
  onSetUsage: (value: string) => void;
  onToggleMissingAlt: () => void;
}) {
  return (
    <AdminFiltersBar
      trailing={
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={filters.alt === 'all' ? 'default' : 'outline'}
            onClick={onToggleMissingAlt}
          >
            All alt states
          </Button>
          <Button
            size="sm"
            variant={filters.alt === 'missing-alt' ? 'default' : 'outline'}
            onClick={onToggleMissingAlt}
          >
            Missing alt
          </Button>
        </div>
      }
    >
      <Select value={filters.category} onValueChange={onSetCategory}>
        <SelectTrigger className="w-[12rem]">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="all">All categories</SelectItem>
            {categoryOptions.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select value={filters.uploadDate} onValueChange={onSetUploadDate}>
        <SelectTrigger className="w-[12rem]">
          <SelectValue placeholder="Upload date" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="all">All upload dates</SelectItem>
            <SelectItem value="30d">Uploaded last 30 days</SelectItem>
            <SelectItem value="90d">Uploaded last 90 days</SelectItem>
            <SelectItem value="365d">Uploaded last year</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select value={filters.aspect} onValueChange={onSetAspect}>
        <SelectTrigger className="w-[12rem]">
          <SelectValue placeholder="Aspect ratio" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="all">All aspect ratios</SelectItem>
            <SelectItem value="landscape">Landscape</SelectItem>
            <SelectItem value="portrait">Portrait</SelectItem>
            <SelectItem value="square">Square</SelectItem>
            <SelectItem value="unknown">Unknown ratio</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>

      <Button
        size="sm"
        variant={filters.status === 'active' ? 'default' : 'outline'}
        onClick={() => onSetStatus('active')}
      >
        Active
      </Button>
      <Button
        size="sm"
        variant={filters.status === 'archived' ? 'default' : 'outline'}
        onClick={() => onSetStatus('archived')}
      >
        Archived
      </Button>
      <Button
        size="sm"
        variant={filters.status === 'all' ? 'default' : 'outline'}
        onClick={() => onSetStatus('all')}
      >
        All states
      </Button>

      <Button
        size="sm"
        variant={filters.usage === 'all' ? 'default' : 'outline'}
        onClick={() => onSetUsage('all')}
      >
        All assets
      </Button>
      <Button
        size="sm"
        variant={filters.usage === 'used' ? 'default' : 'outline'}
        onClick={() => onSetUsage('used')}
      >
        In use
      </Button>
      <Button
        size="sm"
        variant={filters.usage === 'unused' ? 'default' : 'outline'}
        onClick={() => onSetUsage('unused')}
      >
        Unused
      </Button>
    </AdminFiltersBar>
  );
}

export function GalleryBulkActionsSection({
  bulkAltPrefix,
  bulkCategory,
  onApplyMetadata,
  onArchiveSelected,
  onBulkAltPrefixChange,
  onBulkCategoryChange,
  onClear,
  onExportSelected,
  onRestoreSelected,
  selectedArchivedCount,
  selectedCount,
  selectedImagesCount,
}: {
  bulkAltPrefix: string;
  bulkCategory: string;
  onApplyMetadata: () => void;
  onArchiveSelected: () => void;
  onBulkAltPrefixChange: (value: string) => void;
  onBulkCategoryChange: (value: string) => void;
  onClear: () => void;
  onExportSelected: () => void;
  onRestoreSelected: () => void;
  selectedArchivedCount: number;
  selectedCount: number;
  selectedImagesCount: number;
}) {
  return (
    <AdminBulkActionsBar
      count={selectedCount}
      label={`${selectedCount} asset${selectedCount === 1 ? '' : 's'} selected`}
      onClear={onClear}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={bulkCategory}
            onChange={(event) => onBulkCategoryChange(event.target.value)}
            placeholder="Bulk category"
            className="h-9 w-[10rem]"
          />
          <Input
            value={bulkAltPrefix}
            onChange={(event) => onBulkAltPrefixChange(event.target.value)}
            placeholder="Alt prefix"
            className="h-9 w-[10rem]"
          />
          <Button size="sm" variant="outline" onClick={onApplyMetadata}>
            Apply metadata
          </Button>
          {selectedArchivedCount > 0 ? (
            <Button size="sm" variant="outline" onClick={onRestoreSelected}>
              Restore selected
            </Button>
          ) : null}
          <Button size="sm" variant="outline" onClick={onExportSelected}>
            Export selected
          </Button>
          <Button size="sm" variant="outline" onClick={onArchiveSelected}>
            <Trash2 data-icon="inline-start" />
            {selectedArchivedCount > 0 && selectedArchivedCount === selectedImagesCount
              ? 'Purge selected'
              : 'Archive selected'}
          </Button>
        </div>
      }
    />
  );
}

export function GalleryDetailDrawer({
  draft,
  isSaving,
  onArchiveOrRestore,
  onClose,
  onPurge,
  onSave,
  selectedImage,
  setDraft,
  usageLabels,
}: {
  draft: MediaDraft;
  isSaving: boolean;
  onArchiveOrRestore: () => void;
  onClose: () => void;
  onPurge: () => void;
  onSave: () => void;
  selectedImage: ApiGalleryImage | null;
  setDraft: Dispatch<SetStateAction<MediaDraft>>;
  usageLabels: string[];
}) {
  return (
    <AdminEntityDrawer
      open={Boolean(selectedImage)}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title={draft.alt || 'Media detail'}
      description={draft.url || undefined}
      footer={
        selectedImage ? (
          <div className="flex w-full items-center justify-between gap-3">
            <Button variant="outline" asChild>
              <Link href={draft.url} target="_blank">
                <ExternalLink data-icon="inline-start" />
                Open asset
              </Link>
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={onArchiveOrRestore}>
                {selectedImage.isDeleted ? 'Restore' : 'Archive'}
              </Button>
              <Button variant="outline" onClick={onPurge} disabled={!selectedImage?.isDeleted}>
                Purge
              </Button>
              <Button onClick={onSave} disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save metadata'}
              </Button>
            </div>
          </div>
        ) : null
      }
    >
      {selectedImage ? (
        <div className="flex flex-col gap-6">
          <div className="relative h-64 overflow-hidden rounded-3xl border border-slate-200">
            <Image
              src={draft.url}
              alt={draft.alt || 'Selected media'}
              fill
              className="object-cover"
              unoptimized
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="media-url">Asset URL</Label>
              <Input
                id="media-url"
                value={draft.url}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, url: event.target.value }))
                }
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="media-alt">Alt text</Label>
              <Input
                id="media-alt"
                value={draft.alt}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, alt: event.target.value }))
                }
                placeholder="Describe the image for accessibility"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="media-category">Category</Label>
              <Input
                id="media-category"
                value={draft.category}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, category: event.target.value }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="media-author">Author / source</Label>
              <Input
                id="media-author"
                value={draft.author}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, author: event.target.value }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="media-order">Order index</Label>
              <Input
                id="media-order"
                type="number"
                value={draft.orderIndex}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, orderIndex: event.target.value }))
                }
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">File details</h3>
              <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
                <span>MIME type: {selectedImage.mimeType || 'Unknown'}</span>
                <span>Status: {selectedImage.isDeleted ? 'Archived' : 'Active'}</span>
                <span>
                  Dimensions:{' '}
                  {selectedImage.width && selectedImage.height
                    ? `${selectedImage.width} x ${selectedImage.height}`
                    : 'Unknown'}
                </span>
                <span>Aspect ratio: {getAspectLabel(selectedImage)}</span>
                <span>
                  File size:{' '}
                  {selectedImage.fileSize
                    ? `${Math.round(selectedImage.fileSize / 1024)} KB`
                    : 'Unknown'}
                </span>
                <span>Upload source: {selectedImage.uploadSource || 'Admin/library'}</span>
                <span>
                  Deleted at:{' '}
                  {selectedImage.deletedAt ? formatDate(selectedImage.deletedAt) : 'Not archived'}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Usage references</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {usageLabels.length > 0 ? (
                  usageLabels.map((label) => (
                    <Badge key={label} variant="outline">
                      {label}
                    </Badge>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">No usage references detected.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </AdminEntityDrawer>
  );
}
