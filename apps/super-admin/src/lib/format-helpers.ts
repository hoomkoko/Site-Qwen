/**
 * Shared formatting utilities for the super-admin workspace.
 */

/**
 * Formats a byte count into a human-readable file size string.
 * Handles bytes, kilobytes, and megabytes correctly (no "0 KB" for small files).
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
