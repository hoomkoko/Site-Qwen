'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import {
  Download,
  ExternalLink,
  FileImage,
  ImagePlus,
  LayoutTemplate,
  Sparkles,
  Trash2,
} from 'lucide-react';

import { exportCSV } from '@/components/admin/screens/AdminScreenUtils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
  AdminDataTable,
  AdminEntityDrawer,
  AdminErrorState,
  AdminFiltersBar,
  AdminLoadingState,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useGalleryQuery } from '@/features/admin/gallery/queries';
import { useHomepageQuery } from '@/features/admin/homepage/queries';
import { usePostsQuery } from '@/features/admin/posts/queries';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { useAdminUrlState } from '@/features/admin/shared/hooks/use-admin-url-state';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import {
  ApiError,
  galleryApi,
  toursApi,
  type ApiGalleryImage,
  type ApiTour,
} from '@/lib/api-client';

type MediaDraft = {
  id: string;
  url: string;
  alt: string;
  category: string;
  author: string;
  orderIndex: string;
};

function emptyDraft(): MediaDraft {
  return {
    id: '',
    url: '',
    alt: '',
    category: '',
    author: '',
    orderIndex: '0',
  };
}

function formatDate(value?: string) {
  return value ? new Date(value).toLocaleDateString() : 'N/A';
}

function getAspectBucket(image: ApiGalleryImage) {
  if (!image.width || !image.height) {
    return 'unknown' as const;
  }

  const ratio = image.width / image.height;
  if (ratio > 1.05) {
    return 'landscape' as const;
  }

  if (ratio < 0.95) {
    return 'portrait' as const;
  }

  return 'square' as const;
}

function getAspectLabel(image: ApiGalleryImage) {
  switch (getAspectBucket(image)) {
    case 'landscape':
      return 'Landscape';
    case 'portrait':
      return 'Portrait';
    case 'square':
      return 'Square';
    default:
      return 'Unknown ratio';
  }
}

function matchesUploadWindow(image: ApiGalleryImage, filter: 'all' | '30d' | '90d' | '365d') {
  if (filter === 'all') {
    return true;
  }

  if (!image.createdAt) {
    return false;
  }

  const createdAt = new Date(image.createdAt);
  if (Number.isNaN(createdAt.getTime())) {
    return false;
  }

  const windowDays = filter === '30d' ? 30 : filter === '90d' ? 90 : 365;
  const earliestAllowed = new Date();
  earliestAllowed.setDate(earliestAllowed.getDate() - windowDays);
  return createdAt >= earliestAllowed;
}

function buildUsageMap(
  images: ApiGalleryImage[],
  homepageImageUrls: string[],
  posts: Array<{ title: string; slug: string; image?: string | null }>,
  tours: ApiTour[]
) {
  const map = new Map<string, string[]>();

  const append = (url: string | null | undefined, label: string) => {
    if (!url) {
      return;
    }

    const entries = map.get(url) ?? [];
    entries.push(label);
    map.set(url, entries);
  };

  homepageImageUrls.forEach((url, index) => append(url, `Homepage hero ${index + 1}`));

  posts.forEach((post) => {
    append(post.image, `Post: ${post.title}`);
  });

  tours.forEach((tour) => {
    append(tour.mainImage ?? tour.image, `Tour cover: ${tour.title}`);
    (tour.gallery ?? []).forEach((url) => append(url, `Tour gallery: ${tour.title}`));
  });

  images.forEach((image) => {
    if (!map.has(image.url)) {
      map.set(image.url, []);
    }
  });

  return map;
}

const GALLERY_FILTER_DEFAULTS = {
  category: 'all',
  status: 'active',
  usage: 'all',
  alt: 'all',
  uploadDate: 'all',
  aspect: 'all',
};

