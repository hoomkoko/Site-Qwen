'use server';

// Re-export from canonical location — this file is deprecated.
// All imports should be updated to use '@/app/(protected)/tours/actions'.
export {
  type StudioMutationState,
  createTourStudioAction,
  updateTourStudioAction,
  createOptionStudioAction,
  updateOptionStudioAction,
  updateTourQuickAction,
  updateTourInlineFieldAction,
  updateToursBatchAction,
  updateTourReleaseAction,
  applyCatalogVersionAction,
  processScheduledCatalogReleasesAction,
  batchApproveCatalogVersionsAction,
  createChannelMappingAction,
  updateChannelMappingAction,
  deleteChannelMappingAction,
  duplicateOptionAction,
  setOptionDefaultAction,
  archiveOptionAction,
  updateCatalogQaIssueAction,
} from '../tours/actions';
