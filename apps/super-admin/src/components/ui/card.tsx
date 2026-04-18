function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  raised?: boolean;
}

export function Card({ children, className, raised = false }: CardProps) {
  return (
    <section className={cx('ui-card', className)} data-raised={raised ? 'true' : undefined}>
      {children}
    </section>
  );
}

export interface SectionProps {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function Section({ title, description, actions, children, className }: SectionProps) {
  return (
    <section className={cx('ui-section', className)}>
      <header className="ui-section-header">
        <div>
          <h2 className="ui-section-title">{title}</h2>
          {description ? <p className="ui-section-description">{description}</p> : null}
        </div>
        {actions ? <div className="ui-section-actions">{actions}</div> : null}
      </header>
      <div className="ui-section-body">{children}</div>
    </section>
  );
}

export interface KPIProps {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}

export function KPI({ label, value, hint, tone = 'default', className }: KPIProps) {
  return (
    <article className={cx('ui-kpi', className)} data-tone={tone}>
      <span className="ui-kpi-label">{label}</span>
      <strong className="ui-kpi-value">{value}</strong>
      {hint ? <p className="ui-kpi-hint">{hint}</p> : null}
    </article>
  );
}
