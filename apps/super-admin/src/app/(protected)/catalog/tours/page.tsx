import { redirect } from 'next/navigation';

/* Route consolidated into /tours — see ADR-07 Phase 5. */
export default function CatalogToursRedirect() {
  redirect('/tours');
}
