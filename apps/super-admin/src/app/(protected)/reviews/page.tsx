import { redirect } from 'next/navigation';

export default function ReviewsPageRedirect() {
  redirect('/media?tab=review');
}
