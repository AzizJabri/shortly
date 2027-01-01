import { HttpTestingController, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { AuthService } from './services/auth.service';
import { API, logIn, makeUser, provideTesting } from './testing';

describe('routes and guards', () => {
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: provideTesting(routes) });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => localStorage.clear());

  it('sends visitors to the login page and remembers where they were going', async () => {
    await RouterTestingHarness.create('/links?page=2');
    expect(router.url).toBe('/auth/login?next=%2Flinks%3Fpage%3D2');
    expect(router.parseUrl(router.url).queryParams['next']).toBe('/links?page=2');
  });

  it('waits for the session before opening an authenticated page', async () => {
    localStorage.setItem('access_token', 'access');
    TestBed.inject(AuthService).loadUser().subscribe();
    const navigation = RouterTestingHarness.create('/plans');
    await new Promise(resolve => setTimeout(resolve, 200));
    expect(router.url).toBe('/');

    http.expectOne(`${API}/auth/me`).flush({ type: 'success', user: makeUser() });
    await navigation;
    expect(router.url).toBe('/plans');
    expect(TestBed.inject(Title).getTitle()).toBe('Plans | Shortly');
  });

  it('sends the user to the login page when the API is down, without losing the tokens', async () => {
    localStorage.setItem('access_token', 'access');
    const navigation = RouterTestingHarness.create('/plans');
    // The guard runs once the lazy routes are downloaded, however long that takes.
    let requests: TestRequest[] = [];
    while (!requests.length) {
      await new Promise(resolve => setTimeout(resolve, 10));
      requests = http.match(`${API}/auth/me`);
    }
    expect(requests.length).toBe(1);
    requests[0].error(new ProgressEvent('error'));
    await navigation;
    expect(router.url).toContain('/auth/login');
    expect(localStorage.getItem('access_token')).toBe('access');
  });

  it('keeps logged in users out of the login page, and respects next', async () => {
    logIn();
    const harness = await RouterTestingHarness.create('/auth/login');
    expect(router.url).toBe('/dashboard');
    await harness.navigateByUrl('/auth/login?next=/plans');
    expect(router.url).toBe('/plans');
    await harness.navigateByUrl('/auth/register?next=https://evil.com');
    expect(router.url).toBe('/dashboard');
  });

  it('lets logged in users open the links they receive by email', async () => {
    logIn();
    const harness = await RouterTestingHarness.create('/auth/verify?token=t');
    expect(router.url).toBe('/auth/verify?token=t');
    await harness.navigateByUrl('/auth/reset-password?token=t');
    expect(router.url).toBe('/auth/reset-password?token=t');
  });

  it('shows the 404 page on /not-found and on unknown urls', async () => {
    const harness = await RouterTestingHarness.create('/not-found');
    expect(harness.routeNativeElement?.textContent).toContain('There is nothing at the end of this link.');
    await harness.navigateByUrl('/nope/nope');
    expect(harness.routeNativeElement?.textContent).toContain('There is nothing at the end of this link.');
  });
});
