import type { NextConfig } from "next";

const wpHosts = new Set<string>([
  "cms.globalinsightsdaily.com",
  "young-darkgray-narwhal-56.hostingersite.com",
]);
const rawWpBase = process.env.WP_BASE_URL?.trim();
if (rawWpBase) {
  try {
    const parsed = new URL(rawWpBase);
    if (parsed.hostname) {
      wpHosts.add(parsed.hostname);
    }
  } catch {
    // Validated strictly at runtime in server-only WordPress client.
  }
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  htmlLimitedBots: /.*/,
  experimental: {
    cpus: 2,
    staticGenerationMaxConcurrency: 2,
    staticGenerationMinPagesPerWorker: 50,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    minimumCacheTTL: 3600,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: Array.from(wpHosts).map((hostname) => ({
      protocol: "https" as const,
      hostname,
      pathname: "/wp-content/uploads/**",
    })),
  },
  async redirects() {
    return [
      {
        source: "/category/artificial-intelligence",
        destination: "/category/tech/artificial-intelligence",
        permanent: true,
      },
      {
        source: "/category/crypto",
        destination: "/category/tech/cryptocurrency",
        permanent: true,
      },
      {
        source: "/category/gaming",
        destination: "/category/tech/gaming",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/post-sitemap-:slug.xml",
        destination: "/api/post-sitemap/:slug",
      },
    ];
  },
};

export default nextConfig;
