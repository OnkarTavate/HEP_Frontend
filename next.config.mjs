/** @type {import('next').NextConfig} */

const isDev = process.env.NODE_ENV === "development";
// Check if running on HTTPS (production domain) vs HTTP (local network)
const isHttps =
  process.env.USE_HTTPS === "true" ||
  (process.env.NODE_ENV === "production" &&
    process.env.USE_HTTPS !== "false" &&
    process.env.DISABLE_HTTPS_UPGRADE !== "true");

// Use 0.0.0.0 or localhost depending on environment
// This allows the frontend to work on both localhost and IP addresses
const backendHost = process.env.BACKEND_HOST || "localhost";

// In development, the frontend (port 3000) calls backend services on different
// ports (5001, 5005, 5006) and needs ws:// for Next.js HMR.  In production
// everything should go through the same origin via a reverse proxy.
const connectSrc = isDev
  ? [
    "'self'",
    `http://${backendHost}:5001`,
    `http://${backendHost}:5005`,
    `http://${backendHost}:5006`,
    `http://${backendHost}:5007`,
    `http://${backendHost}:5008`,
    `http://${backendHost}:5009`,
    `http://${backendHost}:5010`,
    `http://${backendHost}:5011`,
    `http://${backendHost}:5013`,
    `http://${backendHost}:7000`,
    "http://localhost:*",
    "ws://localhost:*",     // Next.js HMR websocket
    "wss://localhost:*",
  ].join(" ")
  : "'self'";

const razorpayMode = (process.env.NEXT_PUBLIC_RAZORPAY_MODE || process.env.RAZORPAY_MODE || "").trim().toLowerCase();

if (!razorpayMode || (razorpayMode !== "test" && razorpayMode !== "live")) {
  throw new Error(
    `[FATAL CONFIG] NEXT_PUBLIC_RAZORPAY_MODE must be explicitly set to 'test' or 'live'. Received: '${razorpayMode || "undefined"}'. Silent defaulting is disabled.`
  );
}

