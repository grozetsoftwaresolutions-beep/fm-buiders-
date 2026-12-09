import { defineConfig, globalIgnores } from 'eslint/config';
import next from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';

export default defineConfig([...next, ...typescript, globalIgnores([
  '.next/**', 'next-env.d.ts', '.npm-cache/**', 'test-results/**', 'playwright-report/**', 'artifacts/**',
  '.cloudflare/**', '.vinext/**', 'dist/**',
])]);
