export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  logAudit,
  getClientIp,
  safeJsonParse,
} from '@/lib/api-utils';
import { log } from '@/lib/logger';

const ALLOWED_KEYS = [
  // Hero / Homepage
  'hero_title',
  'hero_subtitle',
  'hero_gallery_category',
  'hero_image_mode',
  'hero_image_urls',
  // General
  'site_name',
  'contact_email',
  'whatsapp_number',
  'phone_number',
  // SEO
  'meta_description',
  'google_analytics_id',
  'google_tag_manager_id',
  // Business
  'default_currency',
  'tursab_license',
  'company_address',
  // Integrations
  'tripadvisor_url',
  'getyourguide_id',
];

const SETTING_DESCRIPTORS: Record<
  string,
  {
    label: string;
    isPublic: boolean;
    source: 'database' | 'environment';
    masked?: boolean;
    envVar?: string | null;
    description: string;
  }
> = {
  site_name: {
    label: 'Site name',
    isPublic: true,
    source: 'database',
    description: 'Brand label used in public chrome and metadata fallbacks.',
  },
  contact_email: {
    label: 'Contact email',
    isPublic: true,
    source: 'database',
    description: 'Primary public support inbox.',
  },
  whatsapp_number: {
    label: 'WhatsApp number',
    isPublic: true,
    source: 'database',
    description: 'Public CTA destination for chat support.',
  },
  phone_number: {
    label: 'Phone number',
    isPublic: true,
    source: 'database',
    description: 'Callback and customer support number.',
  },
  meta_description: {
    label: 'Default meta description',
    isPublic: true,
    source: 'database',
    description: 'Default SEO description shown on public pages.',
  },
  google_analytics_id: {
    label: 'Google Analytics ID',
    isPublic: true,
    source: process.env.NEXT_PUBLIC_GA_ID ? 'environment' : 'database',
    envVar: process.env.NEXT_PUBLIC_GA_ID ? 'NEXT_PUBLIC_GA_ID' : null,
    description: 'Tracking identifier used in the public storefront.',
  },
  google_tag_manager_id: {
    label: 'Google Tag Manager ID',
    isPublic: true,
    source: process.env.NEXT_PUBLIC_GTM_ID ? 'environment' : 'database',
    envVar: process.env.NEXT_PUBLIC_GTM_ID ? 'NEXT_PUBLIC_GTM_ID' : null,
    description: 'Container identifier for public tag delivery.',
  },
  default_currency: {
    label: 'Default currency',
    isPublic: true,
    source: 'database',
    description: 'Default storefront currency code.',
  },
  tursab_license: {
    label: 'TURSAB license',
    isPublic: true,
    source: 'database',
    description: 'Compliance credential shown on public trust surfaces.',
  },
  company_address: {
    label: 'Company address',
    isPublic: true,
    source: 'database',
    description: 'Public business address shown on contact and trust sections.',
  },
  tripadvisor_url: {
    label: 'TripAdvisor URL',
    isPublic: true,
    source: 'database',
    description: 'External review profile link used in public trust modules.',
  },
  getyourguide_id: {
    label: 'GetYourGuide partner ID',
    isPublic: false,
    source: 'database',
    masked: true,
    description: 'Partner identifier used by growth operations and channel setup.',
  },
};

// GET /api/admin/settings — list all settings (admin only)
export async function GET() {
  try {
    await requireAdminCapability('settings:manage');
    const [settings, history] = await Promise.all([
      prisma.siteSetting.findMany(),
      prisma.auditLog.findMany({
        where: { targetType: 'SiteSetting', action: 'UPDATE_SETTINGS' },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ]);
    const map: Record<string, string> = {};
    for (const s of settings) map[s.key] = s.value;
    const descriptors = Object.fromEntries(
      settings.map((setting) => [
        setting.key,
        {
          ...(SETTING_DESCRIPTORS[setting.key] ?? {
            label: setting.key,
            isPublic: false,
            source: 'database' as const,
            description: 'Custom stored site setting.',
          }),
          updatedAt: setting.updatedAt.toISOString(),
        },
      ])
    );
    return successResponse({ settings: map, descriptors, history });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'SETTINGS_GET_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// PATCH /api/admin/settings — upsert multiple settings (admin only)
export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('settings:manage');
    const body = await safeJsonParse(req);

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return errorResponse('Body must be a key-value object', 400);
    }

    const entries = Object.entries(body).filter(
      ([key, val]) => ALLOWED_KEYS.includes(key) && typeof val === 'string'
    );

    if (entries.length === 0) {
      return errorResponse('No valid settings provided', 400);
    }

    const existingSettings = await prisma.siteSetting.findMany({
      where: { key: { in: entries.map(([key]) => key) } },
    });
    const existingMap = Object.fromEntries(
      existingSettings.map((setting) => [setting.key, setting.value])
    );
    const before = Object.fromEntries(entries.map(([key]) => [key, existingMap[key] ?? '']));
    const after = Object.fromEntries(entries.map(([key, value]) => [key, value]));

    await prisma.$transaction(
      entries.map(([key, value]) =>
        prisma.siteSetting.upsert({
          where: { key },
          update: { value: value as string },
          create: { key, value: value as string },
        })
      )
    );

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_SETTINGS',
      targetType: 'SiteSetting',
      targetId: 'bulk',
      metadata: { keys: entries.map(([k]) => k), before, after },
      ip: getClientIp(req as unknown as NextRequest),
    });

    const [settings, history] = await Promise.all([
      prisma.siteSetting.findMany(),
      prisma.auditLog.findMany({
        where: { targetType: 'SiteSetting', action: 'UPDATE_SETTINGS' },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ]);
    const map: Record<string, string> = {};
    for (const s of settings) map[s.key] = s.value;
    const descriptors = Object.fromEntries(
      settings.map((setting) => [
        setting.key,
        {
          ...(SETTING_DESCRIPTORS[setting.key] ?? {
            label: setting.key,
            isPublic: false,
            source: 'database' as const,
            description: 'Custom stored site setting.',
          }),
          updatedAt: setting.updatedAt.toISOString(),
        },
      ])
    );
    return successResponse({ settings: map, descriptors, history });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'SETTINGS_PATCH_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
