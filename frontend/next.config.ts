import type { NextConfig } from "next";

// Where the Express API lives, for example https://api.example.com
// When set, the browser calls "/api/v1/..." on this site and Next.js forwards it.
// That keeps the API and the UI on one origin, which the backend guide asks for
// (HttpOnly SameSite=Lax session cookies).
const backendOrigin = process.env.BACKEND_ORIGIN;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    if (!backendOrigin) return [];
    return [{ source: "/api/v1/:path*", destination: `${backendOrigin}/api/v1/:path*` }];
  },
};

export default nextConfig;
