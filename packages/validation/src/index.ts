import { z } from 'zod';

export const superAdminRoleValues = [
  'SUPER_ADMIN',
  'MERCHANDISER',
  'CATALOG_MANAGER',
  'FINANCE_VIEWER',
  'QA_MANAGER',
] as const;

export const superAdminRoleSchema = z.enum(superAdminRoleValues);
export const staffLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(120),
});
export const superAdminLoginSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(2).max(60),
  role: superAdminRoleSchema,
  accessCode: z.string().trim().min(3).max(120),
});

export const releaseStateSchema = z.enum(['draft', 'validated', 'published']);

export const publishRequestSchema = z.object({
  entityId: z.string().min(1),
  entityType: z.string().min(1),
  releaseState: releaseStateSchema,
});

export type SuperAdminRole = z.infer<typeof superAdminRoleSchema>;
export type SuperAdminLoginInput = z.infer<typeof superAdminLoginSchema>;
export type StaffLoginInput = z.infer<typeof staffLoginSchema>;
export type PublishRequest = z.infer<typeof publishRequestSchema>;
