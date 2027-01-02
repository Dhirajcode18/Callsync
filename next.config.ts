import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Amplify packages the production server's build under .next.
  distDir: process.env.NODE_ENV === "development" ? process.env.NEXT_DIST_DIR || ".next-api" : ".next",
  turbopack: {root: __dirname},
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/*": ["./frontend-dist/**/*"],
  },
};

export default nextConfig;
