'use client';

import { useMemo, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import {
  AdminCollapsibleSections,
  AdminEditorShell,
  getAdminCollapsibleSectionId,
  type AdminCollapsibleSection,
  type AdminEditorSaveStatus,
} from '@/features/admin/shared/components';

export type TourEditorSection = AdminCollapsibleSection;

export interface TourEditorLayoutProps {
  title: string;
  subtitle?: string;
  sections: TourEditorSection[];
  saveStatus: AdminEditorSaveStatus;
  onBack: () => void;
  onSave: () => void;
  onPreview?: () => void;
  onPublish?: () => void;
  publishDisabled?: boolean;
  publishLabel?: string;
  hasTourOptions?: boolean;
  tourOptionsHref?: string;
  actions?: ReactNode;
  inspector?: ReactNode;
  footer?: ReactNode;
}

export function TourEditorLayout({
  title,
  subtitle,
  sections,
  saveStatus,
  onBack,
  onSave,
  onPreview,
  onPublish,
  publishDisabled,
  publishLabel,
  hasTourOptions,
  tourOptionsHref,
  actions,
  inspector,
  footer,
}: TourEditorLayoutProps) {
  const navItems = useMemo(
    () =>
      sections.map((section) => ({
        id: section.key,
        label: section.label,
        href: `#${getAdminCollapsibleSectionId('tour-editor-section', section.key)}`,
      })),
    [sections]
  );

  return (
    <AdminEditorShell
      title={title}
      subtitle={subtitle}
      saveStatus={saveStatus}
      onBack={onBack}
      backLabel="Back"
      actions={
        <>
          {onPreview ? (
            <Button variant="outline" size="sm" onClick={onPreview}>
              Preview
            </Button>
          ) : null}
          {hasTourOptions && tourOptionsHref ? (
            <Button variant="outline" size="sm" asChild>
              <a href={tourOptionsHref}>Tour Options</a>
            </Button>
          ) : null}
          {onPublish ? (
            <Button variant="outline" size="sm" onClick={onPublish} disabled={publishDisabled}>
              {publishLabel ?? 'Publish'}
            </Button>
          ) : null}
          <Button size="sm" onClick={onSave} disabled={saveStatus === 'saving'}>
            {saveStatus === 'saving' ? 'Saving...' : 'Save'}
          </Button>
        </>
      }
      belowHeaderContent={actions}
      navItems={navItems}
      navTitle="Tour build"
      inspector={inspector}
      inspectorTitle="Overview"
      footer={footer}
    >
      <AdminCollapsibleSections sections={sections} idPrefix="tour-editor-section" />
    </AdminEditorShell>
  );
}
