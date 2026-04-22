import { notFound } from 'next/navigation';

import { OptionStudioEditorForm } from '@/components/studio/option-studio-editor-form';
import { ControlPageHeader } from '@/components/ui/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { normalizeOptionEditorSectionId } from '@/lib/option-editor-sections';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getSuperAdminTourStudio } from '@/lib/super-admin-studio-data';

interface PageProps {
  params: Promise<{ tourId: string; optionId: string }>;
  searchParams: Promise<{ optionSection?: string }>;
}

export default async function EditTourOptionPage({ params, searchParams }: PageProps) {
  await requireSuperAdminSurfaceAccess('tours');
  const { tourId, optionId } = await params;
  const feedback = await searchParams;

  const studio = await getSuperAdminTourStudio(tourId).catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (studio instanceof AdminGatewayError) {
    return (
      <div className="cp-page ts-option-page">
        <ControlPageHeader
          eyebrow="Tours / Options"
          title="Edit option"
          description={studio.message}
        />
      </div>
    );
  }

  if (!studio) notFound();

  const option = studio.options.find((item) => item.id === optionId);
  if (!option) notFound();

  return (
    <div className="cp-page ts-option-page">
      <OptionStudioEditorForm
        tourId={studio.tour.id}
        option={option}
        optionCount={studio.options.length}
        datePlans={studio.datePlans}
        ageRanges={studio.ageRanges}
        seasonPresets={studio.seasonPresets}
        initialSection={normalizeOptionEditorSectionId(feedback.optionSection)}
      />
    </div>
  );
}
