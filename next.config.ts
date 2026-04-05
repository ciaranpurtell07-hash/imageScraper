import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js Turbopack fails on dynamic native requires string paths.
  // This explicitly excludes the ffmpeg binary installers from getting bundled by Turbopack.
  serverExternalPackages: ['@ffmpeg-installer/ffmpeg', 'fluent-ffmpeg'],
};

export default nextConfig;
