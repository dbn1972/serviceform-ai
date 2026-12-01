/**
 * Response headers for the officer evidence bytes route (UAT A6). The app-wide policy denies all
 * framing and plugins; this path alone is framed by the review page on the same origin so a PDF
 * or image can render inline. Everything else stays as tight as the global policy.
 */
export const EVIDENCE_VIEW_SOURCE = '/api/portal/applications/:id/evidence/:documentId';

export function evidenceViewHeaders(): { key: string; value: string }[] {
  return [
    {
      key: 'Content-Security-Policy',
      value: [
        "default-src 'none'",
        "img-src 'self'",
        "object-src 'self'",
        "style-src 'unsafe-inline'",
        "frame-ancestors 'self'",
      ].join('; '),
    },
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  ];
}
