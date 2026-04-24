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

function getLoadErrorMessage(error: unknown) {
  if (error instanceof AdminGatewayError) {
    return error.message;
  }

  return 'Tour Studio could not prepare this tour record. The error has been logged with the requested tour identifier.';
}

function TourStudioLoadError({ title, description }: { title: string; description: string }) {
  return (
    <div className="cp-page">
      <ControlPageHeader
        eyebrow="Tours / Studio"
        title="Tour editor"
        description="Tour data is currently unavailable."
      />
      <ErrorState title={title} description={description} />
    </div>
  );
}

export default async function TourStudioPageContent({ params, searchParams }: TourStudioPageProps) {
  const accessResult = await requireSuperAdminSurfaceAccess('tours').catch((error) => error);

  if (accessResult instanceof AdminGatewayError) {
    return (
      <TourStudioLoadError title="Admin gateway unavailable" description={accessResult.message} />
    );
  }

  if (accessResult instanceof Error) {
    throw accessResult;
  }

  const { tourId } = await params;
  const feedback = await searchParams;
  const requestedSection: TourStudioSection | undefined = resolveTourStudioSection(
    feedback.section
  );

  const studio = await getSuperAdminTourStudio(tourId).catch((error) => {
    console.error('TOUR_STUDIO_LOAD_FAILED', {
      tourId,
      message: error instanceof Error ? error.message : 'Unknown error',
      name: error instanceof Error ? error.name : typeof error,
    });
    return error instanceof Error ? error : new Error('Unknown Tour Studio load failure.');
  });

  if (studio instanceof Error) {
    return (
      <TourStudioLoadError
        title={studio instanceof AdminGatewayError ? 'Tour unavailable' : 'Tour data error'}
        description={getLoadErrorMessage(studio)}
      />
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
