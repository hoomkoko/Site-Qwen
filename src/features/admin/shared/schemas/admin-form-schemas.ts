import { z } from 'zod';

/* ------------------------------------------------------------------ */
/*  Shared admin form schemas                                         */
/* ------------------------------------------------------------------ */

export const adminSlugSchema = z
  .string()
  .min(2, 'Slug must be at least 2 characters')
  .max(200)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Slug may only contain lowercase letters, numbers, and hyphens'
  );

export const adminSeoSchema = z.object({
  seoTitle: z.string().max(70, 'SEO title should be under 70 characters').optional().nullable(),
  seoDescription: z
    .string()
    .max(160, 'SEO description should be under 160 characters')
    .optional()
    .nullable(),
  seoKeywords: z.array(z.string()).optional().nullable(),
  canonicalUrl: z.string().url('Must be a valid URL').optional().nullable(),
});

export const adminMediaSchema = z.object({
  mainImage: z.string().min(1, 'Main image is required').optional().nullable(),
  gallery: z.array(z.string()).optional().nullable(),
  thumbnail: z.string().optional().nullable(),
});

export const adminLocalizedTextFieldSchema = z.record(z.string(), z.string()).optional().nullable();

export const adminStatusDraftPublishedValues = ['draft', 'published'] as const;
export const adminStatusDraftPublishedSchema = z.enum(adminStatusDraftPublishedValues);

export const adminStatusActiveArchivedValues = ['active', 'archived'] as const;
export const adminStatusActiveArchivedSchema = z.enum(adminStatusActiveArchivedValues);

/* ------------------------------------------------------------------ */
/*  Zod → AdminErrorResponse adapter                                   */
/* ------------------------------------------------------------------ */

import type { AdminFieldErrors } from '@/features/admin/shared/types';
import { ZodError } from 'zod';

export function zodFieldErrors(err: ZodError): AdminFieldErrors {
  const errors: AdminFieldErrors = {};

  for (const issue of err.issues) {
    const path = issue.path.join('.');
    if (!errors[path]) {
      errors[path] = [];
    }
    errors[path].push(issue.message);
  }

  return errors;
}
