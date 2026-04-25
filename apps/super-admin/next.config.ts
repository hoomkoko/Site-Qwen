import type { NextConfig } from 'next';
import path from 'path';

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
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
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://sitesealandtrip.duckdns.org https://sealandtrip.com https://www.sealandtrip.com https://img.youtube.com https://i.ytimg.com",
      "connect-src 'self' https://sitesealandtrip.duckdns.org https://sealandtrip.com https://www.sealandtrip.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "object-src 'none'",
    ].join('; '),
  },
];

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  allowedDevOrigins: ['127.0.0.1'],
  experimental: {
    serverActions: {
      bodySizeLimit: '100mb',
    },
  },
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
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'sitesealandtrip.duckdns.org' },
      { protocol: 'https', hostname: 'sealandtrip.com' },
      { protocol: 'https', hostname: 'www.sealandtrip.com' },
      { protocol: 'https', hostname: 'img.youtube.com' },
      { protocol: 'https', hostname: 'i.ytimg.com' },
    ],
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
      // Legacy route wildcard catches — permanent redirects for old bookmarks
      { source: '/catalog/tours/new', destination: '/tours/new', permanent: true },
      {
        source: '/catalog/tours/:tourId/preview',
        destination: '/tours/:tourId/preview',
        permanent: true,
      },
      { source: '/catalog/tours/:tourId', destination: '/tours/:tourId', permanent: true },
      { source: '/catalog/categories', destination: '/taxonomy/categories', permanent: true },
      { source: '/catalog/destinations', destination: '/taxonomy/destinations', permanent: true },
      { source: '/catalog/locations', destination: '/taxonomy/destinations', permanent: true },
      { source: '/catalog/:path*', destination: '/tours', permanent: true },
      { source: '/content-media/library', destination: '/media', permanent: true },
      { source: '/content-media/reviews', destination: '/reviews', permanent: true },
      { source: '/content-media/:path*', destination: '/media', permanent: true },
      { source: '/merchandising/homepage', destination: '/homepage', permanent: true },
      { source: '/merchandising/collections', destination: '/homepage', permanent: true },
      { source: '/merchandising/:path*', destination: '/homepage', permanent: true },
      { source: '/pricing-inventory/availability', destination: '/tours', permanent: true },
      { source: '/pricing-inventory/pricing-rules', destination: '/tours', permanent: true },
      { source: '/pricing-inventory/:path*', destination: '/tours', permanent: true },
      { source: '/governance/audit', destination: '/users-access', permanent: true },
      { source: '/governance/roles', destination: '/users-access', permanent: true },
      { source: '/governance/feature-flags', destination: '/settings', permanent: true },
      { source: '/governance/releases', destination: '/tours?view=unpublished', permanent: true },
      { source: '/governance/:path*', destination: '/users-access', permanent: true },
      { source: '/releases', destination: '/tours?view=unpublished', permanent: true },
      { source: '/overview', destination: '/dashboard', permanent: true },
      { source: '/audit', destination: '/users-access', permanent: true },
    ];
  },
};

export default nextConfig;
