import type { NextConfig } from "next";

const apiUrl = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");
if (process.env.VERCEL && !process.env.API_URL) throw new Error("API_URL is missing");

const config: NextConfig = {
  transpilePackages: ["@tripmate/shared"],
  poweredByHeader: false,
  // The browser only ever talks to this site. Calls to /api are passed to the backend,
  // which also keeps login cookies working on iPhones.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiUrl}/:path*` }];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default config;
