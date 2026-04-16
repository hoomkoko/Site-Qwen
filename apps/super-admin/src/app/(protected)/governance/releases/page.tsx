import { redirect } from 'next/navigation';

export default function GovernanceReleasesRedirect() {
  redirect('/catalog/tours?view=unpublished');
}
