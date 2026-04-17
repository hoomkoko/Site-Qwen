import type { NextConfig } from 'next';
import path from 'path';

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
];

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  typescript: {
    // Docker deploy pipeline runs explicit `npm run typecheck` first.
    // Skip Next's second TS pass in constrained builders to avoid opaque TS-stage crashes.
    ignoreBuildErrors: process.env.SKIP_NEXT_TYPECHECK === '1',
  },
  transpilePackages: [
    '@sealand/admin-sdk',
    '@sealand/auth',
    '@sealand/catalog-types',
    '@sealand/ui',
    '@sealand/validation',
  ],
  outputFileTracingRoot: path.resolve(process.cwd(), '../..'),
  turbopack: {
    root: path.resolve(process.cwd(), '../..'),
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      { source: '/catalog', destination: '/tours', permanent: false },
      { source: '/catalog/tours', destination: '/tours', permanent: false },
      { source: '/catalog/tours/new', destination: '/tours/new', permanent: false },
      {
        source: '/catalog/tours/:tourId/preview',
        destination: '/tours/:tourId/preview',
        permanent: false,
      },
      { source: '/catalog/tours/:tourId', destination: '/tours/:tourId', permanent: false },
      { source: '/catalog/options', destination: '/tours', permanent: false },
      { source: '/catalog/options/:optionId', destination: '/tours', permanent: false },
      { source: '/catalog/categories', destination: '/taxonomy/categories', permanent: false },
      {
        source: '/catalog/destinations',
        destination: '/taxonomy/destinations',
        permanent: false,
      },
      { source: '/catalog/locations', destination: '/taxonomy/destinations', permanent: false },
      { source: '/content-media/library', destination: '/media', permanent: false },
      { source: '/content-media/reviews', destination: '/reviews', permanent: false },
      { source: '/pricing-inventory/availability', destination: '/tours', permanent: false },
      { source: '/pricing-inventory/pricing-rules', destination: '/tours', permanent: false },
      { source: '/merchandising', destination: '/homepage', permanent: false },
      { source: '/merchandising/homepage', destination: '/homepage', permanent: false },
      { source: '/merchandising/collections', destination: '/homepage', permanent: false },
      { source: '/governance/audit', destination: '/users-access', permanent: false },
      { source: '/governance/roles', destination: '/users-access', permanent: false },
      { source: '/governance/feature-flags', destination: '/settings', permanent: false },
      { source: '/governance/releases', destination: '/tours?view=unpublished', permanent: false },
      { source: '/releases', destination: '/tours?view=unpublished', permanent: false },
      { source: '/overview', destination: '/dashboard', permanent: false },
      { source: '/audit', destination: '/users-access', permanent: false },
    ];
  },
};

export default nextConfig;
