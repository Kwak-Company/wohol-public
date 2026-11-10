import path from 'node:path';
import { API_BASE_PATH } from '@whol/contracts';
import type { NextConfig } from 'next';
const config: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.resolve(__dirname, '../..'),
  // 홈은 요청마다 그려지며(force-dynamic) 최신 브리핑 카드를 위해 브리핑 파일을 읽는다(ADR-017).
  outputFileTracingIncludes: { '/': ['./content/briefings/**/*.md'] },
  async rewrites() {
    return [
      {
        source: `${API_BASE_PATH}/:path*`,
        destination: `${process.env.API_INTERNAL_ORIGIN || 'http://localhost:3001'}${API_BASE_PATH}/:path*`,
      },
    ];
  },
};
export default config;
