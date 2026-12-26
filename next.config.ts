import type { NextConfig } from "next";

/** Tells browsers to be strict, on every page. */
const securityHeaders = [
  // No other website can show this one inside itself.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: () => [{ source: "/:path*", headers: securityHeaders }],
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // These read their own files, so they can't be bundled.
  serverExternalPackages: ["@resvg/resvg-js", "quickjs-emscripten"],
  outputFileTracingIncludes: {
    "/api/generate": ["./node_modules/@expo-google-fonts/{playfair-display,roboto}/*/*.ttf", "./node_modules/{quickjs-emscripten,quickjs-emscripten-core,@jitl}/**/*.{js,cjs,mjs,json,wasm}"],
  },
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
};

export default nextConfig;
