import type { NextConfig } from 'next';
const config: NextConfig = {
  serverExternalPackages: ['@napi-rs/canvas', 'ffmpeg-static'],
  experimental: { proxyClientMaxBodySize: 220 * 1024 * 1024 },
};
export default config;
