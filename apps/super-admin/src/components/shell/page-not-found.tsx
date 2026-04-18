import Link from 'next/link';

export interface PageNotFoundProps {
  surface?: string;
  backHref?: string;
  backLabel?: string;
}

export function PageNotFound({
  surface,
  backHref = '/dashboard',
  backLabel = 'Back to Dashboard',
}: PageNotFoundProps) {
  return (
    <div className="control-page-not-found">
      <div className="control-page-not-found-icon" aria-hidden="true">
        404
      </div>
      <h2 className="control-page-not-found-title">
        {surface ? `${surface} not found` : 'Page not found'}
      </h2>
      <p className="control-page-not-found-message">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link href={backHref} className="ui-button" data-variant="secondary" data-size="md">
        <span className="ui-button-label">{backLabel}</span>
      </Link>
    </div>
  );
}
