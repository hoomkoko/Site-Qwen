import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { MediaUploadQueue } from '@/components/workspace/media-upload-queue';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getMediaLibraryData } from '@/lib/super-admin-control-data';

function formatAssetMeta(image: {
  width?: number | null;
  height?: number | null;
  fileSize?: number | null;
  category?: string | null;
}) {
  const dimensions =
    typeof image.width === 'number' && typeof image.height === 'number'
      ? `${image.width}×${image.height}`
      : 'Size unknown';
  const sizeLabel =
    typeof image.fileSize === 'number' && image.fileSize > 0
      ? `${Math.round(image.fileSize / 1024)} KB`
      : 'Weight unknown';
  const category = image.category?.trim() || 'Uncategorized';

  return `${dimensions} · ${sizeLabel} · ${category}`;
}

export default async function MediaLibraryPage() {
  const workspace = await getMediaLibraryData().catch((error) => {
    if (error instanceof AdminGatewayError) {
      return error;
    }

    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <section className="workspace-header">
          <div>
            <span className="eyebrow">Content & Media · Library</span>
            <h1>Shared media library</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to inspect media
            inventory and quality posture.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Content & Media · Library</span>
          <h1>Shared media library</h1>
        </div>
        <p className="workspace-copy">
          Visual inventory now runs from super-admin with archive visibility, alt-text posture, and
          hero-suitability checks.
        </p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Total assets</span>
          <strong>{workspace.summary.total}</strong>
          <small>All records in the gallery library.</small>
        </article>
        <article className="metric-tile">
          <span>Active assets</span>
          <strong>{workspace.summary.active}</strong>
          <small>Assets currently available for pickers and modules.</small>
        </article>
        <article className="metric-tile">
          <span>Missing alt text</span>
          <strong>{workspace.summary.missingAlt}</strong>
          <small>Assets that still need accessibility copy.</small>
        </article>
        <article className="metric-tile">
          <span>Hero-ready</span>
          <strong>{workspace.summary.heroReady}</strong>
          <small>Assets large enough for hero usage.</small>
        </article>
      </section>

      <section className="workspace-panel">
        <MediaUploadQueue />
      </section>

      <section className="workspace-grid">
        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Media inventory</span>
              <h2>Latest assets</h2>
            </div>
            <StatusBadge tone="audit">{workspace.categories.length} categories</StatusBadge>
          </div>

          <div className="stack-list">
            {workspace.images.slice(0, 24).map((image) => (
              <div key={image.id} className="stack-row">
                <div className="stack-row-copy">
                  <strong>{image.alt?.trim() || 'Alt text missing'}</strong>
                  <span>{formatAssetMeta(image)}</span>
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone={image.isDeleted ? 'blocked' : 'ready'}>
                    {image.isDeleted ? 'Archived' : 'Active'}
                  </StatusBadge>
                  <small>{image.uploadSource?.trim() || 'Source unknown'}</small>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Operational focus</span>
              <h2>Media governance actions</h2>
            </div>
          </div>

          <ul className="support-list">
            <li>Fill missing alt text before upcoming release packages.</li>
            <li>Archive unused duplicates to keep picker quality high.</li>
            <li>Prioritize hero-ready assets for homepage and PDP updates.</li>
          </ul>

          <div className="inspector-actions">
            <Link href="/catalog/tours" className="control-primary-link">
              Open tour studios
            </Link>
            <Link href="/merchandising/homepage" className="control-secondary-link">
              Open homepage control
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
