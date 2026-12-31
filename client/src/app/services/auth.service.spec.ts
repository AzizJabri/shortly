import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { API, logIn, makeUser, provideTesting } from '../testing';
import { AlertService } from './alert.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: provideTesting() });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('knows without a request that nobody is logged in', () => {
    service.loadUser().subscribe(user => expect(user).toBeNull());
    expect(service.user).toBeNull();
  });

  it('loads the user once for concurrent callers', () => {
    localStorage.setItem('access_token', 'access');
    const next = jasmine.createSpy();
    service.loadUser().subscribe(next);
    service.loadUser().subscribe(next);
    http.expectOne(`${API}/auth/me`).flush({ type: 'success', user: makeUser() });
    service.loadUser().subscribe(next);
    expect(next.calls.allArgs()).toEqual([[makeUser()], [makeUser()], [makeUser()]]);
    expect(service.user).toBeTruthy();
  });

  it('forgets an expired session without navigating or alerting', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    const alert = spyOn(TestBed.inject(AlertService), 'error');
    localStorage.setItem('access_token', 'access');
    localStorage.setItem('refresh_token', 'refresh');
    service.loadUser().subscribe(user => expect(user).toBeNull());
    http.expectOne(`${API}/auth/me`).flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectOne(`${API}/auth/refresh`).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(localStorage.getItem('access_token')).toBeNull();
    expect(navigate).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
  });

  it('stores the tokens and the user on login', () => {
    service.login({ email: 'a@b.c', password: 'x' }).subscribe();
    const request = http.expectOne(`${API}/auth/login`);
    expect(request.request.body).toEqual({ email: 'a@b.c', password: 'x' });
    request.flush({ type: 'success', user: makeUser(), access_token: 'a1', refresh_token: 'r1' });
    expect(localStorage.getItem('access_token')).toBe('a1');
    expect(localStorage.getItem('refresh_token')).toBe('r1');
    expect(service.user).toEqual(makeUser());
  });

  it('replaces the tokens after changing the password', () => {
    logIn();
    service.changePassword('old', 'New12345').subscribe();
    const request = http.expectOne({ method: 'PATCH', url: `${API}/auth/password` });
    expect(request.request.body).toEqual({ current_password: 'old', new_password: 'New12345' });
    request.flush({ type: 'success', message: 'ok', access_token: 'a2', refresh_token: 'r2' });
    expect(localStorage.getItem('access_token')).toBe('a2');
    expect(localStorage.getItem('refresh_token')).toBe('r2');
  });

  it('logs out only when the account was really deleted', () => {
    logIn();
    service.deleteAccount('wrong').subscribe({ error: () => undefined });
    http.expectOne({ method: 'DELETE', url: `${API}/auth/me` }).flush({}, { status: 400, statusText: 'Bad Request' });
    expect(service.user).toBeTruthy();

    service.deleteAccount('right').subscribe();
    const request = http.expectOne({ method: 'DELETE', url: `${API}/auth/me` });
    expect(request.request.body).toEqual({ password: 'right' });
    request.flush({ type: 'success', message: 'ok' });
    expect(service.user).toBeNull();
  });

  it('does not bring a session back when the user logs out during a refresh', () => {
    logIn();
    service.refreshAccessToken().subscribe();
    service.logout();
    http.expectOne(`${API}/auth/refresh`).flush({ type: 'success', access_token: 'late' });
    expect(localStorage.getItem('access_token')).toBeNull();
  });

  it('calls the password and verification endpoints', () => {
    service.verify('t').subscribe();
    expect(http.expectOne(`${API}/auth/verify`).request.body).toEqual({ verification_token: 't' });
    service.resendVerification('a@b.c').subscribe();
    expect(http.expectOne(`${API}/auth/resend-verification`).request.body).toEqual({ email: 'a@b.c' });
    service.forgotPassword('a@b.c').subscribe();
    expect(http.expectOne(`${API}/auth/forgot-password`).request.body).toEqual({ email: 'a@b.c' });
    service.resetPassword('t', 'p').subscribe();
    expect(http.expectOne(`${API}/auth/reset-password`).request.body).toEqual({ token: 't', password: 'p' });
  });
});
