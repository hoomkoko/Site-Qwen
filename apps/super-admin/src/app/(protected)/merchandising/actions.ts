'use server';

// Re-export from canonical location — this file is deprecated.
// All imports should be updated to use '@/app/(protected)/homepage/actions'.
export {
  type HomepageMutationState,
  saveHomepageDraftAction,
  publishHomepageAction,
  rollbackHomepageVersionAction,
} from '../homepage/actions';
