import Link from 'next/link';
import { redirect } from 'next/navigation';

import { StatusBadge } from '@/components/shell/status-badge';
import {
  ControlPageHeader,
  EmptyState,
  ErrorState,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getOptionsStudioWorkspace } from '@/lib/super-admin-studio-data';

function buildOptionsHref({
  query,
  tour,
  option,
}: {
  query?: string;
  tour?: string;
  option?: string;
}) {
  const params = new URLSearchParams();

  if (query) params.set('query', query);
  if (tour) params.set('tour', tour);
  if (option) params.set('option', option);

  const queryString = params.toString();
  return queryString ? `/catalog/options?${queryString}` : '/catalog/options';
}

function buildTourStudioOptionsHref(tourId: string, optionId?: string, createOption?: boolean) {
  const params = new URLSearchParams({ section: 'options' });

  if (optionId) {
    params.set('optionId', optionId);
  }

  if (createOption) {
    params.set('createOption', '1');
  }

  return `/tours/${tourId}?${params.toString()}`;
}

export default async function OptionsStudioPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; tour?: string; option?: string; create?: string }>;
}) {
  const params = await searchParams;

  const workspace = await getOptionsStudioWorkspace({
    tourId: params.tour,
    optionId: params.option,
    query: params.query,
  }).catch((error) => {
    if (error instanceof AdminGatewayError) {
      return error;
    }

    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Catalog / Options"
          title="Tour options studio"
          description="Option inventory is currently unavailable."
        />
        <ErrorState title="Options unavailable" description={workspace.message} />
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Catalog / Options"
          title="Tour options studio"
          description="No option inventory is available yet."
        />
        <EmptyState
          title="No option records found"
          description="Create option records first, then return for sellability governance."
        />
      </div>
    );
  }

  if (params.create === '1') {
    redirect(buildTourStudioOptionsHref(workspace.selectedTour.id, undefined, true));
  }

  const editorOption = workspace.selectedOption;
  const publishWarnings = workspace.alerts.map((alert) => alert.message);

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Catalog / Options"
        title="Tour options studio"
        description="Treat options as first-class sellable records with clear readiness, pricing, and policy posture."
        meta={`${workspace.summary.total} option(s) in selected tour`}
        actions={
          <>
            <Link
              href={`/catalog/tours/${workspace.selectedTour.id}`}
              className="control-secondary-link"
            >
              Open tour studio
            </Link>
            <Link href="/catalog/tours?view=unpublished" className="control-secondary-link">
              Publish queue
            </Link>
          </>
        }
      />

      <section className="filter-strip">
        <form action="/catalog/options" className="catalog-search-form">
          <input
            type="text"
            name="query"
            defaultValue={params.query ?? ''}
            placeholder="Search tours, cities, categories"
          />
          {params.tour ? <input type="hidden" name="tour" value={params.tour} /> : null}
          <button type="submit">Search</button>
        </form>

        <div className="tour-studio-header-links">
          <Link
            href={buildTourStudioOptionsHref(workspace.selectedTour.id, undefined, true)}
            className="control-primary-link"
          >
            Create in Tour Studio
          </Link>
          <Link
            href={`/catalog/tours/${workspace.selectedTour.id}`}
            className="control-secondary-link"
          >
            Open tour studio
          </Link>
          <Link href="/catalog/tours?view=unpublished" className="control-primary-link">
            Review drafts
          </Link>
        </div>
      </section>

      <section className="options-workspace-grid">
        <aside className="workspace-panel options-tour-list">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Tours</span>
              <h2>{workspace.tours.length} tours in view</h2>
            </div>
          </div>

          <div className="tour-table">
            {workspace.tours.map((tour) => {
              const isSelected = tour.id === workspace.selectedTour.id;

              return (
                <Link
                  key={tour.id}
                  href={buildOptionsHref({ query: params.query, tour: tour.id })}
                  className="tour-row"
                  data-selected={isSelected ? 'true' : 'false'}
                >
                  <div className="tour-row-main">
                    <div>
                      <strong>{tour.title}</strong>
                      <span>
                        {tour.city} · {tour.category}
                      </span>
                    </div>
                    <StatusBadge tone={tour.lifecycle}>{tour.lifecycle}</StatusBadge>
                  </div>

                  <div className="tour-row-detail">
                    <span>{tour.optionsCount} options</span>
                    <span>{tour.priceBand}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </aside>

        <div className="options-canvas">
          <section className="metric-strip options-metric-strip">
            <article className="metric-tile">
              <span>Total options</span>
              <strong>{workspace.summary.total}</strong>
              <small>Sellable variants in the selected tour package</small>
            </article>
            <article className="metric-tile">
              <span>Default options</span>
              <strong>{workspace.summary.defaultCount}</strong>
              <small>Every active tour should have exactly one default option</small>
            </article>
            <article className="metric-tile">
              <span>Popular flags</span>
              <strong>{workspace.summary.popularCount}</strong>
              <small>High-conviction merchandising choices in play</small>
            </article>
            <article className="metric-tile">
              <span>Average readiness</span>
              <strong>{workspace.summary.averageReadiness}%</strong>
              <small>{workspace.summary.readyCount} options already clear the quality bar</small>
            </article>
          </section>

          {workspace.alerts.length ? (
            <section className="workspace-panel studio-section">
              <div className="panel-head">
                <div>
                  <span className="panel-kicker">Option intelligence</span>
                  <h2>Publish warnings</h2>
                </div>
              </div>

              <div className="readiness-grid">
                {workspace.alerts.map((alert) => (
                  <div key={alert.message} className="readiness-cell">
                    <span>{alert.message}</span>
                    <StatusBadge tone={alert.tone}>{alert.tone}</StatusBadge>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Option intelligence</span>
                <h2>Storefront readiness warnings</h2>
              </div>
              <StatusBadge tone={publishWarnings.length ? 'watch' : 'ready'}>
                {publishWarnings.length ? 'Needs review' : 'Clean'}
              </StatusBadge>
            </div>

            <ul className="support-list">
              {publishWarnings.length ? (
                publishWarnings.map((issue) => <li key={issue}>{issue}</li>)
              ) : (
                <li>Default option, pricing, schedule, and meeting posture look healthy.</li>
              )}
            </ul>
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Selected tour</span>
                <h2>{workspace.selectedTour.title}</h2>
              </div>
              <StatusBadge tone={workspace.selectedTour.lifecycle}>
                {workspace.selectedTour.lifecycle}
              </StatusBadge>
            </div>

            <div className="studio-card-grid">
              {workspace.options.map((option) => {
                const isSelected = option.id === workspace.selectedOption.id;

                return (
                  <Link
                    key={option.id}
                    href={buildTourStudioOptionsHref(workspace.selectedTour.id, option.id)}
                    className="option-summary-card"
                    data-selected={isSelected ? 'true' : 'false'}
                  >
                    <div className="option-summary-head">
                      <div>
                        <strong>{option.title}</strong>
                        <span>{option.priceLabel}</span>
                      </div>
                      <StatusBadge tone={option.state}>{option.readinessScore}%</StatusBadge>
                    </div>

                    <div className="pill-row">
                      {option.merchandisingBadges.length ? (
                        option.merchandisingBadges.map((badge) => (
                          <span key={badge} className="filter-pill">
                            {badge}
                          </span>
                        ))
                      ) : (
                        <span className="filter-pill">No merchandising flags</span>
                      )}
                    </div>

                    <div className="option-summary-facts">
                      <span>{option.scheduleSummary}</span>
                      <span>{option.languageSummary}</span>
                      <span>{option.cancellationSummary}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="workspace-panel inspector-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Authoring path</span>
              <h2>{workspace.selectedOption.title}</h2>
            </div>
            <StatusBadge tone={editorOption.state}>{editorOption.state}</StatusBadge>
          </div>

          <p className="inspector-copy">
            Option authoring now happens inside Tour Studio so pricing, readiness, and default
            posture stay in sync with the parent tour.
          </p>

          <div className="inspector-section">
            <span className="inspector-label">Sellable summary</span>
            <div className="studio-fact-stack">
              <div>
                <span>Price</span>
                <strong>{editorOption.priceLabel}</strong>
              </div>
              <div>
                <span>Schedule</span>
                <strong>{editorOption.scheduleSummary}</strong>
              </div>
              <div>
                <span>Languages</span>
                <strong>{editorOption.languageSummary}</strong>
              </div>
              <div>
                <span>Meeting</span>
                <strong>{editorOption.meetingSummary}</strong>
              </div>
            </div>
          </div>

          <div className="inspector-section">
            <span className="inspector-label">Merchandising and copy</span>
            <div className="pill-row">
              {editorOption.merchandisingBadges.length ? (
                editorOption.merchandisingBadges.map((badge) => (
                  <span key={badge} className="filter-pill">
                    {badge}
                  </span>
                ))
              ) : (
                <span className="filter-pill">No merchandising flags</span>
              )}
            </div>
            <ul className="support-list">
              {editorOption.summaryBullets.length ? (
                editorOption.summaryBullets.map((bullet) => <li key={bullet}>{bullet}</li>)
              ) : (
                <li>Summary bullets still need copy.</li>
              )}
            </ul>
            {editorOption.differenceSummary.length ? (
              <ul className="support-list">
                {editorOption.differenceSummary.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="inspector-section">
            <span className="inspector-label">Use Tour Studio for edits</span>
            <ul className="support-list">
              <li>Create, edit, duplicate, archive, and set default from the option drawer.</li>
              <li>Tour-level price band and readiness refresh in the same workspace after save.</li>
              <li>Keep the parent tour visible while adjusting sellable option details.</li>
            </ul>
          </div>

          <div className="inspector-actions">
            <Link
              href={buildTourStudioOptionsHref(
                workspace.selectedTour.id,
                workspace.selectedOption.id
              )}
              className="control-secondary-link"
            >
              Edit in Tour Studio
            </Link>
            <Link
              href={buildTourStudioOptionsHref(workspace.selectedTour.id, undefined, true)}
              className="control-secondary-link"
            >
              Create option in Tour Studio
            </Link>
            <Link href="/catalog/tours?view=unpublished" className="control-primary-link">
              Open publish queue
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
