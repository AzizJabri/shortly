import { HttpErrorResponse } from '@angular/common/http';
import { errorCode, errorMessage } from './error-message';

describe('errorMessage', () => {
  const http = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

  it('returns the message of the API', () => {
    expect(errorMessage(http(400, { type: 'error', message: 'Invalid URL' }))).toBe('Invalid URL');
  });

  it('explains that the API is unreachable', () => {
    expect(errorMessage(http(0, new ProgressEvent('error')))).toContain('Could not reach the server');
  });

  it('explains that the session expired', () => {
    expect(errorMessage(http(401, { message: 'jwt expired' }))).toContain('session has expired');
  });

  it('always returns a readable string', () => {
    for (const error of [http(500, null), http(502, '<html></html>'), http(500, { message: { a: 1 } }), new Error('x'), undefined]) {
      expect(errorMessage(error)).toBe('Something went wrong. Please try again.');
    }
  });

  it('reads the error code', () => {
    expect(errorCode(http(403, { message: 'No', code: 'EMAIL_NOT_VERIFIED' }))).toBe('EMAIL_NOT_VERIFIED');
    expect(errorCode(http(500, null))).toBeUndefined();
  });
});
