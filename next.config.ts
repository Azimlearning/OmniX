import type { NextConfig } from "next";
import { fileURLToPath } from "url";
import { dirname } from "path";

const nextConfig: NextConfig = {
  // Google Cloud's gRPC stack loads platform-specific modules dynamically. It belongs in the
  // server runtime, not the Turbopack route bundle (used only when Cloud Tasks is enabled).
  serverExternalPackages: ['@google-cloud/tasks'],
  // Without this, Turbopack auto-detects the workspace root by walking up for the nearest
  // lockfile and finds a stray, unrelated package-lock.json at C:\Users\User (the Windows home
  // directory) before reaching this project's own bun.lock — making it treat the entire home
  // directory as the project root. That caused Turbopack to scan/watch far more than intended
  // and crash with an out-of-memory error on `bun dev`.
  turbopack: {
    root: dirname(fileURLToPath(import.meta.url)),
  },
};

export default nextConfig;
