import Link from 'next/link';

export function ModulePlaceholderPage({
  eyebrow,
  title,
  description,
  readinessTitle,
  readinessCopy,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
}: {
  eyebrow: string;
  title: string;
  description: string;
  readinessTitle: string;
  readinessCopy: string;
  primaryHref: string;
  primaryLabel: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
        </div>
        <p className="workspace-copy">{description}</p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Current state</span>
          <strong>Scaffolded</strong>
          <small>This route now exists inside the dedicated super-admin app.</small>
        </article>
        <article className="metric-tile">
          <span>Backend posture</span>
          <strong>Reuse first</strong>
          <small>Extend the storefront gateway before creating new backend seams.</small>
        </article>
        <article className="metric-tile">
          <span>Migration</span>
          <strong>In progress</strong>
          <small>Legacy admin fallback stays available while this surface hardens.</small>
        </article>
        <article className="metric-tile">
          <span>Next focus</span>
          <strong>{readinessTitle}</strong>
          <small>{readinessCopy}</small>
        </article>
      </section>

      <section className="workspace-panel studio-section">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">What exists now</span>
            <h2>Route foundation and migration-safe entry point</h2>
          </div>
        </div>

        <ul className="support-list">
          <li>The route is now part of the new control-plane information architecture.</li>
          <li>The shell, navigation, and route inventory already understand this module.</li>
          <li>
            Follow-up implementation can reuse current gateway APIs or legacy admin tooling as
            needed.
          </li>
        </ul>

        <div className="inspector-actions">
          <Link href={primaryHref} className="control-primary-link">
            {primaryLabel}
          </Link>
          {secondaryHref && secondaryLabel ? (
            <Link href={secondaryHref} className="control-secondary-link">
              {secondaryLabel}
            </Link>
          ) : null}
        </div>
      </section>
    </div>
  );
}
