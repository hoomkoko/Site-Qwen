export interface BreadcrumbItem {
  href?: string;
  label: string;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

export function Breadcrumbs({ className }: BreadcrumbsProps) {
  return <nav className={cx('ui-breadcrumbs', className)} aria-hidden="true" hidden />;
}
