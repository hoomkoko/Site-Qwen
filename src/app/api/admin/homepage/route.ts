export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireAdmin, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';

function parseStoredHeroImages(raw?: string | null) {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (value): value is string => typeof value === 'string' && value.trim().length > 0
        )
      : [];
  } catch {
    return [];
  }
}

function parseStoredIds(raw?: string | null) {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (value): value is string => typeof value === 'string' && value.trim().length > 0
        )
      : [];
  } catch {
    return [];
  }
}

export async function GET() {
  try {
    await requireAdmin();

    const [settings, featuredTours, featuredReviews, destinations] = await Promise.all([
      prisma.siteSetting.findMany({
        where: {
          key: {
            in: [
              'hero_title',
              'hero_subtitle',
              'hero_gallery_category',
              'hero_image_mode',
              'hero_image_urls',
              'homepage_meta_title',
              'homepage_meta_description',
              'homepage_preview_state',
              'homepage_hidden_destination_ids',
            ],
          },
        },
      }),
      prisma.tour.findMany({
        where: { isFeatured: true },
        orderBy: [{ rating: 'desc' }, { reviewCount: 'desc' }],
        take: 8,
        select: {
          id: true,
          title: true,
          slug: true,
          mainImage: true,
          price: true,
          rating: true,
          reviewCount: true,
          status: true,
          category: { select: { id: true, name: true } },
          location: { select: { id: true, name: true } },
        },
      }),
      prisma.review.findMany({
        where: { isFeatured: true },
        orderBy: [{ verified: 'desc' }, { createdAt: 'desc' }],
        take: 12,
        include: {
          user: { select: { id: true, name: true } },
          tour: { select: { id: true, title: true, slug: true } },
          ratings: true,
        },
      }),
      prisma.destination.findMany({
        orderBy: { orderIndex: 'asc' },
      }),
    ]);

    const settingsMap = Object.fromEntries(settings.map((setting) => [setting.key, setting.value]));

    const hiddenDestinationIds = parseStoredIds(settingsMap.homepage_hidden_destination_ids);

    return successResponse({
      hero: {
        title: settingsMap.hero_title ?? '',
        subtitle: settingsMap.hero_subtitle ?? '',
        imageMode: settingsMap.hero_image_mode === 'custom' ? 'custom' : 'category',
        galleryCategory: settingsMap.hero_gallery_category ?? 'fotolar',
        imageUrls: parseStoredHeroImages(settingsMap.hero_image_urls),
        metaTitle: settingsMap.homepage_meta_title ?? '',
        metaDescription: settingsMap.homepage_meta_description ?? '',
        previewState: settingsMap.homepage_preview_state === 'draft' ? 'draft' : 'live',
      },
      featuredTours,
      featuredReviews: featuredReviews.map((review) => ({
        ...review,
        ratings: review.ratings,
        sourceLabel: review.verified ? 'Verified booking' : 'Internal review',
      })),
      destinations: destinations.map((destination) => ({
        ...destination,
        isVisible: !hiddenDestinationIds.includes(destination.id),
      })),
      insights: {
        featuredTourCount: featuredTours.length,
        featuredReviewCount: featuredReviews.length,
        destinationCount: destinations.length,
        visibleDestinationCount: destinations.filter(
          (destination) => !hiddenDestinationIds.includes(destination.id)
        ).length,
      },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await requireAdmin();

    const body = await req.json();
    const hero = body?.hero as
      | {
          title?: string;
          subtitle?: string;
          imageMode?: 'category' | 'custom';
          galleryCategory?: string;
          imageUrls?: string[];
          metaTitle?: string;
          metaDescription?: string;
          previewState?: 'draft' | 'live';
        }
      | undefined;
    const featuredTourIds = Array.isArray(body?.featuredTourIds)
      ? body.featuredTourIds.filter((value: unknown): value is string => typeof value === 'string')
      : undefined;
    const featuredReviewIds = Array.isArray(body?.featuredReviewIds)
      ? body.featuredReviewIds.filter(
          (value: unknown): value is string => typeof value === 'string'
        )
      : undefined;
    const destinationOrderIds = Array.isArray(body?.destinationOrderIds)
      ? body.destinationOrderIds.filter(
          (value: unknown): value is string => typeof value === 'string'
        )
      : undefined;
    const visibleDestinationIds = Array.isArray(body?.visibleDestinationIds)
      ? body.visibleDestinationIds.filter(
          (value: unknown): value is string => typeof value === 'string'
        )
      : undefined;

    await prisma.$transaction(async (tx) => {
      if (hero) {
        const heroEntries: Array<[string, string]> = [
          ['hero_title', hero.title ?? ''],
          ['hero_subtitle', hero.subtitle ?? ''],
          ['hero_gallery_category', hero.galleryCategory ?? 'fotolar'],
          ['hero_image_mode', hero.imageMode ?? 'category'],
          ['hero_image_urls', JSON.stringify(hero.imageUrls ?? [])],
          ['homepage_meta_title', hero.metaTitle ?? ''],
          ['homepage_meta_description', hero.metaDescription ?? ''],
          ['homepage_preview_state', hero.previewState ?? 'live'],
        ];

        await Promise.all(
          heroEntries.map(([key, value]) =>
            tx.siteSetting.upsert({
              where: { key },
              update: { value },
              create: { key, value },
            })
          )
        );
      }

      if (featuredTourIds) {
        await tx.tour.updateMany({
          where: { isFeatured: true, id: { notIn: featuredTourIds } },
          data: { isFeatured: false },
        });

        await tx.tour.updateMany({
          where: { id: { in: featuredTourIds } },
          data: { isFeatured: true },
        });
      }

      if (featuredReviewIds) {
        await tx.review.updateMany({
          where: { isFeatured: true, id: { notIn: featuredReviewIds } },
          data: { isFeatured: false },
        });

        await tx.review.updateMany({
          where: { id: { in: featuredReviewIds } },
          data: { isFeatured: true },
        });
      }

      if (destinationOrderIds) {
        await Promise.all(
          destinationOrderIds.map((id: string, index: number) =>
            tx.destination.update({
              where: { id },
              data: { orderIndex: index },
            })
          )
        );
      }

      if (visibleDestinationIds) {
        const allDestinations = await tx.destination.findMany({
          select: { id: true },
        });
        const hiddenDestinationIds = allDestinations
          .map((destination) => destination.id)
          .filter((id) => !visibleDestinationIds.includes(id));

        await tx.siteSetting.upsert({
          where: { key: 'homepage_hidden_destination_ids' },
          update: { value: JSON.stringify(hiddenDestinationIds) },
          create: {
            key: 'homepage_hidden_destination_ids',
            value: JSON.stringify(hiddenDestinationIds),
          },
        });
      }
    });

    return GET();
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
