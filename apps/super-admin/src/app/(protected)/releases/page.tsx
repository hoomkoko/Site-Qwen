import { redirect } from 'next/navigation';

export default function ReleasesRedirect() {
  redirect('/catalog/tours?view=unpublished');
}
