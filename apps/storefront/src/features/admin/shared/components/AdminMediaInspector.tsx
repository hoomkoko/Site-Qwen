'use client';

import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  formatAdminMediaDimensions,
  formatAdminMediaFileSize,
} from '@/features/admin/shared/lib/admin-media-utils';
import type { ApiGalleryImage } from '@/lib/api-client';

export function AdminMediaInspector({
  image,
  usage,
  altDraft,
  onAltDraftChange,
  onSaveAlt,
  isSavingAlt,
  action,
  emptyTitle = 'Select media to inspect',
  emptyDescription = 'Hover or click an item to preview it, review metadata, and confirm your selection.',
}: {
  image: ApiGalleryImage | null;
  usage: string[];
  altDraft: string;
  onAltDraftChange: (value: string) => void;
  onSaveAlt: () => void;
  isSavingAlt: boolean;
  action?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (!image) {
    return (
      <aside className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 border-t border-slate-200 bg-slate-50 p-6 text-center lg:min-h-0 lg:border-t-0 lg:border-l">
        <Badge variant="outline">Inspector</Badge>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900">{emptyTitle}</p>
          <p className="text-sm text-slate-500">{emptyDescription}</p>
        </div>
      </aside>
    );
  }

  const originalAlt = image.alt ?? '';
  const hasAltChanges = altDraft.trim() !== originalAlt.trim();

  return (
    <aside className="flex h-full flex-col border-t border-slate-200 bg-slate-50 lg:border-t-0 lg:border-l">
      <div className="border-b border-slate-200 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">Preview</p>
            <p className="text-xs text-slate-500">Metadata, usage, and alt text editing</p>
          </div>
          {action}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="relative aspect-[4/3] bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt={image.alt ?? ''} className="h-full w-full object-cover" />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-900">
              {image.alt?.trim() || 'Untitled media'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{image.category || 'Uncategorized'}</Badge>
              <Badge variant="outline">{image.mimeType || 'Unknown type'}</Badge>
              <Badge variant="outline">
                {usage.length} reference{usage.length === 1 ? '' : 's'}
              </Badge>
            </div>
          </div>

          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
            <div className="flex items-center justify-between gap-3">
              <span>Dimensions</span>
              <span className="font-medium text-slate-900">
                {formatAdminMediaDimensions(image)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span>File size</span>
              <span className="font-medium text-slate-900">
                {formatAdminMediaFileSize(image.fileSize)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span>Upload source</span>
              <span className="truncate font-medium text-slate-900">
                {image.author || image.uploadSource || 'Admin/library'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span>Updated</span>
              <span className="font-medium text-slate-900">
                {image.updatedAt ? new Date(image.updatedAt).toLocaleDateString() : 'Unknown'}
              </span>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="space-y-1">
              <Label htmlFor={`media-alt-${image.id}`}>Alt text</Label>
              <p className="text-xs text-slate-500">
                Keep accessibility metadata accurate across every place this image is used.
              </p>
            </div>
            <Input
              id={`media-alt-${image.id}`}
              value={altDraft}
              onChange={(event) => onAltDraftChange(event.target.value)}
              placeholder="Describe the image for accessibility"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onSaveAlt}
              disabled={isSavingAlt || !hasAltChanges}
            >
              {isSavingAlt ? 'Saving...' : 'Save alt text'}
            </Button>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">Usage references</p>
              <p className="text-xs text-slate-500">
                Existing surfaces that already point at this image.
              </p>
            </div>
            {usage.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {usage.map((label) => (
                  <Badge key={label} variant="outline">
                    {label}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No usage references detected yet.</p>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
