import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is intentionally off: antd's CSS-in-JS registry generates a
  // random cache id during render, which Cache Components prerendering rejects.
  // All pages are behind login and fetch data client-side, so there is little to gain.
};

export default nextConfig;
