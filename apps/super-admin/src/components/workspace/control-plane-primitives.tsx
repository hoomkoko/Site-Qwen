import type { ReactNode } from 'react';
import { Breadcrumbs, type BreadcrumbItem, Tabs, Tab, TabList } from '@/components/ui';

type Severity = 'blocker' | 'warning' | 'info';

export function ControlPageHeader({
  eyebrow,
  title,
  description,
  meta,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="cp-page-header">
      <div className="cp-page-header-main">
        {eyebrow && <span className="cp-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p className="cp-page-description">{description}</p>}
        {meta && <p className="cp-page-meta">{meta}</p>}
      </div>
      {actions && <div className="cp-page-actions">{actions}</div>}
    </header>
  );
}

export function ControlPageShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={['workspace-page cp-page-shell', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

export function ControlStandardPageHeader({
  breadcrumbs,
  eyebrow,
  title,
  description,
  meta,
  actions,
}: {
  breadcrumbs?: BreadcrumbItem[];
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="cp-standard-header">
      {breadcrumbs?.length ? (
        <Breadcrumbs items={breadcrumbs} className="cp-standard-breadcrumbs" />
      ) : null}
      <ControlPageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        meta={meta}
        actions={actions}
      />
    </div>
  );
}

export function ControlEditorHeader({
  breadcrumbs,
  eyebrow,
  title,
  description,
  status,
  actions,
}: {
  breadcrumbs?: BreadcrumbItem[];
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  status?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="cp-editor-header">
      {breadcrumbs?.length ? (
        <Breadcrumbs items={breadcrumbs} className="cp-standard-breadcrumbs" />
      ) : null}
      <div className="cp-editor-header-main">
        <div className="cp-editor-header-copy">
          {eyebrow ? <span className="cp-eyebrow">{eyebrow}</span> : null}
          <div className="cp-editor-title-row">
            <h1>{title}</h1>
            {status ? <div className="cp-editor-status">{status}</div> : null}
          </div>
          {description ? <p className="cp-page-description">{description}</p> : null}
        </div>
        {actions ? <div className="cp-page-actions">{actions}</div> : null}
      </div>
    </header>
  );
}

export function ControlPageTabs({
  value,
  onValueChange,
  tabs,
}: {
  value: string;
  onValueChange: (id: string) => void;
  tabs: Array<{ id: string; label: string }>;
}) {
  return (
    <Tabs activeTab={value} onTabChange={onValueChange} className="cp-page-tabs">
      <TabList className="cp-page-tab-list">
        {tabs.map((tab) => (
          <Tab key={tab.id} id={tab.id}>
            {tab.label}
          </Tab>
        ))}
      </TabList>
    </Tabs>
  );
}

export function ControlStaticPageTabs({
  activeId,
  tabs,
}: {
  activeId: string;
  tabs: Array<{ id: string; label: string }>;
}) {
  return (
    <div className="cp-page-tabs">
      <div className="ui-tab-list cp-page-tab-list" role="tablist" aria-label="Page sections">
        {tabs.map((tab) => (
          <span
            key={tab.id}
            role="tab"
            aria-selected={activeId === tab.id}
            className="ui-tab"
            data-active={activeId === tab.id ? 'true' : undefined}
          >
            {tab.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ControlListPageLayout({
  header,
  filters,
  children,
  pagination,
}: {
  header: ReactNode;
  filters?: ReactNode;
  children: ReactNode;
  pagination?: ReactNode;
}) {
  return (
    <ControlPageShell className="cp-list-page-layout">
      {header}
      {filters ? <div className="cp-list-page-filters">{filters}</div> : null}
      <div className="cp-list-page-content">{children}</div>
      {pagination ? <div className="cp-list-page-pagination">{pagination}</div> : null}
    </ControlPageShell>
  );
}

export function ControlEditorPageLayout({
  header,
  tabs,
  children,
  footer,
}: {
  header: ReactNode;
  tabs?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <ControlPageShell className="cp-editor-page-layout">
      {header}
      {tabs ? <div className="cp-editor-page-tabs">{tabs}</div> : null}
      <div className="cp-editor-page-content">{children}</div>
      {footer ? <div className="cp-editor-page-footer">{footer}</div> : null}
    </ControlPageShell>
  );
}

export function UnsavedChangesBar({
  message,
  actions,
}: {
  message: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="cp-unsaved-bar" role="status" aria-live="polite">
      <div className="cp-unsaved-bar-copy">{message}</div>
      {actions ? <div className="cp-unsaved-bar-actions">{actions}</div> : null}
    </div>
  );
}

export function ControlSectionHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="cp-section-header">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="cp-section-actions">{actions}</div>}
    </div>
  );
}

export function MetricBlock({
  label,
  value,
  support,
  tone = 'default',
}: {
  label: string;
  value: ReactNode;
  support?: ReactNode;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info';
}) {
  return (
    <article className="cp-metric" data-tone={tone}>
      <span className="cp-metric-label">{label}</span>
      <strong className="cp-metric-value">{value}</strong>
      {support && <p className="cp-metric-support">{support}</p>}
    </article>
  );
}

export function ControlMetricStrip({ children }: { children: ReactNode }) {
  return <section className="metric-strip cp-metric-strip">{children}</section>;
}

export function ControlPanel({
  children,
  raised = false,
}: {
  children: ReactNode;
  raised?: boolean;
}) {
  return (
    <section className="workspace-panel" data-surface={raised ? 'raised' : 'default'}>
      {children}
    </section>
  );
}

export function SeverityBadge({ severity, children }: { severity: Severity; children: ReactNode }) {
  return (
    <span className="cp-severity-badge" data-severity={severity}>
      <span aria-hidden="true" className="cp-severity-dot" />
      {children}
    </span>
  );
}

export function TableToolbar({
  leading,
  trailing,
  sticky = false,
}: {
  leading?: ReactNode;
  trailing?: ReactNode;
  sticky?: boolean;
}) {
  return (
    <section className="cp-table-toolbar" data-sticky={sticky ? 'true' : 'false'}>
      <div className="cp-table-toolbar-leading">{leading}</div>
      <div className="cp-table-toolbar-trailing">{trailing}</div>
    </section>
  );
}

export function ControlFilterBar({
  leading,
  trailing,
  sticky = false,
}: {
  leading?: ReactNode;
  trailing?: ReactNode;
  sticky?: boolean;
}) {
  return <TableToolbar leading={leading} trailing={trailing} sticky={sticky} />;
}

export function FilterChipGroup({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="cp-filter-group" role="group" aria-label={label}>
      {label && <span className="cp-filter-label">{label}</span>}
      <div className="cp-filter-items">{children}</div>
    </div>
  );
}

export function ControlStatusBadge({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span className="status-badge" data-tone={tone}>
      {children}
    </span>
  );
}

export function ControlAlertBlock({
  title,
  severity,
  description,
  actions,
}: {
  title: string;
  severity: Severity;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="cp-alert-block" data-severity={severity}>
      <header>
        <SeverityBadge severity={severity}>{severity}</SeverityBadge>
        <h3>{title}</h3>
      </header>
      {description && <p>{description}</p>}
      {actions && <div className="cp-alert-actions">{actions}</div>}
    </section>
  );
}

export function InspectorSidePanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="cp-inspector-panel">
      <h3>{title}</h3>
      <div className="cp-inspector-content">{children}</div>
    </aside>
  );
}

export function ControlInspectorRail({ title, children }: { title: string; children: ReactNode }) {
  return <InspectorSidePanel title={title}>{children}</InspectorSidePanel>;
}

export function StickyActionRail({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="cp-sticky-action-rail">
      {title && <strong>{title}</strong>}
      <div className="cp-sticky-action-rail-content">{children}</div>
    </div>
  );
}

export function ControlStickyActionBar({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return <StickyActionRail title={title}>{children}</StickyActionRail>;
}

export function FieldGroupShell({
  title,
  helper,
  children,
}: {
  title: string;
  helper?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="cp-field-group">
      <header>
        <h3>{title}</h3>
        {helper && <p>{helper}</p>}
      </header>
      <div className="cp-field-group-content">{children}</div>
    </section>
  );
}

export function ControlFormSection({
  id,
  title,
  helper,
  children,
}: {
  id?: string;
  title: string;
  helper?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id}>
      <FieldGroupShell title={title} helper={helper}>
        {children}
      </FieldGroupShell>
    </section>
  );
}

export function ControlFieldGrid({
  children,
  columns = 2,
}: {
  children: ReactNode;
  columns?: 1 | 2;
}) {
  return (
    <div className="studio-form-grid" data-columns={columns}>
      {children}
    </div>
  );
}

export function ControlDataTable({ caption, children }: { caption?: string; children: ReactNode }) {
  return (
    <div className="data-table-wrapper">
      <table className="data-table">
        {caption && <caption className="sr-only">{caption}</caption>}
        {children}
      </table>
    </div>
  );
}

export function ControlCommandPalette({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="cp-command-palette">
      {title ? <h3>{title}</h3> : null}
      <div className="cp-command-palette-content">{children}</div>
    </section>
  );
}

export function ValidationSummaryPanel({
  title = 'Validation summary',
  issues,
  hideWhenClean = false,
}: {
  title?: string;
  issues: Array<{ id?: string; message: string; severity: Severity }>;
  /** When true, renders nothing if there are zero issues (P1-TOUR-09). */
  hideWhenClean?: boolean;
}) {
  if (hideWhenClean && issues.length === 0) return null;

  return (
    <section className="cp-validation-summary" aria-live="polite">
      <h3>{title}</h3>
      {issues.length === 0 ? (
        <p className="cp-validation-clean">No validation issues</p>
      ) : (
        <ul>
          {issues.map((issue, index) => (
            <li key={issue.id ?? `${issue.message}-${index}`} data-severity={issue.severity}>
              <SeverityBadge severity={issue.severity}>{issue.severity}</SeverityBadge>
              <span>{issue.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function PublishReadinessPanel({
  score,
  blockers,
  warnings,
  draftState,
  lastUpdated,
  hint,
  actions,
}: {
  score: number;
  blockers: number;
  warnings: number;
  draftState: string;
  /** ISO date string or human-readable label for "Last updated …" */
  lastUpdated?: string;
  /** Operator-facing action hint, shown separately from the timestamp (P1-OPT-07). */
  hint?: string;
  actions?: ReactNode;
}) {
  const scoreTone = score >= 85 ? 'success' : score >= 65 ? 'warning' : 'danger';

  return (
    <section className="cp-publish-readiness">
      <header>
        <h3>Publish readiness</h3>
        <SeverityBadge severity={blockers > 0 ? 'blocker' : warnings > 0 ? 'warning' : 'info'}>
          {draftState}
        </SeverityBadge>
      </header>

      <div className="cp-publish-metrics">
        <MetricBlock label="Completeness" value={`${score}%`} tone={scoreTone} />
        <MetricBlock label="Blockers" value={blockers} tone={blockers > 0 ? 'danger' : 'success'} />
        <MetricBlock
          label="Warnings"
          value={warnings}
          tone={warnings > 0 ? 'warning' : 'default'}
        />
      </div>

      {lastUpdated && <p className="cp-publish-meta">Last updated {lastUpdated}</p>}
      {hint && <p className="cp-publish-hint">{hint}</p>}
      {actions && <div className="cp-publish-actions">{actions}</div>}
    </section>
  );
}

export function EmptyState({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="cp-state cp-state-empty" role="status">
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {actions && <div className="cp-state-actions">{actions}</div>}
    </section>
  );
}

export function ErrorState({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="cp-state cp-state-error" role="alert">
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {actions && <div className="cp-state-actions">{actions}</div>}
    </section>
  );
}

export function LoadingState({
  title = 'Loading',
  description,
}: {
  title?: string;
  description?: ReactNode;
}) {
  return (
    <section className="cp-state cp-state-loading" role="status" aria-live="polite">
      <h3>{title}</h3>
      {description && <p>{description}</p>}
    </section>
  );
}
