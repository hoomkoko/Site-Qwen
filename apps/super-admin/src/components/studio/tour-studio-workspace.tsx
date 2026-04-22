'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import type { StudioMutationState } from '@/app/(protected)/tours/actions';
import type { MediaPickerAsset } from '@/components/feature/media/media-picker-field';
import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';
import {
  resolveInitialOptionDrawerState,
  type TourStudioDrawerState,
} from '@/lib/tour-studio-workspace-state';

import { OptionStudioDrawer } from './option-studio-drawer';
import { PreviewDialog } from './preview-dialog';
import { TourStudioEditorForm } from './tour-studio-editor-form';
import { type FormSection, getFirstSectionForTab } from './tour-studio-section-cards';
import { DEFAULT_TAB, type TourStudioTabId } from './tour-studio-tab-defs';
import { WorkspaceHeader } from './workspace-header';

type DrawerState = TourStudioDrawerState;

export function TourStudioWorkspace({
  studio,
  mediaAssets,
  releaseFeedbackStatus,
  releaseFeedbackMessage,
  initialSection,
  initialTab = DEFAULT_TAB,
  showPhase3Nav = true,
  initialOptionId = null,
  createOptionInDrawer = false,
  openOptionsDrawer = false,
  initialPreviewOpen = false,
}: {
  studio: SuperAdminTourStudio;
  mediaAssets?: MediaPickerAsset[];
  releaseFeedbackStatus: 'success' | 'error' | null;
  releaseFeedbackMessage: string | null;
  initialSection?: FormSection;
  initialTab?: TourStudioTabId;
  showPhase3Nav?: boolean;
  initialOptionId?: string | null;
  createOptionInDrawer?: boolean;
  openOptionsDrawer?: boolean;
  initialPreviewOpen?: boolean;
}) {
  const router = useRouter();
  void showPhase3Nav;

  const initialFocusedSection = initialSection ?? getFirstSectionForTab(initialTab);
  const [focusedSection, setFocusedSection] = useState<FormSection>(initialFocusedSection);
  const requiresFirstOption = studio.options.length === 0;
  const [previewOpen, setPreviewOpen] = useState(initialPreviewOpen);
  const [editorDirty, setEditorDirty] = useState(false);
  const [drawerState, setDrawerState] = useState<DrawerState>(
    resolveInitialOptionDrawerState({
      createOptionInDrawer,
      initialOptionId,
      openOptionsDrawer,
      optionsCount: studio.options.length,
    })
  );

  const handleFocusSection = useCallback((section: FormSection) => {
    setFocusedSection(section);
  }, []);

  const handleOpenPreview = useCallback(() => setPreviewOpen(true), []);
  const handleClosePreview = useCallback(() => setPreviewOpen(false), []);
  const handleOpenOptions = useCallback(
    () => setDrawerState(requiresFirstOption ? 'create' : 'list'),
    [requiresFirstOption]
  );
  const handleOpenOption = useCallback((optionId: string) => setDrawerState(optionId), []);
  const handleCloseDrawer = useCallback(() => {
    setDrawerState('closed');
    handleFocusSection('options');
  }, [handleFocusSection]);
  const handleAfterOptionSave = useCallback(
    (result?: Pick<StudioMutationState, 'entityId'>) => {
      void result;
      handleFocusSection('options');
      router.refresh();
    },
    [handleFocusSection, router]
  );

  const drawerOpen = drawerState !== 'closed';
  const drawerInitialOptionId = drawerState === 'list' ? null : drawerState;

  return (
    <div className="ts-workspace">
      <WorkspaceHeader
        studio={studio}
        onFocusSection={handleFocusSection}
        onOpenPreview={handleOpenPreview}
        onOpenOptions={handleOpenOptions}
      />

      {releaseFeedbackStatus && releaseFeedbackMessage && (
        <p className={`form-alert form-alert-${releaseFeedbackStatus} ts-release-alert`}>
          {releaseFeedbackMessage}
        </p>
      )}

      <div className="ts-body">
        <main className="ts-overview">
          <TourStudioEditorForm
            studio={studio}
            mediaAssets={mediaAssets}
            requestedSection={focusedSection}
            showInternalHeader={false}
            showInternalSectionNav={false}
            onSectionChange={setFocusedSection}
            onDirtyChange={setEditorDirty}
            onOpenOptions={(optionId) =>
              optionId ? handleOpenOption(optionId) : handleOpenOptions()
            }
          />
        </main>
      </div>

      {previewOpen && (
        <PreviewDialog
          studio={studio}
          stale={editorDirty}
          onFocusSection={handleFocusSection}
          onOpenOptions={handleOpenOptions}
          onClose={handleClosePreview}
        />
      )}
      {drawerOpen && (
        <OptionStudioDrawer
          studio={studio}
          initialOptionId={drawerInitialOptionId}
          onClose={handleCloseDrawer}
          onAfterSave={handleAfterOptionSave}
        />
      )}
    </div>
  );
}
