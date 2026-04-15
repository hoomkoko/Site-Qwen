import { redirect } from 'next/navigation';

export default function FeatureFlagsRedirect() {
  redirect('/settings');
}
