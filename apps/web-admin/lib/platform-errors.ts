/** Plain-language Admin portal messages for stable platform error codes (SF-*). */

const MESSAGES: Record<string, string> = {
  'SF-AUTH-001': 'Sign in on the Session page first (tenant admin studio session).',
  'SF-AUTH-002':
    'Your signed-in role is not allowed to do this in this tenant. Use Session to sign in as TENANT_ADMIN_STUDIO, or ask a tenant admin to grant the role.',
  'SF-TEN-002': 'Request refused: tenant context comes only from your session.',
  'SF-SYS-003': 'The platform refused the request content.',
  'SF-SYS-004': 'The platform host is not reachable or a dependency is unavailable.',
};

type ErrorBody = {
  error_code?: string;
  message?: string;
  details?: Array<{ code?: string }>;
};

/** Prefer API message, then mapped plain text; never show a bare code without explanation. */
export function platformErrorMessage(
  body: ErrorBody,
  fallback = 'The platform returned an error.',
): string {
  if (body.message?.trim()) return body.message.trim();
  const code = body.error_code?.trim();
  if (code && MESSAGES[code]) return MESSAGES[code];
  if (code) return `${MESSAGES['SF-SYS-003'] ?? fallback} (${code})`;
  return fallback;
}
