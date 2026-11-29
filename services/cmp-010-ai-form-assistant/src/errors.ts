export class Cmp010Error extends Error {
  readonly code: string;
  readonly statusCode: number;
  readonly details: { code: string; pointer?: string; message?: string }[] | undefined;

  constructor(
    code: string,
    options: {
      statusCode?: number;
      details?: Cmp010Error['details'];
      cause?: unknown;
    } = {},
  ) {
    const entry = ERROR_CATALOGUE[code] ?? { message: 'Unexpected error', http: [500] };
    super(entry.message, { cause: options.cause });
    this.name = 'Cmp010Error';
    this.code = code;
    this.statusCode = options.statusCode ?? entry.http[0] ?? 500;
    this.details = options.details;
  }
}

const ERROR_CATALOGUE: Record<string, { message: string; http: number[] }> = {
  'SF-AI-001': {
    message: 'AI assistance unavailable or blocked by decision boundary',
    http: [503],
  },
  'SF-TEN-001': { message: 'Authentication required', http: [401] },
  'SF-TEN-002': { message: 'Tenant isolation violation', http: [403] },
  'SF-APP-002': { message: 'Duplicate idempotency key', http: [409] },
  'SF-SYS-001': { message: 'Internal error', http: [500] },
  'SF-SYS-002': { message: 'Referenced entity not found', http: [404] },
  'SF-SYS-003': { message: 'Request validation failed', http: [400] },
};
