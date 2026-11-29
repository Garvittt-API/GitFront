import type { NextConfig } from 'next';

/**
 * Next.js configuration.
 *
 * - `src` layout is used (code lives under `src/`).
 * - Transpile the Auth.js v5 beta package so it builds cleanly on the current
 *   toolchain (the `next-auth` beta ships ESM that benefits from explicit
 *   transpilation under Next's webpack pipeline).
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['next-auth'],
};

export default nextConfig;
