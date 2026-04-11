'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';

export type AdminCollapsibleSection = {
  key: string;
  label: ReactNode;
  content: ReactNode;
  badge?: ReactNode;
};

export interface AdminCollapsibleSectionsProps {
  sections: AdminCollapsibleSection[];
  defaultCollapsedKeys?: string[];
  className?: string;
  sectionClassName?: string;
  contentClassName?: string;
  idPrefix?: string;
}

function sanitizeSectionKey(key: string) {
  return key.replace(/[^a-zA-Z0-9_-]/g, '-');
}

export function getAdminCollapsibleSectionId(idPrefix: string, key: string) {
  return `${idPrefix}-${sanitizeSectionKey(key)}`;
}

function buildSectionContentId(idPrefix: string, key: string) {
  return `${getAdminCollapsibleSectionId(idPrefix, key)}-content`;
}

export function AdminCollapsibleSections({
  sections,
  defaultCollapsedKeys = [],
  className,
  sectionClassName,
  contentClassName,
  idPrefix = 'admin-collapsible-section',
}: AdminCollapsibleSectionsProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set(defaultCollapsedKeys));

  useEffect(() => {
    const openSectionFromHash = () => {
      const hash = decodeURIComponent(window.location.hash.replace(/^#/, ''));

      if (!hash) {
        return;
      }

      const matchedSection = sections.find((section) => {
        const sectionId = getAdminCollapsibleSectionId(idPrefix, section.key);
        return hash === sectionId || hash === buildSectionContentId(idPrefix, section.key);
      });

      if (!matchedSection) {
        return;
      }

      setCollapsed((previous) => {
        if (!previous.has(matchedSection.key)) {
          return previous;
        }

        const next = new Set(previous);
        next.delete(matchedSection.key);
        return next;
      });
    };

    openSectionFromHash();
    window.addEventListener('hashchange', openSectionFromHash);

    return () => {
      window.removeEventListener('hashchange', openSectionFromHash);
    };
  }, [idPrefix, sections]);

  const toggleSection = (key: string) => {
    setCollapsed((previous) => {
      const next = new Set(previous);

      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }

      return next;
    });
  };

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {sections.map((section) => {
        const isCollapsed = collapsed.has(section.key);
        const contentId = buildSectionContentId(idPrefix, section.key);

        return (
          <div
            key={section.key}
            id={getAdminCollapsibleSectionId(idPrefix, section.key)}
            className={cn('bg-card rounded-lg border shadow-sm', sectionClassName)}
          >
            <button
              type="button"
              aria-expanded={!isCollapsed}
              aria-controls={contentId}
              className="hover:bg-muted/50 flex w-full items-center justify-between gap-3 px-6 py-4 text-left"
              onClick={() => toggleSection(section.key)}
            >
              <span className="flex items-center gap-2 text-base font-semibold">
                {section.label}
                {section.badge}
              </span>
              {isCollapsed ? (
                <ChevronRight className="text-muted-foreground size-4" />
              ) : (
                <ChevronDown className="text-muted-foreground size-4" />
              )}
            </button>

            {!isCollapsed ? (
              <div id={contentId} className={cn('border-t px-6 py-6', contentClassName)}>
                {section.content}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
