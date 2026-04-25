import { constants } from 'fs';
import { access, mkdir, readFile, stat, unlink, writeFile } from 'fs/promises';
import { basename, join } from 'path';

function normalizeDirectory(path: string) {
  return path.replace(/[\\/]+$/, '');
}

function dedupeDirectories(paths: string[]) {
  return Array.from(new Set(paths.map(normalizeDirectory)));
}

export function getUploadDirectoryCandidates() {
  const cwd = normalizeDirectory(process.cwd());
  const candidates = [join(/*turbopackIgnore: true*/ process.cwd(), 'public', 'uploads')];

  if (/[\\/]app[\\/]apps[\\/]storefront$/i.test(cwd)) {
    candidates.push(join(/*turbopackIgnore: true*/ process.cwd(), '..', '..', 'public', 'uploads'));
  }

  return dedupeDirectories(candidates);
}

export function getPrimaryUploadDirectory() {
  return getUploadDirectoryCandidates()[0];
}

export async function ensureUploadDirectories(subdirectory?: string) {
  await Promise.all(
    getUploadDirectoryCandidates().map((directory) =>
      mkdir(/*turbopackIgnore: true*/ subdirectory ? join(directory, subdirectory) : directory, {
        recursive: true,
      })
    )
  );
}

export async function writeUploadFile(filename: string, buffer: Buffer, subdirectory?: string) {
  await ensureUploadDirectories(subdirectory);

  await Promise.all(
    getUploadDirectoryCandidates().map((directory) =>
      writeFile(
        /*turbopackIgnore: true*/
        subdirectory ? join(directory, subdirectory, filename) : join(directory, filename),
        buffer
      )
    )
  );
}

export async function findExistingUploadFile(filename: string, subdirectory?: string) {
  for (const directory of getUploadDirectoryCandidates()) {
    const filePath = subdirectory
      ? join(directory, subdirectory, filename)
      : join(directory, filename);

    try {
      await stat(/*turbopackIgnore: true*/ filePath);
      return filePath;
    } catch {
      // Try the next candidate directory.
    }
  }

  return null;
}

export async function readUploadFile(filename: string, subdirectory?: string) {
  const filePath = await findExistingUploadFile(filename, subdirectory);
  if (!filePath) {
    throw new Error('UPLOAD_FILE_NOT_FOUND');
  }

  return {
    filePath,
    buffer: await readFile(/*turbopackIgnore: true*/ filePath),
  };
}

export async function deleteUploadFile(filename: string, subdirectory?: string) {
  await Promise.all(
    getUploadDirectoryCandidates().map((directory) =>
      unlink(
        /*turbopackIgnore: true*/
        subdirectory ? join(directory, subdirectory, filename) : join(directory, filename)
      ).catch(() => {
        /* already gone */
      })
    )
  );
}

export async function getUploadDirectoryHealth() {
  const directories = await Promise.all(
    getUploadDirectoryCandidates().map(async (directory) => {
      try {
        await access(/*turbopackIgnore: true*/ directory, constants.R_OK | constants.W_OK);
        return { path: directory, status: 'writable' as const };
      } catch {
        return { path: directory, status: 'unavailable' as const };
      }
    })
  );

  const writableDirectory =
    directories.find((directory) => directory.status === 'writable')?.path ?? null;

  return {
    directories,
    writableDirectory,
    storage: writableDirectory ? ('writable' as const) : ('unavailable' as const),
  };
}

export function sanitizeUploadFilename(filename: string) {
  return basename(filename);
}
