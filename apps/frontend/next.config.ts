import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@depthguard/config',
    '@depthguard/shared-types',
    '@depthguard/validation',
  ],
};

export default nextConfig;
