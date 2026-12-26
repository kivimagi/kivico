import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@electric-sql/pglite",
    "@resvg/resvg-js",
    "@visioncortex/vtracer",
    "pdfkit",
    "pg",
    "better-sqlite3",
    "sharp",
    "stripe",
    "svg-to-pdfkit",
  ],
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
