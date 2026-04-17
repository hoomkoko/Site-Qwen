import { redirect } from 'next/navigation';

import { AdminGatewayError } from '@/lib/admin-gateway';
import { getOptionsStudioWorkspace } from '@/lib/super-admin-studio-data';

function buildTourStudioOptionsHref(tourId: string, optionId?: string, createOption?: boolean) {
  const params = new URLSearchParams({ section: 'options' });

  if (optionId) {
    params.set('optionId', optionId);
  }

  if (createOption) {
    params.set('createOption', '1');
  }

  return `/tours/${tourId}?${params.toString()}`;
}

export default async function OptionsStudioPageRedirect({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; tour?: string; option?: string; create?: string }>;
}) {
  const params = await searchParams;

  if (params.tour) {
    redirect(buildTourStudioOptionsHref(params.tour, params.option, params.create === '1'));
  }

  const workspace = await getOptionsStudioWorkspace({
    tourId: params.tour,
    optionId: params.option,
    query: params.query,
  }).catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (workspace instanceof AdminGatewayError || !workspace) {
    redirect('/tours');
  }

  redirect(
    buildTourStudioOptionsHref(
      workspace.selectedTour.id,
      params.option ?? workspace.selectedOption?.id,
      params.create === '1'
    )
  );
}
