import { getTourEditorReferenceData } from '@/lib/super-admin-studio-data';
import { getMediaLibraryData } from '@/lib/super-admin-control-data';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

import { NewTourWizard } from '../../catalog/tours/new/new-tour-wizard';

export const metadata = {
  title: 'New Tour - SeaLand',
};

export default async function NewTourStudioPageContent() {
  await requireSuperAdminSurfaceAccess('tours');
  const [references, mediaLibrary] = await Promise.all([
    getTourEditorReferenceData(),
    getMediaLibraryData().catch(() => null),
  ]);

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

  return <NewTourWizard references={references} mediaAssets={mediaAssets} />;
}
