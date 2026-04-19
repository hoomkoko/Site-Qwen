'use server';

// Re-export from canonical location — this file is deprecated.
// All imports should be updated to use '@/app/(protected)/media/actions'.
export {
  type MediaUploadQueueState,
  uploadMediaQueueAction,
  uploadMediaInlineAction,
  updateMediaReviewAction,
  archiveMediaAssetAction,
  restoreMediaAssetAction,
  replaceMediaAssetFileAction,
  reorderMediaAssetsAction,
  quickApproveMediaAction,
  quickFlagMediaAction,
  batchApproveMediaAction,
  batchFlagMediaAction,
  batchArchiveMediaAction,
} from '../../media/actions';
