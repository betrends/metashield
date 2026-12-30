import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
const supabaseHttp = supabase?.origin ?? "";
const supabaseSocket = supabase ? `${supabase.protocol === "http:" ? "ws" : "wss"}://${supabase.host}` : "";

// What pages may load and where they may send data. Inline scripts stay
// allowed because the public pages are pre-built (a per-request code would
// make every page slower); everything else is limited to us, Supabase
// and the visitor counters (Vercel, and Cloudflare which adds its own script).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com https://static.cloudflareinsights.com`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseHttp} https://i.ytimg.com https://img.youtube.com`,
  "font-src 'self'",
  `connect-src 'self' ${supabaseHttp} ${supabaseSocket}`,
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
  `media-src 'self' blob: ${supabaseHttp}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  compress: true,
  poweredByHeader: false,
  // Fonts and shield for the "Protected by MetaShield" badge images.
  outputFileTracingIncludes: {
    "/api/portal/badge": ["./assets/fonts/**/*", "./assets/badge/**/*"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
