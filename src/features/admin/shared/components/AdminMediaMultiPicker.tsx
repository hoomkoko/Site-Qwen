'use client';

import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Grid2X2, ImageIcon, List, Search, Trash2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AdminEmptyState } from '@/features/admin/shared/components/AdminEmptyState';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { AdminMediaInspector } from '@/features/admin/shared/components/AdminMediaInspector';
import { AdminUploadQueue } from '@/features/admin/shared/components/AdminUploadQueue';
import {
  ADMIN_MEDIA_PICKER_CATEGORIES,
  type AdminMediaPickerCategory,
  buildAdminMediaUsageMap,
  filterAdminMediaImages,
  formatAdminMediaDimensions,
  mergeGalleryImages,
  matchesAdminMediaPickerCategory,
} from '@/features/admin/shared/lib/admin-media-utils';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { adminApi, galleryApi, toursApi, type ApiGalleryImage } from '@/lib/api-client';

type MediaViewMode = 'grid' | 'list';

function MediaViewToggle({
  value,
  onChange,
}: {
  value: MediaViewMode;
  onChange: (value: MediaViewMode) => void;
}) {
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1">
      <Button
        type="button"
        size="sm"
        variant={value === 'grid' ? 'secondary' : 'ghost'}
        onClick={() => onChange('grid')}
      >
        <Grid2X2 className="size-4" />
        Grid
      </Button>
      <Button
        type="button"
        size="sm"
        variant={value === 'list' ? 'secondary' : 'ghost'}
        onClick={() => onChange('list')}
      >
        <List className="size-4" />
        List
      </Button>
    </div>
  );
}

