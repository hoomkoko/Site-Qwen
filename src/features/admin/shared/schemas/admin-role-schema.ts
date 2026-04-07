import { z } from 'zod';

export const adminRoleValues = [
  'CUSTOMER',
  'GUIDE',
  'ADMIN',
  'SUPER_ADMIN',
  'EDITOR',
  'OPERATIONS',
  'FINANCE',
  'CONTENT_MANAGER',
] as const;

export const adminRoleSchema = z.enum(adminRoleValues);

export type AdminRole = z.infer<typeof adminRoleSchema>;
