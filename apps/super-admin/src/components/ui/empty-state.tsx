export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, icon, className }: EmptyStateProps) {
  return (
    <div className={['ui-empty-state', className].filter(Boolean).join(' ')}>
      {icon && (
        <div className="ui-empty-state-icon" aria-hidden="true">
          {icon}
        </div>
      )}
      <div className="ui-empty-state-text">
        <p className="ui-empty-state-title">{title}</p>
        {description && <p className="ui-empty-state-description">{description}</p>}
      </div>
      {action && <div className="ui-empty-state-action">{action}</div>}
    </div>
  );
}
