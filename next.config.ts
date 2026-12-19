import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/uploads/:path*",
        headers: [
          { key: "Content-Type", value: "application/octet-stream" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; sandbox",
          },
        ],
      },
      ...[
        { pattern: "jpe?g", mime: "image/jpeg" },
        { pattern: "png", mime: "image/png" },
        { pattern: "webp", mime: "image/webp" },
      ].map(({ pattern, mime }) => ({
        source: `/uploads/:name.:ext(${pattern})`,
        headers: [{ key: "Content-Type", value: mime }],
      })),
    ]
  },
  experimental: {
    // Allows multi-image admin uploads (5MB per file) and multi-photo reviews.
    serverActions: { bodySizeLimit: "50mb" },
  },
}

export default nextConfig
