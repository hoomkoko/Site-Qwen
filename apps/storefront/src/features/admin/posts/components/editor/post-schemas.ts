'use client';

import { z } from 'zod';

export const postBasicsSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  slug: z
    .string()
    .min(2, 'Slug must be at least 2 characters')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug may only contain lowercase letters, numbers, and hyphens'
    ),
  status: z.enum(['draft', 'published', 'trashed']),
  categories: z.array(z.string()).optional().default([]),
  location: z.string().optional().default(''),
  author: z.string().optional().default('Admin'),
  date: z.string().optional().default(''),
});

export const postMediaSchema = z.object({
  image: z.string().min(1, 'Featured image is required'),
  og_image: z.string().optional().default(''),
});

export const postSeoSchema = z.object({
  meta_description: z
    .string()
    .max(160, 'Meta description should be under 160 characters')
    .optional()
    .default(''),
  focus_keyphrase: z.string().optional().default(''),
  canonical_url: z.string().url('Must be a valid URL').optional().nullable().or(z.literal('')),
  seo_score: z.string().optional().default('needs_improvement'),
  readability_score: z.string().optional().default('needs_improvement'),
  is_cornerstone: z.boolean().default(false),
});

export type PostBasicsForm = z.infer<typeof postBasicsSchema>;
export type PostMediaForm = z.infer<typeof postMediaSchema>;
export type PostSeoForm = z.infer<typeof postSeoSchema>;
