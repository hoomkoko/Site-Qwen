'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { Dispatch, SetStateAction } from 'react';
import { ExternalLink } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AdminEntityDrawer } from '@/features/admin/shared/components';
import {
  formatDate,
  getAspectLabel,
  type MediaDraft,
} from '@/features/admin/gallery/components/gallery-page-utils';
import type { ApiGalleryImage } from '@/lib/api-client';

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
              <Button variant="outline" onClick={onPurge} disabled={!selectedImage.isDeleted}>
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
