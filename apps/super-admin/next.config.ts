import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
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
};

export default nextConfig;
