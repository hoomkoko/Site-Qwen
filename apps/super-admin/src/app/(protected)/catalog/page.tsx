import { redirect } from 'next/navigation';

export default function CatalogIndexRedirect() {
  redirect('/tours');
}
