import Link from 'next/link';
import { notFound } from 'next/navigation';

import { StatusBadge } from '@/components/shell/status-badge';
import { MediaImage } from '@/components/ui';
import { ControlPageHeader, SeverityBadge } from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getSuperAdminTourStudio } from '@/lib/super-admin-studio-data';

type PreviewTab = 'pdp' | 'cart' | 'checkout';

interface PageProps {
  params: Promise<{ tourId: string }>;
  searchParams: Promise<{ tab?: string }>;
}

export default async function TourPreviewPageContent({ params, searchParams }: PageProps) {
  await requireSuperAdminSurfaceAccess('tours');

  const { tourId } = await params;
  const sp = await searchParams;
  const activeTab = (sp.tab ?? 'pdp') as PreviewTab;

  const studio = await getSuperAdminTourStudio(tourId).catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (studio instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Tours / Preview"
          title="Preview unavailable"
          description={studio.message}
        />
      </div>
    );
  }

  if (!studio) notFound();

  const warningItems: {
    label: string;
    severity: 'blocker' | 'warning' | 'info';
    href: string;
    actionLabel: string;
  }[] = [
    ...(!studio.heroImage
      ? [
          {
            label: 'Missing hero image — storefront card will show placeholder',
            severity: 'warning' as const,
            href: `/tours/${tourId}?section=media`,
            actionLabel: 'Fix media',
          },
        ]
      : []),
    ...(!studio.subtitle
      ? [
          {
            label: 'Subtitle not set — homepage and card subtitle will be empty',
            severity: 'warning' as const,
            href: `/tours/${tourId}?section=basics`,
            actionLabel: 'Fix basics',
          },
        ]
      : []),
    ...(studio.itineraryStops.length === 0
      ? [
          {
            label: 'No itinerary stops — itinerary section will be empty on PDP',
            severity: 'info' as const,
            href: `/tours/${tourId}?section=itinerary`,
            actionLabel: 'Fix itinerary',
          },
        ]
      : []),
    ...(studio.options.length === 0
      ? [
          {
            label: 'No active options — tour cannot be booked',
            severity: 'blocker' as const,
            href: `/tours/${tourId}?section=options`,
            actionLabel: 'Open options',
          },
        ]
      : []),
    ...(studio.meetingPointsCount === 0
      ? [
          {
            label: 'Meeting point not configured — missing from checkout',
            severity: 'warning' as const,
            href: `/tours/${tourId}?section=meeting-point`,
            actionLabel: 'Fix meeting point',
          },
        ]
      : []),
    ...studio.warnings.map((w) => ({
      label: w,
      severity: 'info' as const,
      href: /option|price/i.test(w)
        ? `/tours/${tourId}?section=options`
        : /hero|media|image|gallery/i.test(w)
          ? `/tours/${tourId}?section=media`
          : /meeting|pickup|location/i.test(w)
            ? `/tours/${tourId}?section=meeting-point`
            : `/tours/${tourId}?section=itinerary`,
      actionLabel: /option|price/i.test(w)
        ? 'Review options'
        : /hero|media|image|gallery/i.test(w)
          ? 'Fix media'
          : /meeting|pickup|location/i.test(w)
            ? 'Fix meeting point'
            : 'Fix itinerary',
    })),
  ];

  const buildTabHref = (tab: PreviewTab) => `/tours/${tourId}/preview?tab=${tab}`;

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Tours / Preview"
        title={`Preview: ${studio.tour.title}`}
        description="Check how this tour appears across storefront surfaces before publishing."
        meta={`${studio.tour.readinessScore}% ready · ${warningItems.length} warning(s)`}
        actions={
          <>
            <Link href={`/tours/${tourId}`} className="control-secondary-link">
              ← Back to studio
            </Link>
            <Link href={`/tours/${tourId}?section=preview`} className="control-primary-link">
              Back to preview tab
            </Link>
          </>
        }
      />

      <div className="preview-workspace">
        {/* Tab bar + refresh */}
        <div className="preview-tab-bar">
          <div className="preview-tabs">
            {(
              [
                { id: 'pdp', label: 'PDP desktop' },
                { id: 'cart', label: 'Cart summary' },
                { id: 'checkout', label: 'Checkout summary' },
              ] as { id: PreviewTab; label: string }[]
            ).map((tab) => (
              <Link
                key={tab.id}
                href={buildTabHref(tab.id)}
                className="preview-tab"
                data-active={activeTab === tab.id ? 'true' : 'false'}
                aria-current={activeTab === tab.id ? 'page' : undefined}
              >
                {tab.label}
              </Link>
            ))}
          </div>
          <div className="preview-tab-meta">
            <span className="preview-refresh-note">
              Manual refresh — last loaded at page render
            </span>
            <Link href={buildTabHref(activeTab)} className="control-secondary-link">
              Refresh preview
            </Link>
          </div>
        </div>

        <div className="preview-layout">
          {/* Preview canvas */}
          <div className="preview-canvas">
            {activeTab === 'pdp' && (
              <div className="preview-surface preview-pdp">
                <div className="preview-surface-label">PDP · Desktop</div>

                {/* Hero */}
                <div className="preview-pdp-hero">
                  {studio.heroImage ? (
                    <MediaImage
                      src={studio.heroImage}
                      alt={studio.tour.title}
                      sizes="(max-width: 1024px) 100vw, 960px"
                      className="preview-hero-img"
                    />
                  ) : (
                    <div className="preview-hero-placeholder">
                      <SeverityBadge severity="warning">No hero image</SeverityBadge>
                    </div>
                  )}
                </div>

                {/* Tour header */}
                <div className="preview-pdp-content">
                  <div className="preview-pdp-header">
                    <div>
                      <h1 className="preview-title">{studio.tour.title}</h1>
                      {studio.subtitle ? (
                        <p className="preview-subtitle">{studio.subtitle}</p>
                      ) : (
                        <p className="preview-subtitle preview-missing">Subtitle not set</p>
                      )}
                    </div>
                    <div className="preview-price-block">
                      <strong className="preview-price">{studio.tour.priceBand}</strong>
                      <span className="preview-price-label">per person</span>
                    </div>
                  </div>

                  {studio.badges.length > 0 && (
                    <div className="pill-row preview-badges">
                      {studio.badges.map((badge) => (
                        <span key={badge} className="filter-pill">
                          {badge}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="preview-pdp-body">
                    <div>
                      <h3 className="preview-section-title">About this tour</h3>
                      {studio.description ? (
                        <p className="preview-description">{studio.description}</p>
                      ) : (
                        <p className="preview-description preview-missing">Description not set</p>
                      )}
                    </div>

                    <div>
                      <h3 className="preview-section-title">Itinerary</h3>
                      {studio.itineraryStops.length > 0 ? (
                        <ol className="preview-itinerary">
                          {studio.itineraryStops.map((stop, i) => (
                            <li key={i}>{stop}</li>
                          ))}
                        </ol>
                      ) : (
                        <p className="preview-missing">No itinerary stops</p>
                      )}
                    </div>

                    {studio.includes.length > 0 && (
                      <div>
                        <h3 className="preview-section-title">What&apos;s included</h3>
                        <ul className="preview-list">
                          {studio.includes.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="preview-options-strip">
                    <h3 className="preview-section-title">Options</h3>
                    {studio.options.length > 0 ? (
                      <div className="preview-options-grid">
                        {studio.options.map((opt) => (
                          <div key={opt.id} className="preview-option-card">
                            <strong>{opt.title}</strong>
                            <span>{opt.priceLabel}</span>
                            <span className="preview-opt-meta">{opt.scheduleSummary}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="preview-missing">No options — cannot be booked</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'cart' && (
              <div className="preview-surface preview-cart">
                <div className="preview-surface-label">Cart summary</div>
                <div className="preview-cart-card">
                  <div className="preview-cart-header">
                    <div>
                      <strong className="preview-cart-title">{studio.tour.title}</strong>
                      {studio.subtitle && (
                        <span className="preview-cart-subtitle">{studio.subtitle}</span>
                      )}
                    </div>
                    {studio.heroImage && (
                      <MediaImage
                        src={studio.heroImage}
                        alt=""
                        ariaHidden
                        sizes="72px"
                        className="preview-cart-thumb"
                      />
                    )}
                  </div>
                  <div className="preview-cart-row">
                    <span>Option</span>
                    <strong>{studio.options[0]?.title ?? 'No option'}</strong>
                  </div>
                  <div className="preview-cart-row">
                    <span>Date</span>
                    <strong>—</strong>
                  </div>
                  <div className="preview-cart-row">
                    <span>Guests</span>
                    <strong>2 adults</strong>
                  </div>
                  <div className="preview-cart-row preview-cart-total">
                    <span>Total</span>
                    <strong>{studio.tour.priceBand}</strong>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'checkout' && (
              <div className="preview-surface preview-checkout">
                <div className="preview-surface-label">Checkout summary</div>
                <div className="preview-checkout-summary">
                  <div className="preview-checkout-tour">
                    <strong>{studio.tour.title}</strong>
                    <span>{studio.options[0]?.title ?? 'No option selected'}</span>
                  </div>
                  <div className="preview-checkout-details">
                    <div className="preview-cart-row">
                      <span>Meeting point</span>
                      <strong>
                        {studio.meetingPointsCount > 0 ? (
                          (studio.pickupSummary ?? 'Configured')
                        ) : (
                          <span className="preview-missing">Not configured</span>
                        )}
                      </strong>
                    </div>
                    <div className="preview-cart-row">
                      <span>Languages</span>
                      <strong>
                        {studio.guideLanguages.length > 0 ? (
                          studio.guideLanguages.join(', ')
                        ) : (
                          <span className="preview-missing">Not set</span>
                        )}
                      </strong>
                    </div>
                    <div className="preview-cart-row">
                      <span>Includes</span>
                      <strong>{studio.includes.length} items</strong>
                    </div>
                  </div>
                  <div className="preview-cart-row preview-cart-total">
                    <span>Total</span>
                    <strong>{studio.tour.priceBand}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Warnings sidebar */}
          <aside className="preview-warnings-rail workspace-panel">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">QA</span>
                <h2>{studio.tour.readinessScore}% ready</h2>
              </div>
              <StatusBadge tone={studio.tour.lifecycle}>{studio.tour.lifecycle}</StatusBadge>
            </div>

            {warningItems.length > 0 ? (
              <ul className="preview-warnings-list">
                {warningItems.map((item, i) => (
                  <li key={i} className="preview-warning-row">
                    <div className="preview-warning-copy">
                      <SeverityBadge severity={item.severity}>
                        {item.severity === 'blocker'
                          ? 'Issue'
                          : item.severity === 'warning'
                            ? 'Warn'
                            : 'Info'}
                      </SeverityBadge>
                      <span>{item.label}</span>
                    </div>
                    <Link href={item.href} className="control-secondary-link">
                      {item.actionLabel}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="inspector-copy">No content warnings — tour looks good.</p>
            )}

            <div className="inspector-actions">
              <Link href={`/tours/${tourId}`} className="control-secondary-link">
                Back to studio
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
