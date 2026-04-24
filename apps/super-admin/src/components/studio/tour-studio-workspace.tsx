'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import type { MediaPickerAsset } from '@/components/feature/media/media-picker-field';
import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import { TourStudioEditorForm } from './tour-studio-editor-form';
import { DEFAULT_TOUR_STUDIO_SECTION, type TourStudioSection } from './tour-studio-sections';

export function TourStudioWorkspace({
  studio,
  mediaAssets,
  initialSection,
  showPhase3Nav = true,
}: {
  studio: SuperAdminTourStudio;
  mediaAssets?: MediaPickerAsset[];
  initialSection?: TourStudioSection;
  showPhase3Nav?: boolean;
}) {
  const router = useRouter();
  void showPhase3Nav;

  const initialFocusedSection = initialSection ?? DEFAULT_TOUR_STUDIO_SECTION;
  const [focusedSection, setFocusedSection] = useState<TourStudioSection>(initialFocusedSection);

  const handleOpenOptions = useCallback(
    () => router.push(`/tours/${studio.tour.id}/options/new`),
    [router, studio.tour.id]
  );
  const handleOpenOption = useCallback(
    (optionId: string) => router.push(`/tours/${studio.tour.id}/options/${optionId}`),
    [router, studio.tour.id]
  );
  const handleSaveSuccess = useCallback(() => {
    router.refresh();
  }, [router]);

  return (
    <div className="ts-workspace">
      <div className="ts-body">
        <main className="ts-overview">
          <TourStudioEditorForm
            studio={studio}
            mediaAssets={mediaAssets}
            requestedSection={focusedSection}
            showInternalHeader={false}
            showInternalSectionNav={false}
            onSectionChange={setFocusedSection}
            onSaveSuccess={handleSaveSuccess}
            onOpenOptions={(optionId) =>
              optionId ? handleOpenOption(optionId) : handleOpenOptions()
            }
          />
        </main>
      </div>
    </div>
  );
}
