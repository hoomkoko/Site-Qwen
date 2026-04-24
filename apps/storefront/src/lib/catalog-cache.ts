import { revalidatePath } from 'next/cache';

import { prisma } from '@/lib/prisma';

type TourLookupClient = {
  tour: {
    findUnique(args: {
      where: { id: string };
      select: { id: true; slug: true };
    }): Promise<{ id: string; slug: string | null } | null>;
  };
};

function normalizeSlug(value: string | null | undefined) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

export async function revalidateTourPublicSurfaces(
  tourId: string,
  client: TourLookupClient = prisma
) {
  const tour = await client.tour.findUnique({
    where: { id: tourId },
    select: { id: true, slug: true },
  });
  const slug = normalizeSlug(tour?.slug);

  revalidatePath('/');
  revalidatePath('/tours');
  revalidatePath(`/tours/${tourId}`);
  revalidatePath(`/api/tours/${tourId}`);
  revalidatePath(`/api/tours/${tourId}/availability`);

  if (slug && slug !== tourId) {
    revalidatePath(`/tours/${slug}`);
    revalidatePath(`/api/tours/${slug}`);
    revalidatePath(`/api/tours/${slug}/availability`);
  }
}
