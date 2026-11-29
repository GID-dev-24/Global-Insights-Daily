import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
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
};

export default nextConfig;
