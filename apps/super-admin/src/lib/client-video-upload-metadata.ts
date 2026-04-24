export interface ClientVideoUploadMetadata {
  name: string;
  size: number;
  lastModified: number;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
}

function isVideoFile(file: File) {
  return (
    file.type.toLowerCase().startsWith('video/') || /\.(mp4|mov|webm|ogg|ogv|m4v)$/i.test(file.name)
  );
}

function normalizeVideoMetric(value: number | null | undefined) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Number(value.toFixed(2))
    : null;
}

function withFallbackMetadata(file: File): ClientVideoUploadMetadata {
  return {
    name: file.name,
    size: file.size,
    lastModified: file.lastModified,
    width: null,
    height: null,
    durationSeconds: null,
  };
}

async function readSingleVideoMetadata(file: File): Promise<ClientVideoUploadMetadata> {
  const fallback = withFallbackMetadata(file);

  if (!isVideoFile(file) || typeof document === 'undefined') {
    return fallback;
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      const handleLoadedMetadata = () => {
        cleanup();
        resolve();
      };

      const handleError = () => {
        cleanup();
        reject(new Error('VIDEO_METADATA_UNAVAILABLE'));
      };

      const cleanup = () => {
        video.removeEventListener('loadedmetadata', handleLoadedMetadata);
        video.removeEventListener('error', handleError);
      };

      video.addEventListener('loadedmetadata', handleLoadedMetadata);
      video.addEventListener('error', handleError);
    });

    return {
      ...fallback,
      width: normalizeVideoMetric(video.videoWidth),
      height: normalizeVideoMetric(video.videoHeight),
      durationSeconds: normalizeVideoMetric(video.duration),
    };
  } catch {
    return fallback;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function collectClientVideoUploadMetadata(files: Iterable<File>) {
  return Promise.all(Array.from(files).map((file) => readSingleVideoMetadata(file)));
}