const nextConfig = {
  env: {
    NEXT_PUBLIC_RAZORPAY_MODE: razorpayMode,
  },
  outputFileTracingRoot: process.cwd(),
  // cisf.localhost = local test host for the CISF gate subdomain (see src/proxy.js)
  allowedDevOrigins: ['10.184.3.133', '14.139.180.47', 'apacs.chennaiport.gov.in', '127.0.0.1', 'cisf.localhost'],

  // Remove the "X-Powered-By: Next.js" header from all responses
  poweredByHeader: false,

  webpack: (config) => {
    // pdfjs-dist includes a Node-only code path that requires 'canvas'.
    // In the browser bundle this module is never actually used, so we
    // tell webpack to resolve it to an empty module.
    config.resolve.alias.canvas = false;
    return config;
  },

  // Enable gzip/brotli compression on all responses
  compress: true,

  async rewrites() {
    return [
      // ── Auth service (port 5006) ──────────────────────────────────────
      {
        source: "/api/auth/:path*",
        destination: `http://${backendHost}:5006/api/auth/:path*`,
      },
      {
        source: "/api/admin/payments/:path*",
        destination: `http://${backendHost}:5010/api/admin/payments/:path*`,
      },
      {
        source: "/api/admin/:path*",
        destination: `http://${backendHost}:5006/api/admin/:path*`,
      },

      // ── QR service (port 5007) ───────────────────────────────────────
      {
        source: "/api/qr/:path*",
        destination: `http://${backendHost}:5007/api/qr/:path*`,
      },

      // ── Approval-admin service (port 5005) ───────────────────────────
      {
        source: "/api/user/:path*",
        destination: `http://${backendHost}:5005/api/user/:path*`,
      },
      {
        source: "/api/blacklist/:path*",
        destination: `http://${backendHost}:5005/api/blacklist/:path*`,
      },
      {
        source: "/api/overstay/:path*",
        destination: `http://${backendHost}:5005/api/overstay/:path*`,
      },
      {
        source: "/api/pass-fee-master/:path*",
        destination: `http://${backendHost}:5005/api/pass-fee-master/:path*`,
      },
      {
        source: "/api/hep-rate/:path*",
        destination: `http://${backendHost}:5005/api/hep-rate/:path*`,
      },
      {
        source: "/api/bulk-pass/queue",
        destination: `http://${backendHost}:5005/api/bulk-pass/queue`,
      },
      {
        source: "/api/bulk-pass/:id/approve",
        destination: `http://${backendHost}:5005/api/bulk-pass/:id/approve`,
      },
      {
        source: "/api/bulk-pass/:id/reject",
        destination: `http://${backendHost}:5005/api/bulk-pass/:id/reject`,
      },
      {
        source: "/api/bulk-pass/:id/return",
        destination: `http://${backendHost}:5005/api/bulk-pass/:id/return`,
      },
      {
        source: "/api/bulk-pass/:batchId/persons/approve-all",
        destination:
          `http://${backendHost}:5005/api/bulk-pass/:batchId/persons/approve-all`,
      },
      {
        source: "/api/bulk-pass/:batchId/persons/:personId/approve",
        destination:
          `http://${backendHost}:5005/api/bulk-pass/:batchId/persons/:personId/approve`,
      },
      {
        source: "/api/bulk-pass/:batchId/persons/:personId/reject",
        destination:
          `http://${backendHost}:5005/api/bulk-pass/:batchId/persons/:personId/reject`,
      },
      {
        source: "/api/bulk-pass/:batchId/persons/:personId/undo",
        destination:
          `http://${backendHost}:5005/api/bulk-pass/:batchId/persons/:personId/undo`,
      },
      {
        source: "/api/bulk-pass/:id/finalize",
        destination: `http://${backendHost}:5005/api/bulk-pass/:id/finalize`,
      },
      {
        source: "/api/bulk-pass/:id/resend-pass",
        destination:
          `http://${backendHost}:5005/api/bulk-pass/:id/resend-pass`,
      },
      {
        source: "/api/pass-request/agent-pass-request-action",
        destination:
          `http://${backendHost}:5005/api/pass-request/agent-pass-request-action`,
      },
      {
        source: "/api/material-pass/material-pass-requests",
        destination:
          `http://${backendHost}:5005/api/material-pass/material-pass-requests`,
      },
      {
        source: "/api/material-pass/material-pass-request-action",
        destination:
          `http://${backendHost}:5005/api/material-pass/material-pass-request-action`,
      },

      // ── IPORTMAN service (port 5008) ──────────────────────────────────
      {
        source: "/api/cargo",
        destination: `http://${backendHost}:5008/api/cargo`,
      },
      {
        source: "/api/cargo/:path*",
        destination: `http://${backendHost}:5008/api/cargo/:path*`,
      },
      {
        source: "/api/operator",
        destination: `http://${backendHost}:5008/api/operator`,
      },
      {
        source: "/api/operator/:path*",
        destination: `http://${backendHost}:5008/api/operator/:path*`,
      },
      // ── TOS service (port 5009) ───────────────────────────────────
      {
        source: "/api/tos",
        destination: `http://${backendHost}:5009/api/tos`,
      },
      {
        source: "/api/tos/:path*",
        destination: `http://${backendHost}:5009/api/tos/:path*`,
      },
      // ── Customs service (port 5011) ───────────────────────────────────
      {
        source: "/api/customs",
        destination: `http://${backendHost}:5011/api/customs`,
      },
      {
        source: "/api/customs/:path*",
        destination: `http://${backendHost}:5011/api/customs/:path*`,
      },
      // ── Face Verify service (port 5012) ───────────────────────────────
      {
        source: "/api/face/:path*",
        destination: `http://${backendHost}:5012/api/face/:path*`,
      },
      {
        source: "/api/test-face-verify",
        destination: `http://${backendHost}:5012/api/test-face-verify`,
      },
      // ── Wallet & Payment service (port 5010) ──────────────────────────
      {
        source: "/api/wallet/:path*",
        destination: `http://${backendHost}:5010/api/wallet/:path*`,
      },
      {
        source: "/api/pass-payments/:path*",
        destination: `http://${backendHost}:5010/api/pass-payments/:path*`,
      },
      {
        source: "/api/payments",
        destination: `http://${backendHost}:5010/api/payments`,
      },
      {
        source: "/api/payments/:path*",
        destination: `http://${backendHost}:5010/api/payments/:path*`,
      },
      {
        source: "/api/refunds",
        destination: `http://${backendHost}:5010/api/refunds`,
      },
      {
        source: "/api/refunds/:path*",
        destination: `http://${backendHost}:5010/api/refunds/:path*`,
      },
      {
        source: "/api/hosted-checkout/:path*",
        destination: `http://${backendHost}:5010/api/hosted-checkout/:path*`,
      },
      {
        source: "/api/payment/:path*",
        destination: `http://${backendHost}:5010/api/payment/:path*`,
      },
      // ── Face verification service (port 5013) ─────────────────────────
      {
        source: "/api/face/:path*",
        destination: `http://${backendHost}:5013/api/face/:path*`,
      },
      // ── API Metrics / Data Providers service (port 7000) ─────────────
      {
        source: "/api/providers/:path*",
        destination: `http://${backendHost}:7000/api/providers/:path*`,
      },
      // ── User / Agent service (port 5001) — catch-all ─────────────────
      {
        source: "/api/:path*",
        destination: `http://${backendHost}:5001/api/:path*`,
      },

      // ── Static uploads served by user_service ─────────────────────────

      // ── Static uploads served by user_service ─────────────────────────
      {
        source: "/uploads/:path*",
        destination: `http://${backendHost}:5001/uploads/:path*`,
      },
    ];
  },

  async headers() {
    // HSTS and CSP upgrade-insecure-requests only make sense when the app is
    // actually served over HTTPS. Headers are baked in at build time, so set
    // DISABLE_HTTPS_UPGRADE=true when running `next build` for plain-HTTP hosts.
    const forceHttps =
      process.env.NODE_ENV !== "development" && process.env.DISABLE_HTTPS_UPGRADE !== "true";
    const headers = [
      // Cache public folder assets (images, icons, etc.)
      // Next.js route patterns don't support regex groups — use separate entries
      {
        source: "/:path*.ico",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/:path*.png",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/:path*.jpg",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/:path*.svg",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/:path*.webp",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/:path*.woff2",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // Security headers on all pages
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Suppress any server/framework identification headers that may be
          // injected by a reverse proxy (e.g. Apache) in front of this app.
          { key: "X-Powered-By", value: "" },
          { key: "Server", value: "" },
          // VAPT Vuln #12 – Strict-Transport-Security (HSTS)
          // Forces HTTPS for 1 year; includeSubDomains covers *.bosschn.in
          // Skipped when served over plain HTTP (dev, or LAN builds with
          // DISABLE_HTTPS_UPGRADE=true): the browser would upgrade every asset
          // to https → ERR_SSL_PROTOCOL_ERROR.
          ...(!forceHttps
            ? []
            : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" }]),
          // VAPT Vuln #13 – Content-Security-Policy
          // Restrictive policy tailored to this Next.js + React application.
          // 'self' covers the same origin; 'unsafe-inline' for styles is
          // required by Tailwind / Radix UI inline styles.  Script hashes or
          // nonces should be preferred in a future hardening pass once all
          // inline event handlers are removed.
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com http://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://checkout.razorpay.com https://*.razorpay.com https://cdn.razorpay.com blob:",
              "worker-src 'self' blob: https://cdnjs.cloudflare.com http://cdnjs.cloudflare.com https://cdn.jsdelivr.net",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: blob: http: https: https://*.razorpay.com",
              "font-src 'self' data: https://fonts.gstatic.com",
              "connect-src 'self' http://localhost:* http://127.0.0.1:* http://10.184.38.219:* http://10.184.3.133:* http://14.139.180.41:* https://cdnjs.cloudflare.com http://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://tessdata.projectnaptha.com https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com https://lumberjack.razorpay.com https://lumberjack-metrics.razorpay.com ws: wss:",
              "frame-src 'self' http://localhost:* http://127.0.0.1:* http://10.184.38.219:* http://10.184.3.133:* http://14.139.180.41:* https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com blob: data:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self' https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com",
              "frame-ancestors 'none'",
              // ...(forceHttps ? ["upgrade-insecure-requests"] : []),
            ].join("; "),
          },
          // VAPT Vuln #14 – Permissions-Policy
          // Disable browser features not used by this application
          {
            key: "Permissions-Policy",
            value: [
              "camera=(self)",
              "microphone=()",
              // Blacklist/ATM pages geotag records via navigator.geolocation — allow same-origin only
              "geolocation=(self)",
              "fullscreen=(self)",
              "payment=(self \"https://checkout.razorpay.com\" \"https://api.razorpay.com\")",
              "usb=()",
            ].join(", "),
          },
          // VAPT Vuln #16 – Cross-Origin-Resource-Policy
          { key: "Cross-Origin-Resource-Policy", value: "cross-origin" },
          // Bonus: Cross-Origin-Opener-Policy (only when using HTTPS)
          ...(isHttps ? [{ key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" }] : []),
        ],
      },
    ];

    if (process.env.NODE_ENV !== "development") {
      headers.unshift({
        // Cache static Next.js assets aggressively in production (they are content-hashed).
        // In development, forcing immutable cache headers can make HMR/page chunks go stale
        // and cause ChunkLoadError when routes like /admin/reports are rebuilt.
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      });
    }

    return headers;
  },
};

export default nextConfig;
