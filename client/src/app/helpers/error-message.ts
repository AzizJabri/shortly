import { HttpErrorResponse } from '@angular/common/http';

const DEFAULT_MESSAGE = 'Something went wrong. Please try again.';

/** Returns a message that can always be shown to the user, whatever was thrown. */
export function errorMessage(error: unknown, fallback = DEFAULT_MESSAGE): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }
  if (error.status === 0) {
    return 'Could not reach the server. Check your connection and try again.';
  }
  if (error.status === 401) {
    return 'Your session has expired. Please log in again.';
  }
  return bodyField(error, 'message') ?? fallback;
}

/** Returns the machine readable `code` of an API error, if it has one. */
export function errorCode(error: unknown): string | undefined {
  return error instanceof HttpErrorResponse ? bodyField(error, 'code') : undefined;
}

function bodyField(error: HttpErrorResponse, field: 'message' | 'code'): string | undefined {
  const body: unknown = error.error;
  if (typeof body !== 'object' || body === null) {
    return undefined;
  }
  const value = (body as Record<string, unknown>)[field];
  return typeof value === 'string' && value.trim() ? value : undefined;
}
