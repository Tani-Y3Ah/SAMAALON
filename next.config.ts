import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  experimental: {
    // Allows multi-image admin uploads (5MB per file) and multi-photo reviews.
    serverActions: { bodySizeLimit: "50mb" },
  },
}

export default nextConfig
