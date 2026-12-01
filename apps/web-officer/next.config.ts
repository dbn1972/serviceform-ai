import type { NextConfig } from 'next';
import { securityHeaders } from '@serviceform/ui-ux4g/security-headers';
import { EVIDENCE_VIEW_SOURCE, evidenceViewHeaders } from './lib/portal/evidence-headers';

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: ['@serviceform/ui-ux4g', '@serviceform/m10-sample-lab'],
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders(process.env.NODE_ENV === 'development') },
      { source: EVIDENCE_VIEW_SOURCE, headers: evidenceViewHeaders() },
    ];
  },
};

export default config;
