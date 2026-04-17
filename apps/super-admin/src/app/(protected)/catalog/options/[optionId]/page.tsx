import { notFound, redirect } from 'next/navigation';

import { ControlPageHeader, ErrorState } from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getOptionStudioDetail } from '@/lib/super-admin-studio-data';

export default async function OptionEditorPage({
  params,
}: {
  params: Promise<{ optionId: string }>;
}) {
  const { optionId } = await params;

  const detail = await getOptionStudioDetail(optionId).catch((error) => {
    if (error instanceof AdminGatewayError) {
      return error;
    }

    throw error;
  });

  if (detail instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Catalog / Options"
          title="Option routing unavailable"
          description="The requested option could not be opened in Tour Studio."
        />
        <ErrorState title="Option unavailable" description={detail.message} />
      </div>
    );
  }

  if (!detail) {
    notFound();
  }

  redirect(`/tours/${detail.selectedTour.id}?section=options&optionId=${optionId}`);
}
