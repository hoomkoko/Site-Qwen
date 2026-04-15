import { redirect } from 'next/navigation';

export default function CatalogIndexRedirect() {
  redirect('/catalog/tours');
}
