import { redirect } from 'next/navigation';

export default async function TaxonomyDestinationsRedirect({
  searchParams,
}: {
  searchParams: Promise<{
    selected?: string;
    taxonomyStatus?: string;
    taxonomyMessage?: string;
  }>;
}) {
  const params = await searchParams;
  const qs = new URLSearchParams();
  qs.set('pane', 'destinations');
  if (params.selected) qs.set('destination', params.selected);
  if (params.taxonomyStatus) qs.set('taxonomyStatus', params.taxonomyStatus);
  if (params.taxonomyMessage) qs.set('taxonomyMessage', params.taxonomyMessage);
  redirect(`/taxonomy?${qs.toString()}`);
}
