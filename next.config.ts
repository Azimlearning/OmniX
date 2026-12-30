import type { NextConfig } from "next";
import { fileURLToPath } from "url";
import { dirname } from "path";

const isPublic = process.env.OMNIX_PUBLIC === '1';

// sharp opens this library by path, and Next.js 16.2 leaves it out of the build (fixed in 16.3, see
// lovell/sharp#4567). Without it, everything that reads or makes a picture fails on Vercel.
const pictureLibrary = ['node_modules/@img/sharp-libvips-linux-x64/**', 'node_modules/@img/sharp-linux-x64/**'];

const nextConfig: NextConfig = {
  // What the pages need to know about where they run. Fixed when the app is built (lib/site.ts).
  env: {
    NEXT_PUBLIC_OMNIX_PUBLIC: isPublic ? '1' : '',
    NEXT_PUBLIC_OMNIX_BROWSER_VIDEO: isPublic || process.env.VERCEL === '1' ? '1' : '',
  },
  // Google Cloud's gRPC stack loads platform-specific modules dynamically. It belongs in the
  // server runtime, not the Turbopack route bundle (used only when Cloud Tasks is enabled).
  //
  // The PDF engine's packages load WebAssembly, native code, fonts or workers from their own folders,
  // which only works when they stay in node_modules.
  serverExternalPackages: ['@google-cloud/tasks', '@napi-rs/canvas', '@tesseract.js-data/eng', 'fontkit', 'pdfjs-dist', 'sharp', 'tesseract.js'],
  // Files those packages open by path at run time, which the build cannot see for itself.
  outputFileTracingIncludes: {
    '/**': ['deploy/neon/001_omnix.sql'],
    '/api/face/**': pictureLibrary,
    '/api/image/**': pictureLibrary,
    '/api/services/**': pictureLibrary,
    '/api/pdf/**': [
      ...pictureLibrary,
      'node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs',
      'node_modules/pdfjs-dist/{cmaps,standard_fonts,wasm,iccs}/**',
      'node_modules/@tesseract.js-data/eng/4.0.0_best_int/**',
      'node_modules/tesseract.js/src/**',
      'node_modules/tesseract.js-core/**',
      // What its worker script needs. The worker starts from a path, so the build does not follow it.
      'node_modules/{bmp-js,is-url,regenerator-runtime,wasm-feature-detect,zlibjs}/**',
    ],
  },
  experimental: {
    // proxy.ts sees every request, and Next.js cuts bodies off at 10 MB on the way through it. A
    // truncated upload arrives as a broken form, so this matches the largest file the tools take.
    proxyClientMaxBodySize: '500mb',
  },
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
