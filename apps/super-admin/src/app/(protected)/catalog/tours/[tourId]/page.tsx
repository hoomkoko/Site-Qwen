import { notFound } from 'next/navigation';

import { ControlPageHeader, ErrorState } from '@/components/workspace/control-plane-primitives';
import { TourStudioWorkspace } from '@/components/studio/tour-studio-workspace';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getSuperAdminTourStudio } from '@/lib/super-admin-studio-data';
import { getMediaLibraryData } from '@/lib/super-admin-control-data';

export default async function TourStudioPage({
  params,
  searchParams,
}: {
  params: Promise<{ tourId: string }>;
  searchParams: Promise<{
    releaseStatus?: string;
    releaseMessage?: string;
    onboarding?: string;
    step?: string;
  }>;
}) {
  const { tourId } = await params;
  const feedback = await searchParams;
  const releaseFeedbackStatus =
    feedback.releaseStatus === 'success'
      ? 'success'
      : feedback.releaseStatus === 'error'
        ? 'error'
        : null;
  const releaseFeedbackMessage =
    typeof feedback.releaseMessage === 'string' && feedback.releaseMessage.trim().length > 0
      ? feedback.releaseMessage.trim()
      : null;
  const onboarding =
    feedback.onboarding === '1' || feedback.onboarding === 'true' || feedback.onboarding === 'yes';
  const onboardingStep =
    feedback.step === 'option' ||
    feedback.step === 'media' ||
    feedback.step === 'pricing' ||
    feedback.step === 'studio'
      ? feedback.step
      : 'option';

  const studio = await getSuperAdminTourStudio(tourId).catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (studio instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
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
        }))
    : undefined;

  return (
    <TourStudioWorkspace
      studio={studio}
      mediaAssets={mediaAssets}
      releaseFeedbackStatus={releaseFeedbackStatus}
      releaseFeedbackMessage={releaseFeedbackMessage}
      onboarding={onboarding}
      onboardingStep={onboardingStep}
    />
  );
}
