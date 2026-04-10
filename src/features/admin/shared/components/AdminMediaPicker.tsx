'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ImageIcon, Search, Trash2 } from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { galleryApi, type ApiGalleryImage } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { AdminEmptyState } from '@/features/admin/shared/components/AdminEmptyState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminUploadQueue } from '@/features/admin/shared/components/AdminUploadQueue';

export function AdminMediaPicker({
  open,
  onOpenChange,
  value,
  onSelect,
  onClear,
  title = 'Choose media',
  description = 'Pick an image from the shared media library.',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value?: string | null;
  onSelect: (image: ApiGalleryImage) => void;
  onClear?: () => void;
  title?: string;
  description?: string;
}) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const galleryQuery = useQuery({
    queryKey: adminQueryKeys.gallery.list(),
    queryFn: () => galleryApi.list({ limit: '1000' }),
    enabled: open,
    staleTime: 60_000,
  });

  const images = useMemo(() => {
    const normalized = deferredQuery.trim().toLowerCase();
    const items = galleryQuery.data?.images ?? [];

    if (!normalized) {
      return items;
    }

    return items.filter((image) =>
      [image.alt, image.category, image.author, image.url].some((value) =>
        String(value ?? '')
          .toLowerCase()
          .includes(normalized)
      )
    );
  }, [deferredQuery, galleryQuery.data?.images]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl p-0">
        <DialogHeader className="border-b border-slate-200 px-6 py-5">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="border-b border-slate-100 px-6 py-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search media by alt text, category, or URL"
                className="pl-9"
              />
            </div>
            {onClear ? (
              <Button variant="outline" onClick={onClear}>
                <Trash2 data-icon="inline-start" />
                Clear selection
              </Button>
            ) : null}
          </div>
        </div>
        <div className="border-b border-slate-100 px-6 py-4">
          <AdminUploadQueue
            title="Upload into the library"
            description="New uploads appear here automatically so you can select them without leaving the editor."
          />
        </div>
        <ScrollArea className="max-h-[70vh]">
          <div className="p-6">
            {galleryQuery.isPending ? <AdminLoadingState label="Loading media library..." /> : null}
            {galleryQuery.error ? (
              <AdminErrorState
                title="Media unavailable"
                message="The media library could not be loaded."
              />
            ) : null}
            {!galleryQuery.isPending && !galleryQuery.error && images.length === 0 ? (
              <AdminEmptyState
                icon={ImageIcon}
                title="No media matches this search"
                description="Try a different keyword or upload new media in the gallery."
              />
            ) : null}
            {!galleryQuery.isPending && !galleryQuery.error && images.length > 0 ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                {images.map((image) => {
                  const selected = value === image.url;

                  return (
                    <button
                      key={image.id}
                      type="button"
                      className={`group overflow-hidden rounded-2xl border text-left transition ${selected ? 'border-primary ring-primary/20 ring-4' : 'border-slate-200 hover:border-slate-300'}`}
                      onClick={() => {
                        onSelect(image);
                        onOpenChange(false);
                      }}
                    >
                      <div className="relative aspect-[4/3] bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={image.url}
                          alt={image.alt ?? ''}
                          className="h-full w-full object-cover"
                        />
                        {selected ? (
                          <div className="bg-primary text-primary-foreground absolute top-3 right-3 flex size-8 items-center justify-center rounded-full shadow-sm">
                            <Check className="size-4" />
                          </div>
                        ) : null}
                      </div>
                      <div className="space-y-2 p-4">
                        <p className="line-clamp-2 text-sm font-medium text-slate-900">
                          {image.alt || 'Untitled media'}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          {image.category ? (
                            <Badge variant="secondary">{image.category}</Badge>
                          ) : null}
                          {image.author ? <Badge variant="outline">{image.author}</Badge> : null}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
