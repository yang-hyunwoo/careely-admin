import type { NextConfig } from "next";

const config: NextConfig = {
  async rewrites() {
    const gateway = (
      process.env.API_BASE_URL ?? "http://localhost:8080"
    ).replace(/\/$/, "");
    return [{ source: "/api/:path*", destination: `${gateway}/api/:path*` }];
  },
};

export default config;
