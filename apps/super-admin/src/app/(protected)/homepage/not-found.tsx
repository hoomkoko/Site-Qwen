import { PageNotFound } from '@/components/shell/page-not-found';

export default function HomepageNotFound() {
  return (
    <PageNotFound
      surface="Homepage section"
      backHref="/homepage"
      backLabel="Back to Homepage Editor"
    />
  );
}
