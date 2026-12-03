// Two builds from one page (spec 02 design section 1).
// WHTH_MODE=direct: static export for GitHub Pages; the browser reads the sources. The route files
// (route.server.ts) are left out: without the 'server.ts' page extension they are not route files.
// Any other value: the server version for Amplify Hosting, with the records, claims and words routes.
const direct = process.env.WHTH_MODE === 'direct';
const basePath = direct ? (process.env.WHTH_BASE_PATH ?? '/what-haunts-this-house') : '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@what-haunts/records'],
  // TypeScript 7 checks every file from the root (npm run typecheck). Next's own check would need
  // TypeScript 5's compiler API, which is installed here only so Next can read tsconfig.json (design 0.6).
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  // WHTH_SERVER_URL (static build only): the function URL that answers /api/words (spec 04 requirement 8).
  env: { NEXT_PUBLIC_WHTH_MODE: direct ? 'direct' : 'server', NEXT_PUBLIC_WHTH_SERVER_URL: direct ? (process.env.WHTH_SERVER_URL ?? '') : '' },
  ...(direct
    ? { output: 'export', basePath, assetPrefix: basePath, trailingSlash: true, images: { unoptimized: true }, pageExtensions: ['tsx', 'ts'] }
    : { pageExtensions: ['server.ts', 'tsx', 'ts'] }),
};

export default nextConfig;