export default function GalleryPageClient() {
  const { filters, setFilters } = useAdminUrlState({ defaults: GALLERY_FILTER_DEFAULTS });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [draft, setDraft] = useState<MediaDraft>(emptyDraft());
  const [isSaving, setIsSaving] = useState(false);
  const [bulkCategory, setBulkCategory] = useState('');
  const [bulkAltPrefix, setBulkAltPrefix] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const searchQuery = useAdminSearchQuery();
  const queryClient = useQueryClient();
  const galleryQuery = useGalleryQuery();
  const homepageQuery = useHomepageQuery();
  const postsQuery = usePostsQuery();
  const toursQuery = useQuery({
    queryKey: ['admin', 'gallery', 'tour-usage'],
    queryFn: () => toursApi.list({ limit: '500', page: '1' }),
  });
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();

  const refreshGallery = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.gallery.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.homepage.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.posts.all }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'gallery', 'tour-usage'] }),
    ]);
  }, [queryClient]);

  const images = useMemo(() => galleryQuery.data?.images ?? [], [galleryQuery.data?.images]);
  const posts = useMemo(() => postsQuery.data?.posts ?? [], [postsQuery.data?.posts]);
  const tours = useMemo(() => toursQuery.data?.tours ?? [], [toursQuery.data?.tours]);

  const usageMap = useMemo(
    () => buildUsageMap(images, homepageQuery.data?.hero.imageUrls ?? [], posts, tours),
    [homepageQuery.data?.hero.imageUrls, images, posts, tours]
  );

  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set(
          images.map((image) => image.category).filter((value): value is string => Boolean(value))
        )
      ).sort((left, right) => left.localeCompare(right)),
    [images]
  );

  const filteredImages = useMemo(() => {
    return images.filter((image) => {
      if (filters.category !== 'all' && image.category !== filters.category) {
        return false;
      }

      if (filters.status === 'active' && image.isDeleted) {
        return false;
      }

      if (filters.status === 'archived' && !image.isDeleted) {
        return false;
      }

      const usage = usageMap.get(image.url) ?? [];
      if (filters.usage === 'used' && usage.length === 0) {
        return false;
      }

      if (filters.usage === 'unused' && usage.length > 0) {
        return false;
      }

      if (filters.alt === 'missing-alt' && image.alt?.trim()) {
        return false;
      }

      if (!matchesUploadWindow(image, filters.uploadDate as 'all' | '30d' | '90d' | '365d')) {
        return false;
      }

      if (filters.aspect !== 'all' && getAspectBucket(image) !== filters.aspect) {
        return false;
      }

      if (!searchQuery) {
        return true;
      }

      const loweredQuery = searchQuery.toLowerCase();
      return [image.url, image.alt, image.author, image.category]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(loweredQuery));
    });
  }, [
    filters.alt,
    filters.aspect,
    filters.category,
    filters.status,
    filters.uploadDate,
    filters.usage,
    images,
    searchQuery,
    usageMap,
  ]);

  const selectedImage = useMemo(
    () => images.find((image) => image.id === selectedImageId) ?? null,
    [images, selectedImageId]
  );

  useEffect(() => {
    if (!selectedImage) {
      setDraft(emptyDraft());
      return;
    }

    setDraft({
      id: selectedImage.id,
      url: selectedImage.url,
      alt: selectedImage.alt || '',
      category: selectedImage.category || '',
      author: selectedImage.author || '',
      orderIndex: String(selectedImage.orderIndex ?? 0),
    });
  }, [selectedImage]);

  const allSelectedOnPage =
    filteredImages.length > 0 && filteredImages.every((image) => selectedIds.includes(image.id));
  const selectedImages = useMemo(
    () => images.filter((image) => selectedIds.includes(image.id)),
    [images, selectedIds]
  );
  const selectedArchivedCount = useMemo(
    () => selectedImages.filter((image) => image.isDeleted).length,
    [selectedImages]
  );

  const saveImage = useCallback(async () => {
    try {
      setIsSaving(true);
      await galleryApi.update(draft.id, {
        url: draft.url.trim(),
        alt: draft.alt.trim() || null,
        category: draft.category.trim() || null,
        author: draft.author.trim() || null,
        orderIndex: Number(draft.orderIndex || '0'),
      });
      toast('Media metadata updated.', 'success');
      await refreshGallery();
      setSelectedImageId(null);
    } catch {
      toast('Failed to update media item.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [draft, refreshGallery]);

  const restoreImage = useCallback(
    async (image: ApiGalleryImage) => {
      try {
        await galleryApi.update(image.id, { isDeleted: false, deletedAt: null });
        toast('Media item restored.', 'success');
        await refreshGallery();
      } catch {
        toast('Failed to restore media item.', 'error');
      }
    },
    [refreshGallery]
  );

  const deleteImage = useCallback(
    async (image: ApiGalleryImage) => {
      const usage = usageMap.get(image.url) ?? [];
      const performArchive = async () => {
        await galleryApi.delete(image.id);
        toast('Media item moved to archive.', 'success');
        await refreshGallery();
        setSelectedImageId((current) => (current === image.id ? null : current));
      };

      const performPurge = async (force = false) => {
        await galleryApi.delete(image.id, { force, hard: true });
        toast('Media item permanently deleted.', 'success');
        await refreshGallery();
        setSelectedImageId((current) => (current === image.id ? null : current));
      };

      if (image.isDeleted) {
        askConfirm(
          'Permanently delete media item',
          usage.length > 0
            ? `${image.url} is still referenced by ${usage.length} surface${usage.length === 1 ? '' : 's'}. Purge it anyway?`
            : 'Permanently remove this archived media item from storage?',
          async () => {
            try {
              await performPurge(usage.length > 0);
            } catch (error) {
              const message =
                error instanceof Error ? error.message : 'Failed to delete media item.';
              toast(message, 'error');
            }
          }
        );
        return;
      }

      if (usage.length > 0) {
        askConfirm(
          'Archive media item',
          `${image.url} is still referenced by ${usage.length} surface${usage.length === 1 ? '' : 's'}. Archive it anyway?`,
          async () => {
            try {
              await performArchive();
            } catch (error) {
              const message =
                error instanceof Error ? error.message : 'Failed to delete media item.';
              toast(message, 'error');
            }
          }
        );
        return;
      }

      try {
        await performArchive();
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          const usageDetails =
            error.data &&
            typeof error.data === 'object' &&
            'usage' in error.data &&
            Array.isArray(error.data.usage)
              ? error.data.usage.filter((value): value is string => typeof value === 'string')
              : [];

          askConfirm(
            'Delete referenced media item',
            usageDetails.length > 0
              ? `This file is still used by ${usageDetails.join(', ')}. Purge it anyway?`
              : 'This file is still referenced elsewhere. Purge it anyway?',
            async () => {
              try {
                await performPurge(true);
              } catch (forceError) {
                const message =
                  forceError instanceof Error ? forceError.message : 'Failed to delete media item.';
                toast(message, 'error');
              }
            }
          );
          return;
        }

        const message = error instanceof Error ? error.message : 'Failed to delete media item.';
        toast(message, 'error');
      }
    },
    [askConfirm, refreshGallery, usageMap]
  );

  const handleUpload = useCallback(
    async (file: File) => {
      try {
        const formData = new FormData();
        formData.append('file', file);

        const uploadResponse = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
          credentials: 'include',
        });

        if (!uploadResponse.ok) {
          throw new Error('Upload failed');
        }

        const uploadResult = (await uploadResponse.json()) as {
          url?: string;
          width?: number;
          height?: number;
          fileSize?: number;
          mimeType?: string;
          uploadSource?: string;
        };
        if (!uploadResult.url) {
          throw new Error('Upload failed');
        }

        await galleryApi.create({
          url: uploadResult.url,
          alt: '',
          category: 'uploads',
          author: 'Admin upload',
          width: uploadResult.width ?? null,
          height: uploadResult.height ?? null,
          fileSize: uploadResult.fileSize ?? null,
          mimeType: uploadResult.mimeType ?? null,
          uploadSource: uploadResult.uploadSource ?? 'admin-upload',
        });

        toast('Image uploaded to the media library.', 'success');
        await refreshGallery();
      } catch {
        toast('Failed to upload image.', 'error');
      }
    },
    [refreshGallery]
  );

  const applyBulkMetadata = useCallback(async () => {
    if (selectedIds.length === 0) {
      return;
    }

    try {
      await Promise.all(
        images
          .filter((image) => selectedIds.includes(image.id))
          .map((image, index) =>
            galleryApi.update(image.id, {
              category: bulkCategory.trim() || image.category || null,
              alt: bulkAltPrefix.trim()
                ? `${bulkAltPrefix.trim()} ${index + 1}`.trim()
                : image.alt || null,
            })
          )
      );
      toast('Bulk media metadata updated.', 'success');
      setBulkCategory('');
      setBulkAltPrefix('');
      setSelectedIds([]);
      await refreshGallery();
    } catch {
      toast('Failed to update selected media items.', 'error');
    }
  }, [bulkAltPrefix, bulkCategory, images, refreshGallery, selectedIds]);

  const columns = useMemo<ColumnDef<ApiGalleryImage>[]>(
    () => [
      {
        id: 'select',
        header: () => (
          <Checkbox
            checked={allSelectedOnPage}
            onCheckedChange={(value) => {
              setSelectedIds(value ? filteredImages.map((image) => image.id) : []);
            }}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={selectedIds.includes(row.original.id)}
            onCheckedChange={(value) => {
              setSelectedIds((current) =>
                value
                  ? Array.from(new Set([...current, row.original.id]))
                  : current.filter((id) => id !== row.original.id)
              );
            }}
          />
        ),
      },
      {
        header: 'Media',
        accessorKey: 'url',
        cell: ({ row }) => (
          <div className="flex min-w-[18rem] items-center gap-3">
            <div className="relative h-16 w-16 overflow-hidden rounded-2xl border border-slate-200">
              <Image
                src={row.original.url}
                alt={row.original.alt || 'Gallery asset'}
                fill
                className="object-cover"
                unoptimized
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="truncate font-medium text-slate-900">
                {row.original.alt || 'Untitled image'}
              </span>
              <span className="truncate text-xs text-slate-500">{row.original.url}</span>
            </div>
          </div>
        ),
      },
      {
        header: 'Metadata',
        id: 'metadata',
        cell: ({ row }) => (
          <div className="flex flex-col gap-2">
            <Badge variant="secondary">{row.original.category || 'Uncategorized'}</Badge>
            {row.original.isDeleted ? (
              <Badge className="border-rose-200 bg-rose-50 text-rose-700" variant="outline">
                Archived
              </Badge>
            ) : null}
            <span className="text-xs text-slate-500">
              {row.original.author || row.original.uploadSource || 'Unknown source'} - uploaded{' '}
              {formatDate(row.original.createdAt)}
            </span>
            {row.original.mimeType || row.original.fileSize ? (
              <span className="text-xs text-slate-500">
                {row.original.mimeType || 'Unknown type'}
                {row.original.fileSize ? ` · ${Math.round(row.original.fileSize / 1024)} KB` : ''}
              </span>
            ) : null}
            <span className="text-xs text-slate-500">
              {row.original.width && row.original.height
                ? `${row.original.width} x ${row.original.height}`
                : 'Unknown dimensions'}{' '}
              - {getAspectLabel(row.original)}
            </span>
          </div>
        ),
      },
      {
        header: 'Usage',
        id: 'usage',
        cell: ({ row }) => {
          const usage = usageMap.get(row.original.url) ?? [];

          return usage.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {usage.slice(0, 2).map((label) => (
                <Badge key={label} variant="outline">
                  {label}
                </Badge>
              ))}
              {usage.length > 2 ? <Badge variant="outline">+{usage.length - 2} more</Badge> : null}
            </div>
          ) : (
            <Badge className="border-amber-200 bg-amber-50 text-amber-700" variant="outline">
              Unused
            </Badge>
          );
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setSelectedImageId(row.original.id)}>
              Open
            </Button>
            {row.original.isDeleted ? (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void restoreImage(row.original);
                  }}
                >
                  Restore
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void deleteImage(row.original);
                  }}
                >
                  Purge
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard
                      .writeText(row.original.url)
                      .then(() => toast('Image URL copied.', 'success'))
                      .catch(() => toast('Failed to copy image URL.', 'error'));
                  }}
                >
                  Copy URL
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void deleteImage(row.original);
                  }}
                >
                  Archive
                </Button>
              </>
            )}
          </div>
        ),
      },
    ],
    [allSelectedOnPage, deleteImage, filteredImages, restoreImage, selectedIds, usageMap]
  );

  if (
    galleryQuery.isPending ||
    homepageQuery.isPending ||
    postsQuery.isPending ||
    toursQuery.isPending
  ) {
    return <AdminLoadingState label="Loading media library..." />;
  }

  if (galleryQuery.error || homepageQuery.error || postsQuery.error || toursQuery.error) {
    return (
      <AdminErrorState
        title="Media library unavailable"
        message="The gallery manager could not be loaded."
        onRetry={() => {
          void refreshGallery();
        }}
      />
    );
  }

  return (
    <>
      <section className="flex flex-col gap-6">
        <AdminPageHeader
          title="Media Library"
          description="Manage shared platform media, improve metadata hygiene, and inspect where assets are reused across tours, posts, and homepage surfaces."
          meta={
            <>
              <Badge variant="secondary">{images.length} assets</Badge>
              <Badge variant="outline">
                {images.filter((image) => !image.isDeleted).length} active /{' '}
                {images.filter((image) => image.isDeleted).length} archived
              </Badge>
              {searchQuery ? <Badge variant="outline">Search: {searchQuery}</Badge> : null}
            </>
          }
          actions={
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    void handleUpload(file);
                  }
                  event.target.value = '';
                }}
              />
              <Button
                variant="outline"
                onClick={() => {
                  exportCSV(
                    'media-library.csv',
                    ['URL', 'Alt', 'Category', 'Author', 'Usage Count', 'Uploaded'],
                    filteredImages.map((image) => [
                      image.url,
                      image.alt || '',
                      image.category || '',
                      image.author || '',
                      String((usageMap.get(image.url) ?? []).length),
                      formatDate(image.createdAt),
                    ])
                  );
                }}
              >
                <Download data-icon="inline-start" />
                Export CSV
              </Button>
              <Button
                onClick={() => {
                  fileInputRef.current?.click();
                }}
              >
                <ImagePlus data-icon="inline-start" />
                Upload image
              </Button>
            </>
          }
        />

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

        <AdminFiltersBar
          trailing={
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={filters.alt === 'all' ? 'default' : 'outline'}
                onClick={() =>
                  setFilters({ alt: filters.alt === 'missing-alt' ? 'all' : 'missing-alt' })
                }
              >
                All alt states
              </Button>
              <Button
                size="sm"
                variant={filters.alt === 'missing-alt' ? 'default' : 'outline'}
                onClick={() =>
                  setFilters({ alt: filters.alt === 'missing-alt' ? 'all' : 'missing-alt' })
                }
              >
                Missing alt
              </Button>
            </div>
          }
        >
          <Select
            value={filters.category}
            onValueChange={(value) => setFilters({ category: value })}
          >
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

          <Select
            value={filters.uploadDate}
            onValueChange={(value) => setFilters({ uploadDate: value })}
          >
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

          <Select value={filters.aspect} onValueChange={(value) => setFilters({ aspect: value })}>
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
            onClick={() => setFilters({ status: 'active' })}
          >
            Active
          </Button>
          <Button
            size="sm"
            variant={filters.status === 'archived' ? 'default' : 'outline'}
            onClick={() => setFilters({ status: 'archived' })}
          >
            Archived
          </Button>
          <Button
            size="sm"
            variant={filters.status === 'all' ? 'default' : 'outline'}
            onClick={() => setFilters({ status: 'all' })}
          >
            All states
          </Button>

          <Button
            size="sm"
            variant={filters.usage === 'all' ? 'default' : 'outline'}
            onClick={() => setFilters({ usage: 'all' })}
          >
            All assets
          </Button>
          <Button
            size="sm"
            variant={filters.usage === 'used' ? 'default' : 'outline'}
            onClick={() => setFilters({ usage: 'used' })}
          >
            In use
          </Button>
          <Button
            size="sm"
            variant={filters.usage === 'unused' ? 'default' : 'outline'}
            onClick={() => setFilters({ usage: 'unused' })}
          >
            Unused
          </Button>
        </AdminFiltersBar>

        <AdminBulkActionsBar
          count={selectedIds.length}
          label={`${selectedIds.length} asset${selectedIds.length === 1 ? '' : 's'} selected`}
          onClear={() => setSelectedIds([])}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={bulkCategory}
                onChange={(event) => setBulkCategory(event.target.value)}
                placeholder="Bulk category"
                className="h-9 w-[10rem]"
              />
              <Input
                value={bulkAltPrefix}
                onChange={(event) => setBulkAltPrefix(event.target.value)}
                placeholder="Alt prefix"
                className="h-9 w-[10rem]"
              />
              <Button size="sm" variant="outline" onClick={() => void applyBulkMetadata()}>
                Apply metadata
              </Button>
              {selectedArchivedCount > 0 ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await Promise.all(
                        selectedImages
                          .filter((image) => image.isDeleted)
                          .map((image) =>
                            galleryApi.update(image.id, { isDeleted: false, deletedAt: null })
                          )
                      );
                      toast('Selected assets restored.', 'success');
                      setSelectedIds([]);
                      await refreshGallery();
                    } catch {
                      toast('Failed to restore selected assets.', 'error');
                    }
                  }}
                >
                  Restore selected
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  exportCSV(
                    'selected-media.csv',
                    ['URL', 'Alt', 'Category', 'Status'],
                    selectedImages.map((image) => [
                      image.url,
                      image.alt || '',
                      image.category || '',
                      image.isDeleted ? 'archived' : 'active',
                    ])
                  );
                }}
              >
                Export selected
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  askConfirm(
                    selectedArchivedCount > 0 && selectedArchivedCount === selectedImages.length
                      ? 'Purge selected media'
                      : 'Archive selected media',
                    selectedArchivedCount > 0 && selectedArchivedCount === selectedImages.length
                      ? 'Permanently delete the selected archived assets from storage?'
                      : 'Archive the selected assets from the media library?',
                    async () => {
                      try {
                        await Promise.all(
                          selectedImages.map((image) =>
                            image.isDeleted
                              ? galleryApi.delete(image.id, {
                                  force: (usageMap.get(image.url) ?? []).length > 0,
                                  hard: true,
                                })
                              : galleryApi.delete(image.id)
                          )
                        );
                        toast(
                          selectedArchivedCount > 0 &&
                            selectedArchivedCount === selectedImages.length
                            ? 'Selected assets permanently deleted.'
                            : 'Selected assets archived.',
                          'success'
                        );
                        setSelectedIds([]);
                        await refreshGallery();
                      } catch {
                        toast('Failed to update selected assets.', 'error');
                      }
                    }
                  )
                }
              >
                <Trash2 data-icon="inline-start" />
                {selectedArchivedCount > 0 && selectedArchivedCount === selectedImages.length
                  ? 'Purge selected'
                  : 'Archive selected'}
              </Button>
            </div>
          }
        />

        <Card>
          <CardContent className="p-0">
            <AdminDataTable
              columns={columns}
              data={filteredImages}
              emptyMessage="No media assets match the current filters."
            />
          </CardContent>
        </Card>
      </section>

      <AdminEntityDrawer
        open={Boolean(selectedImage)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedImageId(null);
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
                <Button
                  variant="outline"
                  onClick={() => {
                    void (selectedImage.isDeleted
                      ? restoreImage(selectedImage)
                      : deleteImage(selectedImage));
                  }}
                >
                  {selectedImage.isDeleted ? 'Restore' : 'Archive'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    if (selectedImage.isDeleted) {
                      void deleteImage(selectedImage);
                    }
                  }}
                  disabled={!selectedImage.isDeleted}
                >
                  Purge
                </Button>
                <Button onClick={() => void saveImage()} disabled={isSaving}>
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
                      ? `${selectedImage.width} × ${selectedImage.height}`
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
                  {(usageMap.get(selectedImage.url) ?? []).length > 0 ? (
                    (usageMap.get(selectedImage.url) ?? []).map((label) => (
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
      {confirmDialog}
    </>
  );
}
