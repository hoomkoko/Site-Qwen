'use client';

import { Button } from '@/components/ui/button';
import {
  AdminCollapsibleSections,
  AdminEditorShell,
  type AdminCollapsibleSection,
  type AdminEditorSaveStatus,
} from '@/features/admin/shared/components';

export type HomepageSection = AdminCollapsibleSection;

export interface HomepageEditorLayoutProps {
  saveStatus: AdminEditorSaveStatus;
  onSave: () => void;
  onBack: () => void;
  sections: HomepageSection[];
}

export function HomepageEditorLayout({
  saveStatus,
  onSave,
  onBack,
  sections,
}: HomepageEditorLayoutProps) {
  return (
    <AdminEditorShell
      title="Homepage CMS"
      subtitle="Control hero, featured content, destinations, and trust signals."
      saveStatus={saveStatus}
      onBack={onBack}
      backLabel="Back"
      actions={
        <Button size="sm" onClick={onSave} disabled={saveStatus === 'saving'}>
          {saveStatus === 'saving' ? 'Saving...' : 'Save & Publish'}
        </Button>
      }
    >
      <AdminCollapsibleSections sections={sections} idPrefix="homepage-editor-section" />
    </AdminEditorShell>
  );
}
