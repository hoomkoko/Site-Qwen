import { NextResponse, type NextRequest } from 'next/server';

const SUPER_ADMIN_PERMISSIONS_POLICY = 'camera=(), microphone=(), geolocation=()';

interface AdminToursResponse {
  tours: Array<{
    id: string;
    title?: string | null;
    category?: { name?: string | null } | null;
    location?: { name?: string | null } | null;
  }>;
  pagination?: {
    totalPages?: number;
  };
}

interface AdminTourOptionRecord {
  id: string;
}

function getAdminGatewayBaseUrl() {
  const candidate =
    process.env.SEALAND_ADMIN_GATEWAY_URL ??
    process.env.STOREFRONT_INTERNAL_URL ??
    process.env.NEXT_PUBLIC_STOREFRONT_URL ??
    'http://127.0.0.1:3000';

  return candidate.replace(/\/+$/, '');
}

function buildTourStudioOptionsHref(tourId: string, optionId?: string, createOption?: boolean) {
  const params = new URLSearchParams({ section: 'options' });

  if (optionId) {
    params.set('optionId', optionId);
  }

  if (createOption) {
    params.set('createOption', '1');
  }

  return `/tours/${tourId}?${params.toString()}`;
}

function withSecurityHeaders(response: NextResponse) {
  response.headers.set('Permissions-Policy', SUPER_ADMIN_PERMISSIONS_POLICY);
  return response;
}

async function fetchGateway<T>(request: NextRequest, path: string): Promise<T | null> {
  const headers = new Headers({ accept: 'application/json' });
  const cookie = request.headers.get('cookie');

  if (cookie) {
    headers.set('cookie', cookie);
  }

  try {
    const response = await fetch(`${getAdminGatewayBaseUrl()}${path}`, {
      method: 'GET',
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function matchesTourQuery(tour: AdminToursResponse['tours'][number], query: string) {
  if (!query) {
    return true;
  }

  return [tour.title, tour.category?.name, tour.location?.name]
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    .some((value) => value.toLowerCase().includes(query));
}

async function listTours(request: NextRequest) {
  const firstPage = await fetchGateway<AdminToursResponse>(
    request,
    '/api/admin/tours?limit=100&page=1'
  );

  if (!firstPage) {
    return [];
  }

  const tours = [...firstPage.tours];
  const totalPages = firstPage.pagination?.totalPages ?? 1;

  if (totalPages <= 1) {
    return tours;
  }

  const remainingPages = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) =>
      fetchGateway<AdminToursResponse>(request, `/api/admin/tours?limit=100&page=${index + 2}`)
    )
  );

  for (const page of remainingPages) {
    if (!page) {
      continue;
    }

    tours.push(...page.tours);
  }

  return tours;
}

async function resolveTourIdForOption(request: NextRequest, optionId: string) {
  const tours = await listTours(request);

  for (const tour of tours) {
    const options = await fetchGateway<AdminTourOptionRecord[]>(
      request,
      `/api/admin/tours/${tour.id}/options`
    );

    if (options?.some((option) => option.id === optionId)) {
      return tour.id;
    }
  }

  return null;
}

async function resolveDefaultOptionsRedirect(request: NextRequest) {
  const tour = request.nextUrl.searchParams.get('tour')?.trim() || '';
  const option = request.nextUrl.searchParams.get('option')?.trim() || '';
  const query = request.nextUrl.searchParams.get('query')?.trim().toLowerCase() || '';
  const create = request.nextUrl.searchParams.get('create') === '1';

  if (tour) {
    return buildTourStudioOptionsHref(tour, option || undefined, create);
  }

  const tours = await listTours(request);

  for (const tourRecord of tours) {
    if (!matchesTourQuery(tourRecord, query)) {
      continue;
    }

    const options = await fetchGateway<AdminTourOptionRecord[]>(
      request,
      `/api/admin/tours/${tourRecord.id}/options`
    );

    if (!options?.length) {
      continue;
    }

    if (option) {
      const matchedOption = options.find((item) => item.id === option);
      if (matchedOption) {
        return buildTourStudioOptionsHref(tourRecord.id, matchedOption.id, create);
      }
      continue;
    }

    return buildTourStudioOptionsHref(tourRecord.id, options[0]?.id, create);
  }

  return '/tours';
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/catalog/options') {
    const destination = await resolveDefaultOptionsRedirect(request);
    return withSecurityHeaders(
      NextResponse.redirect(new URL(destination, request.url), { status: 307 })
    );
  }

  const optionMatch = pathname.match(/^\/catalog\/options\/([^/]+)$/);
  if (optionMatch) {
    const optionId = decodeURIComponent(optionMatch[1]);
    const tourId = await resolveTourIdForOption(request, optionId);
    const destination = tourId
      ? buildTourStudioOptionsHref(tourId, optionId)
      : '/tours?optionRedirect=unavailable';

    return withSecurityHeaders(
      NextResponse.redirect(new URL(destination, request.url), { status: 307 })
    );
  }

  return withSecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
