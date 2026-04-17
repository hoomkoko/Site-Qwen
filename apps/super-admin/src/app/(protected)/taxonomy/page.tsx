import { redirect } from 'next/navigation';

export default function TaxonomyRedirect() {
  redirect('/taxonomy/categories');
}
