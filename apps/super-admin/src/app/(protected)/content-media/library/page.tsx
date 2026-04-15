import Link from 'next/link';

import {
  ControlPageHeader,
  EmptyState,
  MetricBlock,
  TableToolbar,
} from '@/components/workspace/control-plane-primitives';
import { MediaLibraryWorkspace } from '@/components/workspace/media-library-workspace';
import { MediaPickerParityModal } from '@/components/workspace/media-picker-parity-modal';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getMediaLibraryData } from '@/lib/super-admin-control-data';

type MediaFilter = 'all' | 'needs-review' | 'hero-ready' | 'vertical-ready' | 'duplicate-watch';
type MediaDensity = 'comfortable' | 'compact';

function normalizeFilter(value: string | undefined): MediaFilter {
  return value === 'needs-review' ||
    value === 'hero-ready' ||
    value === 'vertical-ready' ||
    value === 'duplicate-watch'
    ? value
    : 'all';
}

function normalizeDensity(value: string | undefined): MediaDensity {
  return value === 'compact' ? 'compact' : 'comfortable';
}

function matchesFilter(
  image: {
    needsReview: boolean;
    heroReady: boolean;
    verticalReady: boolean;
    duplicateWatch: boolean;
  },
  filter: MediaFilter
) {
  if (filter === 'needs-review') return image.needsReview;
  if (filter === 'hero-ready') return image.heroReady;
  if (filter === 'vertical-ready') return image.verticalReady;
  if (filter === 'duplicate-watch') return image.duplicateWatch;
  return true;
}

function buildLibraryHref(input: {
  page?: number;
  query?: string;
  filter?: MediaFilter;
  selected?: string;
}) {
  const params = new URLSearchParams();
  if (input.page && input.page > 1) params.set('page', String(input.page));
  if (input.query) params.set('query', input.query);
  if (input.filter && input.filter !== 'all') params.set('filter', input.filter);
  if (input.selected) params.set('selected', input.selected);
  const query = params.toString();
  return query.length ? `/content-media/library?${query}` : '/content-media/library';
}

export default async function MediaLibraryPage({
  searchParams,
}: {
  searchParams: Promise<{
    mediaStatus?: string;
    mediaMessage?: string;
    page?: string;
    query?: string;
    filter?: string;
    density?: string;
    selected?: string;
  }>;
}) {
  const feedback = await searchParams;
  const mediaFeedbackStatus =
    feedback.mediaStatus === 'success'
      ? 'success'
      : feedback.mediaStatus === 'error'
        ? 'error'
        : null;
  const mediaFeedbackMessage =
    typeof feedback.mediaMessage === 'string' && feedback.mediaMessage.trim().length > 0
      ? feedback.mediaMessage.trim()
      : null;

  const queryValue = typeof feedback.query === 'string' ? feedback.query.trim() : '';
  const query = queryValue.toLowerCase();
  const filter = normalizeFilter(feedback.filter);
  const density = normalizeDensity(feedback.density);
  const currentPage = Math.max(1, Number(feedback.page ?? '1') || 1);

  const workspace = await getMediaLibraryData({ page: currentPage }).catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Content & Media / Library"
          title="Media library workspace"
          description="Media inventory is currently unavailable."
        />
        <EmptyState title="Gateway unavailable" description={workspace.message} />
      </div>
    );
  }

  const activeAssets = workspace.images.filter((image) => !image.isDeleted);
  const filteredAssets = activeAssets.filter((image) => {
    if (!matchesFilter(image, filter)) return false;
    if (!query) return true;
    return [image.id, image.alt ?? '', image.category ?? '', image.author ?? '']
      .join(' ')
      .toLowerCase()
      .includes(query);
  });
  const inspectorAsset =
    filteredAssets.find((image) => image.id === feedback.selected) ?? filteredAssets[0] ?? null;

  return (
    <div className="workspace-page cp-media-page">
      <ControlPageHeader
        eyebrow="Content & Media / Library"
        title="Media library workspace"
        description="Operate assets as governed inventory with dense browsing, clear quality signals, and release-aware tooling."
        meta={`${workspace.summary.active} active assets | ${workspace.summary.needsReview} need review`}
        actions={
          <>
            <Link href="/catalog/tours" className="control-secondary-link">
              Tour studio
            </Link>
            <Link href="/merchandising/homepage" className="control-secondary-link">
              Homepage control
            </Link>
          </>
        }
      />

      {mediaFeedbackStatus && mediaFeedbackMessage ? (
        <p className={`form-alert form-alert-${mediaFeedbackStatus}`}>{mediaFeedbackMessage}</p>
      ) : null}

      <section className="metric-strip cp-metric-strip cp-media-metric-strip">
        <MetricBlock label="Total" value={workspace.summary.total} support="All records" />
        <MetricBlock
          label="Active"
          value={workspace.summary.active}
          support="Available assets"
          tone="success"
        />
        <MetricBlock
          label="In use"
          value={workspace.summary.inUse}
          support="Mapped to surfaces"
          tone="info"
        />
        <MetricBlock
          label="Needs review"
          value={workspace.summary.needsReview}
          support="Human decision needed"
          tone="warning"
        />
        <MetricBlock
          label="Duplicate watch"
          value={workspace.summary.duplicates}
          support="Potential overlap"
          tone="danger"
        />
      </section>

      <TableToolbar
        sticky
        leading={
          <form action="/content-media/library" className="cp-governance-toolbar-form">
            <div className="cp-governance-filter-field cp-governance-filter-field-search">
              <label htmlFor="media-query">Search</label>
              <input
                id="media-query"
                type="text"
                name="query"
                defaultValue={queryValue}
                placeholder="Search alt, id, author, category"
              />
            </div>
            <div className="cp-governance-filter-field">
              <label htmlFor="media-filter">Filter</label>
              <select id="media-filter" name="filter" defaultValue={filter}>
                <option value="all">All active</option>
                <option value="needs-review">Needs review</option>
                <option value="hero-ready">Hero-ready</option>
                <option value="vertical-ready">Vertical-ready</option>
                <option value="duplicate-watch">Duplicate watch</option>
              </select>
            </div>
            <button type="submit" className="control-primary-link cp-toolbar-apply-btn">
              Apply
            </button>
            <Link href="/content-media/library" className="control-secondary-link">
              Reset
            </Link>
          </form>
        }
        trailing={
          <div className="cp-governance-toolbar-actions">
            {currentPage > 1 ? (
              <Link
                href={buildLibraryHref({
                  page: currentPage - 1,
                  query: queryValue,
                  filter,
                  selected: inspectorAsset?.id,
                })}
                className="control-secondary-link"
              >
                Previous
              </Link>
            ) : null}
            <span className="cp-governance-meta">Page {currentPage}</span>
            {workspace.pagination.hasMore ? (
              <Link
                href={buildLibraryHref({
                  page: currentPage + 1,
                  query: queryValue,
                  filter,
                  selected: inspectorAsset?.id,
                })}
                className="control-secondary-link"
              >
                Next
              </Link>
            ) : null}
          </div>
        }
      />

      <MediaLibraryWorkspace
        assets={workspace.images}
        activeAssets={activeAssets}
        filteredAssets={filteredAssets}
        summary={workspace.summary}
        filter={filter}
        initialDensity={density}
        initialSelected={feedback.selected}
      />

      <MediaPickerParityModal assets={activeAssets} />
    </div>
  );
}
