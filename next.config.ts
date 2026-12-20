import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 uses a native addon, keep it external in server bundles
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
