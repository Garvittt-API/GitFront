/**
 * Shared error types and a safe error sanitizer for API boundaries.
 *
 * `AppError` carries a stable `code` and (optionally) a safe HTTP status so the
 * API layer can return consistent responses without leaking internals.
 */
export type AppErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'CONFLICT'
  | 'INTERNAL_ERROR';

const HTTP_STATUS: Record<AppErrorCode, number> = {
  VALIDATION_ERROR: 400,
  NOT_FOUND: 404,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  CONFLICT: 409,
  INTERNAL_ERROR: 500,
};

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: AppErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = HTTP_STATUS[code];
    this.details = details;
  }
}

/** Build a validation AppError from a Zod error (safe details). */
export function validationError(message: string, details?: unknown): AppError {
  return new AppError('VALIDATION_ERROR', message, details);
}

/**
 * Convert any thrown value into a safe API error response body. Unknown errors
 * are logged by the caller and reduced to a generic 500 so internals (stack
 * traces, SQL, secrets) are never returned to clients.
 */
export function toSafeError(error: unknown): {
  code: AppErrorCode;
  message: string;
  details?: unknown;
} {
  if (error instanceof AppError) {
    return { code: error.code, message: error.message, details: error.details };
  }
  return { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' };
}
