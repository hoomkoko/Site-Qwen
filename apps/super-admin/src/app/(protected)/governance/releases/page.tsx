import { redirect } from 'next/navigation';

export default function GovernanceReleasesRedirect() {
  redirect('/tours?view=unpublished');
}
