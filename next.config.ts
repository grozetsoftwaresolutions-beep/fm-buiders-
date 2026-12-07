import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  output: 'standalone',
  outputFileTracingIncludes: {'/*': ['./node_modules/@img/sharp-*/lib/**/*', './node_modules/@node-rs/argon2-*/**/*.node']},
  experimental: { cpus: 2 },
};
export default config;
