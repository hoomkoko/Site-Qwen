import { getTourEditorReferenceData } from '@/lib/super-admin-studio-data';

import { NewTourWizard } from './new-tour-wizard';

export const metadata = {
  title: 'New Tour — SeaLand',
};

export default async function NewTourStudioPage() {
  const references = await getTourEditorReferenceData();
  return <NewTourWizard references={references} />;
}
