import '@/styles/home.css';

import { HomePageShell } from '@/app/home/components/HomePageShell';
import { getHomepageData } from '@/app/home/homepage-data';
import { requireAdminCapabilityPageAccess } from '@/features/admin/shared/utils/require-admin-capability-page-access';

export const dynamic = 'force-dynamic';

type PreviewDevice = 'desktop' | 'tablet' | 'mobile';
type PreviewLocale = 'default' | 'en-GB' | 'tr-TR';

interface HomepagePreviewPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function resolvePreviewDevice(value: string | string[] | undefined): PreviewDevice {
  const candidate = getSingleParam(value);
  if (candidate === 'tablet' || candidate === 'mobile') {
    return candidate;
  }

  return 'desktop';
}

function resolvePreviewLocale(value: string | string[] | undefined): PreviewLocale {
  const candidate = getSingleParam(value);
  if (candidate === 'en-GB' || candidate === 'tr-TR') {
    return candidate;
  }

  return 'default';
}

export default async function HomepagePreviewPage({ searchParams }: HomepagePreviewPageProps) {
  await requireAdminCapabilityPageAccess('homepage:manage');

  const params = (await searchParams) ?? {};
  const previewState = getSingleParam(params.state) === 'draft' ? 'draft' : 'live';
  const previewDevice = resolvePreviewDevice(params.device);
  const previewLocale = resolvePreviewLocale(params.locale);
  const data = await getHomepageData({ previewState });

  return (
    <HomePageShell
      data={data}
      previewMeta={{
        state: previewState,
        device: previewDevice,
        locale: previewLocale,
      }}
    />
  );
}
