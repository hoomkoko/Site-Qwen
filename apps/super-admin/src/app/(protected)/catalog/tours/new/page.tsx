import { getTourEditorReferenceData } from '@/lib/super-admin-studio-data';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

import { NewTourWizard } from './new-tour-wizard';

export const metadata = {
  title: 'New Tour - SeaLand',
};

export default async function NewTourStudioPage() {
  await requireSuperAdminSurfaceAccess('tours');
  const references = await getTourEditorReferenceData();
  return <NewTourWizard references={references} />;
}
