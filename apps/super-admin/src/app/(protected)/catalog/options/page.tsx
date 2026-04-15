import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { OptionStudioEditorForm } from '@/components/studio/option-studio-editor-form';
import {
  ControlPageHeader,
  EmptyState,
  ErrorState,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { createEmptyOptionCard, getOptionsStudioWorkspace } from '@/lib/super-admin-studio-data';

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

  const createMode = params.create === '1';
  const editorOption = createMode
    ? createEmptyOptionCard({ title: 'New option draft' })
    : workspace.selectedOption;

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Catalog / Options"
        title="Tour options studio"
        description="Options are first-class sellable units. Set pricing, availability, and policy before release."
        meta={`${workspace.summary.total} option${workspace.summary.total === 1 ? '' : 's'} · ${workspace.summary.readyCount} ready · ${workspace.summary.averageReadiness}% avg readiness`}
        actions={
          <Link
            href={`/catalog/tours/${workspace.selectedTour.id}`}
            className="control-secondary-link"
          >
            Open tour studio
          </Link>
        }
      />

      <section className="options-workspace-grid">
        {/* ── Left: tour list with inline search ── */}
        <aside className="options-tour-panel">
          <div className="options-tour-panel-head">
            <span className="panel-kicker">Tours</span>
            <form action="/catalog/options" className="options-tour-search">
              <input
                type="text"
                name="query"
                defaultValue={params.query ?? ''}
                placeholder="Search tours…"
                aria-label="Search tours"
              />
              {params.tour ? <input type="hidden" name="tour" value={params.tour} /> : null}
            </form>
          </div>

          <div className="options-tour-list">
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

        {/* ── Center: options list for selected tour ── */}
        <div className="options-canvas">
          <div className="options-list-head">
            <div className="options-list-head-title">
              <span className="panel-kicker">Selected tour</span>
              <strong>{workspace.selectedTour.title}</strong>
            </div>
            <div className="options-list-head-actions">
              <StatusBadge tone={workspace.selectedTour.lifecycle}>
                {workspace.selectedTour.lifecycle}
              </StatusBadge>
              <Link
                href={
                  buildOptionsHref({
                    query: params.query,
                    tour: workspace.selectedTour.id,
                  }) + '&create=1'
                }
                className="control-primary-link"
              >
                New option
              </Link>
            </div>
          </div>

          {workspace.alerts.length > 0 && (
            <div className="options-alert-strip">
              {workspace.alerts.map((alert) => (
                <div key={alert.message} className="options-alert-item" data-tone={alert.tone}>
                  <StatusBadge tone={alert.tone}>{alert.tone}</StatusBadge>
                  <span>{alert.message}</span>
                </div>
              ))}
            </div>
          )}

          <div className="options-list">
            {workspace.options.length === 0 ? (
              <div className="options-list-empty">
                <p>No options yet for this tour.</p>
                <Link
                  href={
                    buildOptionsHref({
                      query: params.query,
                      tour: workspace.selectedTour.id,
                    }) + '&create=1'
                  }
                  className="control-primary-link"
                >
                  Create first option
                </Link>
              </div>
            ) : (
              workspace.options.map((option) => {
                const isSelected = option.id === workspace.selectedOption.id;
                return (
                  <Link
                    key={option.id}
                    href={buildOptionsHref({
                      query: params.query,
                      tour: workspace.selectedTour.id,
                      option: option.id,
                    })}
                    className="option-row"
                    data-selected={isSelected ? 'true' : 'false'}
                  >
                    <div className="option-row-head">
                      <div className="option-row-title">
                        <strong>{option.title}</strong>
                        <span className="option-row-status">{option.status}</span>
                      </div>
                      <div className="option-row-badges">
                        {option.isDefault && (
                          <span className="option-flag option-flag-default">Default</span>
                        )}
                        {option.isPopular && (
                          <span className="option-flag option-flag-popular">Popular</span>
                        )}
                        <StatusBadge tone={option.state}>{option.readinessScore}%</StatusBadge>
                      </div>
                    </div>

                    <div className="option-row-meta">
                      <span>{option.priceLabel}</span>
                      <span>{option.scheduleSummary}</span>
                      <span>{option.languageSummary}</span>
                    </div>

                    {option.merchandisingBadges.length > 0 && (
                      <div className="pill-row">
                        {option.merchandisingBadges.map((badge) => (
                          <span key={badge} className="filter-pill">
                            {badge}
                          </span>
                        ))}
                      </div>
                    )}
                  </Link>
                );
              })
            )}
          </div>
        </div>

        {/* ── Right: option editor ── */}
        <aside className="workspace-panel inspector-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Option editor</span>
              <h2>{createMode ? 'New option draft' : editorOption.title}</h2>
            </div>
            <StatusBadge tone={editorOption.state}>{editorOption.state}</StatusBadge>
          </div>

          {editorOption.nextAction && <p className="inspector-copy">{editorOption.nextAction}</p>}

          <OptionStudioEditorForm tourId={workspace.selectedTour.id} option={editorOption} />

          <div className="inspector-actions">
            <Link
              href={`/catalog/tours/${workspace.selectedTour.id}`}
              className="control-secondary-link"
            >
              Back to tour studio
            </Link>
            <Link href="/governance/releases" className="control-secondary-link">
              Release governance
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
