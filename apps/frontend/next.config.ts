import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Lets a production build run beside `next dev` without sharing .next.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  transpilePackages: [
    '@depthguard/config',
    '@depthguard/shared-types',
  ],
};

export default nextConfig;
