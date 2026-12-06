import type { NextConfig } from "next";

// Two CSP policies:
//  - Portal routes (login, dashboard): per-request nonce CSP set in src/proxy.ts.
//  - Everything else (public pages): static CSP below so pages can be prerendered and cached.
//    Next inlines its RSC payload as inline scripts on static pages, so 'unsafe-inline' is needed
//    for scripts here. Public pages hold no user content; external script files carry SRI hashes.
// Keep the portal path list in sync with the matcher in src/proxy.ts.
const isDev = process.env.NODE_ENV === "development";
const publicCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  `style-src 'self'${isDev ? " 'unsafe-inline'" : ""}`,
  // next/image writes inline style attributes. Attribute styles cannot run script.
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");
const publicRoutes = "/((?!login|forgot-password|reset-password|verify-email|dashboard|_next/static|_next/image).*)";

// Static headers shared by every route.
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Question paper PDFs are uploaded through a server action (max 8 MB, checked again in code).
  experimental: { sri: { algorithm: "sha256" }, serverActions: { bodySizeLimit: "9mb" } },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      { source: publicRoutes, headers: [{ key: "Content-Security-Policy", value: publicCsp }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export { securityHeaders, publicCsp };
export default nextConfig;
