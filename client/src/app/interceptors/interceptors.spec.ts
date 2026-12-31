import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { API, logIn, provideTesting } from '../testing';

describe('auth and refresh interceptors', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  let navigate: jasmine.Spy;
  const unauthorized = { status: 401, statusText: 'Unauthorized' };
  const expired = { type: 'error', message: 'Token expired' };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: provideTesting() });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    logIn();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('sends the token to our API only', () => {
    client.get(`${API}/links`).subscribe();
    client.get('https://example.com/data').subscribe();
    client.get(`${API}.evil.com/links`).subscribe();
    expect(http.expectOne(`${API}/links`).request.headers.get('Authorization')).toBe('Bearer access');
    expect(http.expectOne('https://example.com/data').request.headers.has('Authorization')).toBeFalse();
    expect(http.expectOne(`${API}.evil.com/links`).request.headers.has('Authorization')).toBeFalse();
  });

  it('refreshes the token and retries the original request', () => {
    let result: unknown;
    client.post(`${API}/links`, { title: 'a' }).subscribe(response => (result = response));
    http.expectOne(`${API}/links`).flush(expired, unauthorized);

    const refresh = http.expectOne(`${API}/auth/refresh`);
    expect(refresh.request.body).toEqual({ refresh_token: 'refresh' });
    expect(refresh.request.headers.has('Authorization')).toBeFalse();
    refresh.flush({ type: 'success', access_token: 'access2' });

    const retry = http.expectOne(`${API}/links`);
    expect(retry.request.headers.get('Authorization')).toBe('Bearer access2');
    expect(retry.request.body).toEqual({ title: 'a' });
    retry.flush({ ok: true });

    expect(result).toEqual({ ok: true });
    expect(localStorage.getItem('access_token')).toBe('access2');
  });

  it('refreshes once for concurrent requests, and not again for late 401s', () => {
    const results: unknown[] = [];
    for (const path of ['a', 'b', 'c']) {
      client.get(`${API}/${path}`).subscribe(response => results.push(response));
    }
    const late = http.expectOne(`${API}/c`);
    http.expectOne(`${API}/a`).flush(expired, unauthorized);
    http.expectOne(`${API}/b`).flush(expired, unauthorized);
    http.expectOne(`${API}/auth/refresh`).flush({ type: 'success', access_token: 'access2' });
    late.flush(expired, unauthorized);

    for (const path of ['a', 'b', 'c']) {
      http.expectOne(`${API}/${path}`).flush(path);
    }
    expect(results).toEqual(['a', 'b', 'c']);
  });

  it('retries only once', () => {
    const error = jasmine.createSpy();
    client.get(`${API}/links`).subscribe({ error });
    http.expectOne(`${API}/links`).flush(expired, unauthorized);
    http.expectOne(`${API}/auth/refresh`).flush({ type: 'success', access_token: 'access2' });
    http.expectOne(`${API}/links`).flush(expired, unauthorized);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('ends the session when the refresh token is rejected', () => {
    const errors: HttpErrorResponse[] = [];
    client.get(`${API}/a`).subscribe({ error: error => errors.push(error) });
    client.get(`${API}/b`).subscribe({ error: error => errors.push(error) });
    http.expectOne(`${API}/a`).flush(expired, unauthorized);
    http.expectOne(`${API}/b`).flush(expired, unauthorized);
    http.expectOne(`${API}/auth/refresh`).flush(expired, unauthorized);

    expect(errors.map(error => error.url)).toEqual([`${API}/a`, `${API}/b`]);
    expect(TestBed.inject(AuthService).user).toBeNull();
    expect(localStorage.getItem('access_token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
    expect(navigate).toHaveBeenCalledOnceWith(['/auth/login'], { queryParams: { next: '/' } });
  });

  it('ends the session when there is no refresh token', () => {
    localStorage.removeItem('refresh_token');
    client.get(`${API}/a`).subscribe({ error: () => undefined });
    http.expectOne(`${API}/a`).flush(expired, unauthorized);
    expect(TestBed.inject(AuthService).user).toBeNull();
    expect(navigate).toHaveBeenCalled();
  });

  it('keeps the session when the refresh fails for another reason', () => {
    let status: number | undefined;
    client.get(`${API}/a`).subscribe({ error: (error: HttpErrorResponse) => (status = error.status) });
    http.expectOne(`${API}/a`).flush(expired, unauthorized);
    http.expectOne(`${API}/auth/refresh`).error(new ProgressEvent('error'));
    expect(status).toBe(0);
    expect(TestBed.inject(AuthService).user).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('leaves other errors alone', () => {
    let status: number | undefined;
    client.get(`${API}/a`).subscribe({ error: (error: HttpErrorResponse) => (status = error.status) });
    http.expectOne(`${API}/a`).flush({}, { status: 403, statusText: 'Forbidden' });
    expect(status).toBe(403);
  });
});
