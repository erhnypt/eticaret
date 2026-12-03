import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@eticaret/ui', '@eticaret/shared-types'],
  poweredByHeader: false,
};
export default config;
