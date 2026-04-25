import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs';
import path from 'path';

const isDev = process.env.NODE_ENV !== 'production';
const scriptSrc = [
  "'self'",
  "'unsafe-inline'",
  ...(isDev ? ["'unsafe-eval'"] : []),
  'https://hcaptcha.com',
  'https://*.hcaptcha.com',
  'https://sandbox-static.iyzipay.com',
  'https://static.iyzipay.com',
  'https://maps.googleapis.com',
].join(' ');

const securityHeaders = [
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      `script-src ${scriptSrc}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://hcaptcha.com https://*.hcaptcha.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob: https://sitesealandtrip.duckdns.org https://sealandtrip.com https://www.sealandtrip.com https://flagcdn.com https://maps.gstatic.com https://maps.googleapis.com https://*.google.com https://*.googleusercontent.com https://img.youtube.com https://i.ytimg.com",
      "connect-src 'self' https://hcaptcha.com https://*.hcaptcha.com https://sandbox-api.iyzipay.com https://api.iyzipay.com https://*.sentry.io https://*.ingest.sentry.io https://maps.googleapis.com",
      "worker-src 'self' blob:",
      'frame-src https://hcaptcha.com https://*.hcaptcha.com https://sandbox-api.iyzipay.com https://api.iyzipay.com https://www.youtube.com https://www.youtube-nocookie.com https://www.instagram.com https://*.instagram.com',
      "frame-ancestors 'none'",
    ].join('; '),
  },
];

const crossOriginMediaHeaders = [
  { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
  { key: 'Access-Control-Allow-Origin', value: '*' },
];

const origin = (process.env.NEXT_PUBLIC_BASE_URL || 'https://sitesealandtrip.duckdns.org').replace(
  /\/$/,
  ''
);
const adminOrigin = process.env.SUPER_ADMIN_ORIGIN ?? '';
const distDir = process.env.NEXT_DIST_DIR?.trim();

const legacySeoRedirects = [
  { source: '/st_tour/:slug', destination: '/tours/:slug', statusCode: 301 },
  { source: '/about', destination: '/about-us', statusCode: 301 },
  { source: '/contact', destination: '/contact-us', statusCode: 301 },
  { source: '/faqs', destination: '/faq', statusCode: 301 },
  { source: '/terms', destination: '/terms-and-conditions', statusCode: 301 },
  { source: '/policies', destination: '/privacy-policy', statusCode: 301 },
] as const;

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  ...(distDir ? { distDir } : {}),
  transpilePackages: [
    '@sealand/admin-sdk',
    '@sealand/auth',
    '@sealand/catalog-types',
    '@sealand/ui',
    '@sealand/validation',
  ],
  turbopack: {
    root: path.resolve(process.cwd(), '../..'),
  },
  outputFileTracingIncludes: {
    '/**': ['./src/generated/prisma/**/*'],
  },
  serverExternalPackages: ['iyzipay'],
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2560, 3840],
    qualities: [75, 90],
    remotePatterns: [
      { protocol: 'https', hostname: 'sitesealandtrip.duckdns.org' },
      { protocol: 'https', hostname: 'sealandtrip.com' },
      { protocol: 'https', hostname: 'www.sealandtrip.com' },
      { protocol: 'https', hostname: 'img.youtube.com' },
      { protocol: 'https', hostname: 'i.ytimg.com' },
      { protocol: 'https', hostname: 'maps.gstatic.com' },
      { protocol: 'https', hostname: 'maps.googleapis.com' },
      { protocol: 'https', hostname: 'flagcdn.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
    ],
  },
  async redirects() {
    // HTTP → HTTPS: second safety layer behind Traefik. Only active when
    // NEXT_PUBLIC_BASE_URL is set and starts with https://.
    const httpsRedirect = origin.startsWith('https://')
      ? [
          {
            source: '/:path*',
            has: [{ type: 'header' as const, key: 'x-forwarded-proto', value: 'http' }],
            destination: `${origin}/:path*`,
            statusCode: 301 as const,
          },
        ]
      : [];

    return [...legacySeoRedirects, ...httpsRedirect];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/uploads/:path*',
          destination: '/api/serve-upload/:path*',
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        // Restrict API routes to same origin + super-admin
        source: '/api/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: adminOrigin || origin || 'same-origin',
          },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization, X-CSRF-Token',
          },
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
        ],
      },
      {
        // Allow cross-origin loading of uploaded assets (images etc.)
        source: '/uploads/:path*',
        headers: crossOriginMediaHeaders,
      },
      {
        source: '/api/serve-upload/:path*',
        headers: crossOriginMediaHeaders,
      },
      {
        source: '/fotolar/:path*',
        headers: crossOriginMediaHeaders,
      },
      {
        source: '/images/:path*',
        headers: crossOriginMediaHeaders,
      },
      {
        source: '/logolar/:path*',
        headers: crossOriginMediaHeaders,
      },
      {
        source: '/videos/:path*',
        headers: crossOriginMediaHeaders,
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  disableLogger: true,
  automaticVercelMonitors: false,
});
