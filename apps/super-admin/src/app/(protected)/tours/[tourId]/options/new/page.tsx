import { notFound } from 'next/navigation';

import { OptionStudioEditorForm } from '@/components/studio/option-studio-editor-form';
import { ControlPageHeader } from '@/components/ui/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { createEmptyOptionCard, getSuperAdminTourStudio } from '@/lib/super-admin-studio-data';

interface PageProps {
  params: Promise<{ tourId: string }>;
}

export default async function NewTourOptionPage({ params }: PageProps) {
  await requireSuperAdminSurfaceAccess('tours');
  const { tourId } = await params;

  const studio = await getSuperAdminTourStudio(tourId).catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (studio instanceof AdminGatewayError) {
    return (
      <div className="cp-page ts-option-page">
        <ControlPageHeader
          eyebrow="Tours / Options"
          title="Create option"
          description={studio.message}
        />
      </div>
    );
  }

  if (!studio) notFound();

  const option = createEmptyOptionCard({
    isDefault: studio.options.length === 0,
    price: 0,
  });

  return (
    <div className="cp-page ts-option-page">
      <OptionStudioEditorForm
        tourId={studio.tour.id}
        option={option}
        optionCount={studio.options.length}
        datePlans={studio.datePlans}
        ageRanges={studio.ageRanges}
        seasonPresets={studio.seasonPresets}
      />
    </div>
  );
}
