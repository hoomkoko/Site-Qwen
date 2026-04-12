import { notFound } from 'next/navigation';

import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getSuperAdminTourStudio } from '@/lib/super-admin-studio-data';

export default async function TourPreviewPage({ params }: { params: Promise<{ tourId: string }> }) {
  const { tourId } = await params;

  const studio = await getSuperAdminTourStudio(tourId).catch((error) => {
    if (error instanceof AdminGatewayError) {
      return error;
    }

    throw error;
  });

  if (studio instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <section className="workspace-header">
          <div>
            <span className="eyebrow">Catalog · Preview</span>
            <h1>Preview unavailable</h1>
          </div>
          <p className="workspace-copy">{studio.message}</p>
        </section>
      </div>
    );
  }

  if (!studio) {
    notFound();
  }

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Catalog · Preview</span>
          <h1>{studio.tour.title}</h1>
        </div>
        <p className="workspace-copy">
          Use this route to inspect the release package away from the editing canvas. This keeps
          preview, QA, and publish posture visible without mixing them into raw form editing.
        </p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Lifecycle</span>
          <strong>{studio.tour.publishStatus}</strong>
          <small>{studio.tour.nextAction}</small>
        </article>
        <article className="metric-tile">
          <span>Readiness</span>
          <strong>{studio.tour.readinessScore}%</strong>
          <small>
            {studio.blockers.length} blockers · {studio.warnings.length} warnings
          </small>
        </article>
        <article className="metric-tile">
          <span>Options</span>
          <strong>{studio.options.length}</strong>
          <small>Sellable variants connected to this tour package</small>
        </article>
        <article className="metric-tile">
          <span>Preview surfaces</span>
          <strong>{studio.previewSurfaces.length}</strong>
          <small>Card, PDP, cart, checkout, and homepage contexts</small>
        </article>
      </section>

      <section className="studio-grid-three">
        {studio.previewSurfaces.map((surface) => (
          <article key={surface} className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Preview</span>
                <h2>{surface}</h2>
              </div>
              <StatusBadge tone={studio.blockers.length ? 'watch' : 'ready'}>
                {studio.blockers.length ? 'Needs QA' : 'Ready'}
              </StatusBadge>
            </div>

            <div className="studio-fact-stack">
              <div>
                <span>Title</span>
                <strong>{studio.tour.title}</strong>
              </div>
              <div>
                <span>Subtitle</span>
                <strong>{studio.subtitle ?? 'Still missing'}</strong>
              </div>
              <div>
                <span>Price band</span>
                <strong>{studio.tour.priceBand}</strong>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
