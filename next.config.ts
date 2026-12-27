import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  // e2e builds into its own folder (NEXT_DIST_DIR=.next-e2e) so tests never clobber a running local server
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"] },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          // the agent page's voice input needs the microphone on this origin only; camera and location stay off everywhere
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/classic", destination: "/", permanent: true },
      // one address for every page: www and the retired .tech domain would otherwise be second copies of the whole site
      { source: "/:path*", has: [{ type: "host", value: "www.mohammad-rizwan.com" }], destination: "https://mohammad-rizwan.com/:path*", permanent: true },
      { source: "/:path*", has: [{ type: "host", value: "mohammad-rizwan.tech" }], destination: "https://mohammad-rizwan.com/:path*", permanent: true },
      { source: "/:path*", has: [{ type: "host", value: "www.mohammad-rizwan.tech" }], destination: "https://mohammad-rizwan.com/:path*", permanent: true },
    ];
  },
};

// With the Sentry auth token (set on Vercel by the integration) the build uploads source maps, so stack traces
// point at the real source; without it (local, CI) the config is left exactly as it is.
export default process.env.SENTRY_AUTH_TOKEN
  ? withSentryConfig(nextConfig, { org: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT, authToken: process.env.SENTRY_AUTH_TOKEN, silent: true, telemetry: false })
  : nextConfig;