export function AdminMediaMultiPicker({
  open,
  onOpenChange,
  value,
  onSelect,
  onClear,
  title = 'Choose media',
  description = 'Pick one or more images from the shared media library.',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string[];
  onSelect: (images: ApiGalleryImage[]) => void;
  onClear?: () => void;
  title?: string;
  description?: string;
}) {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [selectedUrls, setSelectedUrls] = useState<string[]>(value);
  const [recentUploads, setRecentUploads] = useState<ApiGalleryImage[]>([]);
  const [activeCategory, setActiveCategory] = useState<AdminMediaPickerCategory>('all');
  const [viewMode, setViewMode] = useState<MediaViewMode>('grid');
  const [activeUrl, setActiveUrl] = useState<string | null>(value[0] ?? null);
  const [altDraft, setAltDraft] = useState('');
  const [isSavingAlt, setIsSavingAlt] = useState(false);
  const deferredQuery = useDeferredValue(query);

  const galleryQuery = useQuery({
    queryKey: adminQueryKeys.gallery.list(),
    queryFn: () => galleryApi.list({ limit: '1000' }),
    enabled: open,
    staleTime: 60_000,
  });

  const homepageQuery = useQuery({
    queryKey: adminQueryKeys.homepage.detail(),
    queryFn: () => adminApi.homepage(),
    enabled: open,
    staleTime: 60_000,
  });

  const postsQuery = useQuery({
    queryKey: adminQueryKeys.posts.list({ limit: '200' }),
    queryFn: () => adminApi.posts({ limit: '200' }),
    enabled: open,
    staleTime: 60_000,
  });

  const toursQuery = useQuery({
    queryKey: ['admin', 'gallery', 'usage'],
    queryFn: () => toursApi.list({ limit: '500', page: '1' }),
    enabled: open,
    staleTime: 60_000,
  });

  const allImages = useMemo(
    () => mergeGalleryImages(galleryQuery.data?.images ?? [], recentUploads),
    [galleryQuery.data?.images, recentUploads]
  );

  const images = useMemo(
    () => filterAdminMediaImages(allImages, deferredQuery, activeCategory),
    [activeCategory, allImages, deferredQuery]
  );

  const usageMap = useMemo(
    () =>
      buildAdminMediaUsageMap(
        allImages,
        homepageQuery.data?.hero.imageUrls ?? [],
        postsQuery.data?.posts ?? [],
        toursQuery.data?.tours ?? []
      ),
    [allImages, homepageQuery.data?.hero.imageUrls, postsQuery.data?.posts, toursQuery.data?.tours]
  );

  const imageByUrl = useMemo(() => {
    const fallbackImages = selectedUrls
      .filter((url) => !allImages.some((image) => image.url === url))
      .map<ApiGalleryImage>((url) => ({
        id: url,
        url,
        alt: url,
      }));

    return new Map(
      [...mergeGalleryImages(allImages, fallbackImages)].map((image) => [image.url, image] as const)
    );
  }, [allImages, selectedUrls]);

  const activeImage = useMemo(
    () => allImages.find((image) => image.url === activeUrl) ?? null,
    [activeUrl, allImages]
  );

  const categoryCounts = useMemo(
    () =>
      ADMIN_MEDIA_PICKER_CATEGORIES.reduce<Record<AdminMediaPickerCategory, number>>(
        (counts, category) => {
          counts[category.id] = allImages.filter((image) =>
            matchesAdminMediaPickerCategory(image, category.id)
          ).length;
          return counts;
        },
        {
          all: 0,
          tours: 0,
          homepage: 0,
          blog: 0,
          uploads: 0,
          uncategorized: 0,
        }
      ),
    [allImages]
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    setQuery('');
    setActiveCategory('all');
    setViewMode('grid');
    setSelectedUrls(value);
    setActiveUrl(value[0] ?? null);
  }, [open, value]);

  useEffect(() => {
    if (activeUrl) {
      return;
    }

    if (images.length > 0) {
      setActiveUrl(images[0].url);
    }
  }, [activeUrl, images]);

  useEffect(() => {
    setAltDraft(activeImage?.alt ?? '');
  }, [activeImage]);

  const toggleSelection = (image: ApiGalleryImage) => {
    setActiveUrl(image.url);
    setSelectedUrls((current) =>
      current.includes(image.url)
        ? current.filter((url) => url !== image.url)
        : [...current, image.url]
    );
  };

  const saveAltText = async () => {
    if (!activeImage) {
      return;
    }

    const nextAlt = altDraft.trim();
    if (nextAlt === (activeImage.alt ?? '').trim()) {
      return;
    }

    setIsSavingAlt(true);
    try {
      const updatedImage = await galleryApi.update(activeImage.id, {
        alt: nextAlt || null,
      });

      setRecentUploads((current) =>
        current.map((image) => (image.id === updatedImage.id ? updatedImage : image))
      );
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.gallery.all });
    } finally {
      setIsSavingAlt(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl p-0">
        <DialogHeader className="border-b border-slate-200 px-6 py-5">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="border-b border-slate-100 px-6 py-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative w-full xl:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search media by alt text, category, or URL"
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <MediaViewToggle value={viewMode} onChange={setViewMode} />
              <Badge variant="secondary">{selectedUrls.length} selected</Badge>
              {onClear ? (
                <Button variant="outline" onClick={onClear}>
                  <Trash2 data-icon="inline-start" />
                  Clear current selection
                </Button>
              ) : null}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {ADMIN_MEDIA_PICKER_CATEGORIES.map((category) => (
              <Button
                key={category.id}
                type="button"
                size="sm"
                variant={activeCategory === category.id ? 'secondary' : 'outline'}
                onClick={() => setActiveCategory(category.id)}
              >
                {category.label}
                <Badge variant="outline" className="ml-1 border-current/20">
                  {categoryCounts[category.id]}
                </Badge>
              </Button>
            ))}
          </div>
        </div>

        <div className="border-b border-slate-100 px-6 py-4">
          <AdminUploadQueue
            title="Upload into the library"
            description="New uploads will appear here right away and stay selected before you close the picker."
            onUploaded={(uploadedImages) => {
              setRecentUploads((current) => mergeGalleryImages(current, uploadedImages));
              if (uploadedImages[0]) {
                setActiveUrl(uploadedImages[0].url);
              }
              setSelectedUrls((current) =>
                Array.from(new Set([...current, ...uploadedImages.map((image) => image.url)]))
              );
            }}
          />
        </div>

        <div className="grid min-h-[65vh] lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-h-0">
            <ScrollArea className="h-full max-h-[70vh] lg:max-h-[65vh]">
              <div className="p-6">
                {galleryQuery.isPending ? (
                  <AdminLoadingState label="Loading media library..." />
                ) : null}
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
                    description="Try a different keyword, switch categories, or upload new media above."
                  />
                ) : null}

                {!galleryQuery.isPending && !galleryQuery.error && images.length > 0 ? (
                  <div
                    className={
                      viewMode === 'grid'
                        ? 'grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4'
                        : 'space-y-3'
                    }
                  >
                    {images.map((image) => {
                      const usage = usageMap.get(image.url) ?? [];
                      const isFocused = activeUrl === image.url;
                      const isSelected = selectedUrls.includes(image.url);

                      if (viewMode === 'list') {
                        return (
                          <button
                            key={image.id}
                            type="button"
                            className={`flex w-full items-center gap-4 rounded-2xl border p-3 text-left transition ${
                              isFocused
                                ? 'border-primary ring-primary/20 bg-primary/5 ring-2'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                            onMouseEnter={() => setActiveUrl(image.url)}
                            onClick={() => toggleSelection(image)}
                          >
                            <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={image.url}
                                alt={image.alt ?? ''}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex items-center gap-2">
                                <p className="truncate text-sm font-medium text-slate-900">
                                  {image.alt || 'Untitled media'}
                                </p>
                                {isSelected ? <Badge variant="secondary">Selected</Badge> : null}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                <Badge variant="outline">{image.category || 'Uncategorized'}</Badge>
                                <span>{formatAdminMediaDimensions(image)}</span>
                                <span>
                                  {usage.length} reference{usage.length === 1 ? '' : 's'}
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      }

                      return (
                        <button
                          key={image.id}
                          type="button"
                          className={`group overflow-hidden rounded-2xl border text-left transition ${
                            isFocused
                              ? 'border-primary ring-primary/20 ring-4'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                          onMouseEnter={() => setActiveUrl(image.url)}
                          onClick={() => toggleSelection(image)}
                        >
                          <div className="relative aspect-[4/3] bg-slate-100">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={image.url}
                              alt={image.alt ?? ''}
                              className="h-full w-full object-cover"
                            />
                            {isSelected ? (
                              <div className="bg-primary text-primary-foreground absolute top-3 right-3 flex size-8 items-center justify-center rounded-full shadow-sm">
                                <Check className="size-4" />
                              </div>
                            ) : null}
                            {usage.length > 0 ? (
                              <div className="absolute top-3 left-3">
                                <Badge variant="outline">{usage.length} in use</Badge>
                              </div>
                            ) : null}
                          </div>
                          <div className="space-y-2 p-4">
                            <p className="line-clamp-2 text-sm font-medium text-slate-900">
                              {image.alt || 'Untitled media'}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="secondary">{image.category || 'Uncategorized'}</Badge>
                              <Badge variant="outline">{formatAdminMediaDimensions(image)}</Badge>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </ScrollArea>
          </div>

          <AdminMediaInspector
            image={activeImage}
            usage={activeImage ? (usageMap.get(activeImage.url) ?? []) : []}
            altDraft={altDraft}
            onAltDraftChange={setAltDraft}
            onSaveAlt={saveAltText}
            isSavingAlt={isSavingAlt}
            action={
              activeImage ? (
                <Button
                  type="button"
                  size="sm"
                  variant={selectedUrls.includes(activeImage.url) ? 'secondary' : 'outline'}
                  onClick={() => toggleSelection(activeImage)}
                >
                  {selectedUrls.includes(activeImage.url) ? 'Selected' : 'Select'}
                </Button>
              ) : undefined
            }
            emptyTitle="Select media to inspect"
            emptyDescription="Use the gallery to review metadata, inspect references, and build your selection."
          />
        </div>

        <DialogFooter className="border-t border-slate-200 px-6 py-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              const selectedImages = selectedUrls
                .map((url) => imageByUrl.get(url))
                .filter((image): image is ApiGalleryImage => Boolean(image));
              onSelect(selectedImages);
              onOpenChange(false);
            }}
          >
            Use selected media
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
