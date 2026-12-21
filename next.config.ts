import type { NextConfig } from "next";

// Everything the app loads is served from its own origin, the Supabase project
// (API, auth and storage), or a data/blob URL the app builds itself.
const supabase = ["https://*.supabase.co", "https://*.supabase.in"];
const supabaseSockets = ["wss://*.supabase.co", "wss://*.supabase.in"];
const contentSecurityPolicy = [
  "default-src 'self'",
  // Next serves its own bootstrap inline. Turbopack also needs eval while developing.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase.join(" ")}`,
  "font-src 'self' data:",
  `connect-src 'self' ${[...supabase, ...supabaseSockets].join(" ")}`,
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
      ],
    }];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "**.supabase.in",
      },
    ],
  },
  // Skip static prerendering for pages that use Supabase auth
  // These pages will be rendered on-demand
  experimental: {
    // Turbopack is used by default in dev
  },
};

export default nextConfig;
