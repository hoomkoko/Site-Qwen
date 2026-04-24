'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCcw, Trash2, UploadCloud } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { galleryApi, getCsrfToken, type ApiGalleryImage } from '@/lib/api-client';

type UploadQueueStatus = 'queued' | 'uploading' | 'success' | 'error';

type UploadQueueItem = {
  id: string;
  file: File;
  status: UploadQueueStatus;
  progress: number;
  error?: string;
  uploadedImage?: ApiGalleryImage;
};

function getDefaultAltText(file: File) {
  return file.name
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
}

type UploadApiResponse = {
  url?: string;
  mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
  width?: number;
  height?: number;
  fileSize?: number;
  mimeType?: string;
  uploadSource?: string;
  error?: string;
};

export function AdminUploadQueue({
  defaultCategory = 'uploads',
  defaultAuthor = 'Admin upload',
  title = 'Upload media',
  description = 'Drop files here or choose images/videos to add them to the shared media library.',
  className,
  onUploaded,
}: {
  defaultCategory?: string;
  defaultAuthor?: string;
  title?: string;
  description?: string;
  className?: string;
  onUploaded?: (images: ApiGalleryImage[]) => void;
}) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const [isDragActive, setIsDragActive] = useState(false);

  const uploadSingle = useCallback(
    async (item: UploadQueueItem) => {
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id
            ? { ...entry, status: 'uploading', progress: 0, error: undefined }
            : entry
        )
      );

      try {
        const uploadResult = await new Promise<UploadApiResponse>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          const formData = new FormData();
          formData.append('file', item.file);

          xhr.open('POST', '/api/upload');
          xhr.withCredentials = true;

          const csrfToken = getCsrfToken();
          if (csrfToken) {
            xhr.setRequestHeader('x-csrf-token', csrfToken);
          }

          xhr.upload.onprogress = (event) => {
            if (!event.lengthComputable) {
              return;
            }

            const nextProgress = Math.min(99, Math.round((event.loaded / event.total) * 100));
            setItems((current) =>
              current.map((entry) =>
                entry.id === item.id ? { ...entry, progress: nextProgress } : entry
              )
            );
          };

          xhr.onerror = () => {
            reject(new Error('Network error while uploading the file.'));
          };

          xhr.onload = () => {
            let payload: UploadApiResponse = {};
            try {
              payload = JSON.parse(xhr.responseText || '{}') as UploadApiResponse;
            } catch {
              payload = {};
            }

            if (xhr.status >= 200 && xhr.status < 300 && payload.url) {
              resolve(payload);
              return;
            }

            reject(new Error(payload.error || 'Upload failed.'));
          };

          xhr.send(formData);
        });

        if (!uploadResult.url) {
          throw new Error('Upload completed without a usable media URL.');
        }

        const uploadedImage = await galleryApi.create({
          url: uploadResult.url,
          mediaType:
            uploadResult.mediaType ?? (item.file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE'),
          alt: getDefaultAltText(item.file),
          category: defaultCategory,
          author: defaultAuthor,
          width: uploadResult.width ?? null,
          height: uploadResult.height ?? null,
          fileSize: uploadResult.fileSize ?? null,
          mimeType: uploadResult.mimeType ?? null,
          uploadSource: uploadResult.uploadSource ?? 'admin-upload',
        });

        setItems((current) =>
          current.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  status: 'success',
                  progress: 100,
                  error: undefined,
                  uploadedImage,
                }
              : entry
          )
        );

        await queryClient.invalidateQueries({ queryKey: adminQueryKeys.gallery.all });
        onUploaded?.([uploadedImage]);
      } catch (error) {
        setItems((current) =>
          current.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  status: 'error',
                  progress: 0,
                  error:
                    error instanceof Error
                      ? error.message
                      : 'The file could not be uploaded. Please try again.',
                }
              : entry
          )
        );
      }
    },
    [defaultAuthor, defaultCategory, onUploaded, queryClient]
  );

  useEffect(() => {
    if (items.some((item) => item.status === 'uploading')) {
      return;
    }

    const nextQueuedItem = items.find((item) => item.status === 'queued');
    if (!nextQueuedItem) {
      return;
    }

    void uploadSingle(nextQueuedItem);
  }, [items, uploadSingle]);

  const addFiles = useCallback((files: FileList | File[]) => {
    const nextItems = Array.from(files)
      .filter((file) => file.type.startsWith('image/') || file.type.startsWith('video/'))
      .map<UploadQueueItem>((file) => ({
        id: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`,
        file,
        status: 'queued',
        progress: 0,
      }));

    if (nextItems.length === 0) {
      return;
    }

    setItems((current) => [...current, ...nextItems]);
  }, []);

  const completedCount = useMemo(
    () => items.filter((item) => item.status === 'success').length,
    [items]
  );
  const failedCount = useMemo(
    () => items.filter((item) => item.status === 'error').length,
    [items]
  );

  return (
    <div className={cn('rounded-2xl border border-slate-200 bg-white p-4', className)}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
            <p className="mt-1 text-xs text-slate-500">{description}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{completedCount} uploaded</Badge>
            <Badge variant={failedCount > 0 ? 'destructive' : 'outline'}>
              {failedCount} failed
            </Badge>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={(event) => {
            if (event.target.files?.length) {
              addFiles(event.target.files);
            }
            event.target.value = '';
          }}
        />

        <div
          role="button"
          tabIndex={0}
          className={cn(
            'rounded-2xl border border-dashed px-4 py-6 text-center transition',
            isDragActive
              ? 'border-primary bg-primary/5'
              : 'border-slate-300 bg-slate-50 hover:border-slate-400'
          )}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragActive(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setIsDragActive(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setIsDragActive(false);
            if (event.dataTransfer.files?.length) {
              addFiles(event.dataTransfer.files);
            }
          }}
        >
          <div className="flex flex-col items-center gap-3">
            <div className="rounded-full bg-slate-900 p-3 text-white">
              <UploadCloud className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-900">
                Drop images/videos here or choose files
              </p>
              <p className="text-xs text-slate-500">
                Files are uploaded one by one with progress, retry, and metadata capture.
              </p>
            </div>
            <Button type="button" variant="outline" size="sm">
              Choose media
            </Button>
          </div>
        </div>

        {items.length > 0 ? (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="rounded-2xl border border-slate-200 px-4 py-3">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {item.file.name}
                      </p>
                      {item.status === 'success' ? (
                        <Badge variant="secondary">
                          <CheckCircle2 className="mr-1 size-3" />
                          Uploaded
                        </Badge>
                      ) : null}
                      {item.status === 'error' ? (
                        <Badge variant="destructive">
                          <AlertTriangle className="mr-1 size-3" />
                          Failed
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {Math.max(1, Math.round(item.file.size / 1024))} KB
                      {item.uploadedImage?.url ? ` • ${item.uploadedImage.url}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {item.status === 'error' ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setItems((current) =>
                            current.map((entry) =>
                              entry.id === item.id
                                ? { ...entry, status: 'queued', progress: 0, error: undefined }
                                : entry
                            )
                          )
                        }
                      >
                        <RefreshCcw className="mr-1 size-3.5" />
                        Retry
                      </Button>
                    ) : null}

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setItems((current) => current.filter((entry) => entry.id !== item.id))
                      }
                    >
                      <Trash2 className="mr-1 size-3.5" />
                      Remove
                    </Button>
                  </div>
                </div>

                {item.status === 'uploading' || item.status === 'success' ? (
                  <div className="mt-3 space-y-2">
                    <Progress value={item.progress} className="h-2" />
                    <p className="text-xs text-slate-500">
                      {item.status === 'success'
                        ? 'Upload complete and added to the media library.'
                        : `Uploading... ${item.progress}%`}
                    </p>
                  </div>
                ) : null}

                {item.error ? <p className="mt-3 text-xs text-rose-600">{item.error}</p> : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
