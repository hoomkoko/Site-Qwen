import { notFound } from 'next/navigation';

import { ControlPageHeader, ErrorState } from '@/components/ui/control-plane-primitives';
import { TourStudioWorkspace } from '@/components/studio/tour-studio-workspace';
import type { TourStudioSection } from '@/components/studio/tour-studio-sections';
import { resolveTourStudioSection } from '@/components/studio/tour-studio-sections';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getSuperAdminTourStudio } from '@/lib/super-admin-studio-data';
import { getMediaLibraryData } from '@/lib/super-admin-control-data';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

interface TourStudioPageProps {
  params: Promise<{ tourId: string }>;
  searchParams: Promise<{
    section?: string;
  }>;
}

export default async function TourStudioPageContent({ params, searchParams }: TourStudioPageProps) {
  await requireSuperAdminSurfaceAccess('tours');

  const { tourId } = await params;
  const feedback = await searchParams;
  const requestedSection: TourStudioSection | undefined = resolveTourStudioSection(
    feedback.section
  );

  const studio = await getSuperAdminTourStudio(tourId).catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (studio instanceof AdminGatewayError) {
    return (
      <div className="cp-page">
        <ControlPageHeader
          eyebrow="Tours / Studio"
          title="Tour editor"
          description="Tour data is currently unavailable."
        />
        <ErrorState title="Tour unavailable" description={studio.message} />
      </div>
    );
  }

  if (!studio) notFound();

  const mediaLibrary = await getMediaLibraryData().catch(() => null);
  const mediaAssets = mediaLibrary
    ? mediaLibrary.images
        .filter((img) => !img.isDeleted)
        .map((img) => ({
          id: img.id,
          url: img.url,
          alt: img.alt,
          category: img.category,
          heroReady: img.heroReady,
          verticalReady: img.verticalReady,
          needsReview: img.needsReview,
          duplicateWatch: img.duplicateWatch,
          usageCount: img.usageCount,
          usageReferences: img.usageReferences,
        }))
    : undefined;

  return (
    <TourStudioWorkspace
      studio={studio}
      mediaAssets={mediaAssets}
      initialSection={requestedSection}
    />
  );
}
