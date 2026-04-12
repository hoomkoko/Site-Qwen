export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';

import { getAdminGatewayBaseUrl } from '@/lib/admin-gateway';

const startTime = Date.now();

function getGatewaySource() {
  if (process.env.SEALAND_ADMIN_GATEWAY_URL) {
    return 'SEALAND_ADMIN_GATEWAY_URL';
  }

  if (process.env.STOREFRONT_INTERNAL_URL) {
    return 'STOREFRONT_INTERNAL_URL';
  }

  if (process.env.NEXT_PUBLIC_STOREFRONT_URL) {
    return 'NEXT_PUBLIC_STOREFRONT_URL';
  }

  return 'fallback';
}

export async function GET() {
  const uptime = Math.floor((Date.now() - startTime) / 1000);
  const gatewayUrl = `${getAdminGatewayBaseUrl()}/api/health`;

  try {
    const response = await fetch(gatewayUrl, {
      cache: 'no-store',
      headers: {
        accept: 'application/json',
      },
      signal: AbortSignal.timeout(5000),
    });

    const payload = NextResponse.json(
      {
        status: response.ok ? 'ok' : 'degraded',
        service: 'super-admin',
        gateway: response.ok ? 'reachable' : 'unhealthy',
        gatewaySource: getGatewaySource(),
        gatewayStatusCode: response.status,
        uptime,
        timestamp: new Date().toISOString(),
      },
      { status: response.ok ? 200 : 503 }
    );

    return payload;
  } catch {
    return NextResponse.json(
      {
        status: 'degraded',
        service: 'super-admin',
        gateway: 'unreachable',
        gatewaySource: getGatewaySource(),
        uptime,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
