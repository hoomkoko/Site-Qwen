'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';

import { exportCSV } from '@/features/admin/shared/lib/admin-screen-utils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  AdminDataTable,
  AdminErrorState,
  AdminListScaffold,
  AdminLoadingState,
  AdminUploadQueue,
} from '@/features/admin/shared/components';
import { GalleryDetailDrawer } from '@/features/admin/gallery/components/GalleryDetailDrawer';
import {
  GalleryBulkActionsSection,
  GalleryFiltersSection,
  GalleryStatsSection,
} from '@/features/admin/gallery/components/GalleryPageSections';
import {
  buildUsageMap,
  emptyDraft,
  formatDate,
  GALLERY_FILTER_DEFAULTS,
  getAspectBucket,
  getAspectLabel,
  matchesUploadWindow,
  type GalleryUploadDateFilter,
  type MediaDraft,
} from '@/features/admin/gallery/components/gallery-page-utils';
import { useGalleryQuery } from '@/features/admin/gallery/queries';
import { useHomepageQuery } from '@/features/admin/homepage/queries';
import { usePostsQuery } from '@/features/admin/posts/queries';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { useAdminUrlState } from '@/features/admin/shared/hooks/use-admin-url-state';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { ApiError, galleryApi, toursApi, type ApiGalleryImage } from '@/lib/api-client';

export default function GalleryPageClient() {
  const { filters, setFilters } = useAdminUrlState({ defaults: GALLERY_FILTER_DEFAULTS });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [draft, setDraft] = useState<MediaDraft>(emptyDraft());
  const [isSaving, setIsSaving] = useState(false);
  const [bulkCategory, setBulkCategory] = useState('');
  const [bulkAltPrefix, setBulkAltPrefix] = useState('');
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

      if (!matchesUploadWindow(image, filters.uploadDate as GalleryUploadDateFilter)) {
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
      <AdminListScaffold
        eyebrow="Catalog"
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
        }
        prelude={
          <AdminUploadQueue
            title="Upload queue"
            description="Launch-safe uploads with progress, retry, and automatic media-library registration."
            onUploaded={(uploadedImages) => {
              const uploadedImage = uploadedImages[0];
              if (!uploadedImage) {
                return;
              }

              setSelectedImageId(uploadedImage.id);
              setDraft({
                id: uploadedImage.id,
                url: uploadedImage.url,
                alt: uploadedImage.alt || '',
                category: uploadedImage.category || '',
                author: uploadedImage.author || '',
                orderIndex: String(uploadedImage.orderIndex ?? 0),
              });
              toast('Image uploaded to the media library.', 'success');
              void refreshGallery();
            }}
          />
        }
        stats={<GalleryStatsSection images={images} usageMap={usageMap} />}
        filters={
          <GalleryFiltersSection
            categoryOptions={categoryOptions}
            filters={filters}
            onSetAspect={(value) => setFilters({ aspect: value })}
            onSetCategory={(value) => setFilters({ category: value })}
            onSetStatus={(value) => setFilters({ status: value })}
            onSetUploadDate={(value) => setFilters({ uploadDate: value })}
            onSetUsage={(value) => setFilters({ usage: value })}
            onToggleMissingAlt={() =>
              setFilters({ alt: filters.alt === 'missing-alt' ? 'all' : 'missing-alt' })
            }
          />
        }
        bulkActions={
          <GalleryBulkActionsSection
            bulkAltPrefix={bulkAltPrefix}
            bulkCategory={bulkCategory}
            onApplyMetadata={() => {
              void applyBulkMetadata();
            }}
            onArchiveSelected={() =>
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
                      selectedArchivedCount > 0 && selectedArchivedCount === selectedImages.length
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
            onBulkAltPrefixChange={setBulkAltPrefix}
            onBulkCategoryChange={setBulkCategory}
            onClear={() => setSelectedIds([])}
            onExportSelected={() => {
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
            onRestoreSelected={async () => {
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
            selectedArchivedCount={selectedArchivedCount}
            selectedCount={selectedIds.length}
            selectedImagesCount={selectedImages.length}
          />
        }
        table={
          <Card className="admin-panel-card">
            <CardContent className="p-0">
              <AdminDataTable
                columns={columns}
                data={filteredImages}
                emptyMessage="No media assets match the current filters."
              />
            </CardContent>
          </Card>
        }
      />

      <GalleryDetailDrawer
        draft={draft}
        isSaving={isSaving}
        onArchiveOrRestore={() => {
          if (!selectedImage) {
            return;
          }

          void (selectedImage.isDeleted ? restoreImage(selectedImage) : deleteImage(selectedImage));
        }}
        onClose={() => setSelectedImageId(null)}
        onPurge={() => {
          if (selectedImage?.isDeleted) {
            void deleteImage(selectedImage);
          }
        }}
        onSave={() => {
          void saveImage();
        }}
        selectedImage={selectedImage}
        setDraft={setDraft}
        usageLabels={selectedImage ? (usageMap.get(selectedImage.url) ?? []) : []}
      />
      {confirmDialog}
    </>
  );
}
