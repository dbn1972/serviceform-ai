import { plainFailure, type FailureContext, type PlainFailure } from '@serviceform/ui-ux4g';

interface ErrorBody {
  error_code?: string;
  message?: string;
  details?: { code?: string; pointer?: string }[];
}

/** Plain-language failure for an Admin BFF response (UAT A11). Raw codes stay in `technical`. */
export function failureFrom(
  status: number,
  body: ErrorBody,
  context: FailureContext,
): PlainFailure {
  return plainFailure(
    {
      status,
      code: body.error_code,
      details: Array.isArray(body.details) ? body.details : [],
      message: body.message,
    },
    context,
  );
}

/** The host could not be reached at all. */
export function unreachableFailure(context: FailureContext): PlainFailure {
  return plainFailure({ status: 0, code: 'SF-SYS-004' }, context);
}
