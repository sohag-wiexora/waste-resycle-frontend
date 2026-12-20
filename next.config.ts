import type { NextConfig } from "next";

/**
 * LOOPWISE frontend -> Express API topology (same-site proxy):
 * - The browser only ever talks to the frontend origin. `/api/*` is rewritten to
 *   the Express backend so Better Auth cookies stay first-party and host-only.
 * - `BACKEND_ORIGIN` is server-side configuration (never exposed to the browser).
 */
const backendOrigin = (process.env.BACKEND_ORIGIN ?? "http://localhost:5000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
