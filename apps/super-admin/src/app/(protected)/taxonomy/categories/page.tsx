import { redirect } from 'next/navigation';

export default async function TaxonomyCategoriesRedirect({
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
  if (params.selected) qs.set('category', params.selected);
  if (params.taxonomyStatus) qs.set('taxonomyStatus', params.taxonomyStatus);
  if (params.taxonomyMessage) qs.set('taxonomyMessage', params.taxonomyMessage);
  redirect(`/taxonomy${qs.toString() ? `?${qs.toString()}` : ''}`);
}
