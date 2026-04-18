import { notFound } from 'next/navigation';

import { ControlPageHeader, ErrorState } from '@/components/workspace/control-plane-primitives';
import { TourStudioWorkspace } from '@/components/studio/tour-studio-workspace';
import type { TourStudioSection } from '@/components/studio/tour-studio-editor-form';
import { resolveStudioTab } from '@/components/studio/tour-studio-tab-defs';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getSuperAdminTourStudio } from '@/lib/super-admin-studio-data';
import { getMediaLibraryData, getSuperAdminMigrationFlags } from '@/lib/super-admin-control-data';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

const STUDIO_SECTIONS = new Set([
  'basics',
  'media',
  'itinerary',
  'meeting-point',
  'pricing-availability',
  'options',
  'preview',
  'homepage-merchandising',
  'taxonomy',
  'commercials',
  'logistics',
  'content',
  'quality',
  'seo',
  'publish',
]);

interface TourStudioPageProps {
  params: Promise<{ tourId: string }>;
  searchParams: Promise<{
    actionStatus?: string;
    actionMessage?: string;
    releaseStatus?: string;
    releaseMessage?: string;
    onboarding?: string;
    step?: string;
    section?: string;
    tab?: string;
    optionId?: string;
    createOption?: string;
    preview?: string;
  }>;
}

export default async function TourStudioPageContent({ params, searchParams }: TourStudioPageProps) {
  await requireSuperAdminSurfaceAccess('tours');
  const migrationFlags = getSuperAdminMigrationFlags();

  const { tourId } = await params;
  const feedback = await searchParams;
  const feedbackStatusValue = feedback.actionStatus ?? feedback.releaseStatus;
  const feedbackMessageValue = feedback.actionMessage ?? feedback.releaseMessage;
  const releaseFeedbackStatus =
    feedbackStatusValue === 'success'
      ? 'success'
      : feedbackStatusValue === 'error'
        ? 'error'
        : null;
  const releaseFeedbackMessage =
    typeof feedbackMessageValue === 'string' && feedbackMessageValue.trim().length > 0
      ? feedbackMessageValue.trim()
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
  const requestedSection: TourStudioSection | undefined =
    typeof feedback.section === 'string' && STUDIO_SECTIONS.has(feedback.section)
      ? (feedback.section as TourStudioSection)
      : feedback.section === 'pricing'
        ? 'pricing-availability'
        : feedback.section === 'experience' || feedback.section === 'itinerary'
          ? 'itinerary'
          : undefined;
  const initialOptionId =
    typeof feedback.optionId === 'string' && feedback.optionId.trim().length > 0
      ? feedback.optionId.trim()
      : null;
  const createOptionInDrawer =
    feedback.createOption === '1' ||
    feedback.createOption === 'true' ||
    feedback.createOption === 'yes';
  const openOptionsDrawer = feedback.section === 'options' || initialOptionId !== null;
  const previewRequested =
    feedback.preview === '1' || feedback.preview === 'true' || feedback.preview === 'yes';
  const initialTab = resolveStudioTab(feedback.tab);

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
      releaseFeedbackStatus={releaseFeedbackStatus}
      releaseFeedbackMessage={releaseFeedbackMessage}
      onboarding={onboarding}
      onboardingStep={onboardingStep}
      initialSection={requestedSection}
      initialTab={initialTab}
      showPhase3Nav={migrationFlags.tourStudioPhase3Nav}
      initialOptionId={initialOptionId}
      createOptionInDrawer={createOptionInDrawer}
      openOptionsDrawer={openOptionsDrawer}
      initialPreviewOpen={previewRequested}
    />
  );
}
