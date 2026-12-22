import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compress: true,
  // Fonts for the "Protected by MetaShield" badge images.
  outputFileTracingIncludes: {
    "/api/portal/badge": ["./assets/fonts/**/*"],
  },
};

export default nextConfig;
