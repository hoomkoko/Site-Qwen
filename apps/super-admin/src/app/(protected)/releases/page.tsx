import { redirect } from 'next/navigation';

export default function ReleasesRedirect() {
  redirect('/tours?view=unpublished');
}
