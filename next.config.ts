import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.CLAW_DEMO_DIST_DIR || ".next",
  /* config options here */
  // 忽略 TypeScript 错误（防止卡死）
  typescript: {
    ignoreBuildErrors: true,
  },
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = {
        ...config.watchOptions,
        ignored: [
          "**/.git/**",
          "**/.next/**",
          "**/.next-browser-demo/**",
          "**/.vercel/**",
          "**/node_modules/**",
        ],
      };
    }

    return config;
  },
};

export default nextConfig;
