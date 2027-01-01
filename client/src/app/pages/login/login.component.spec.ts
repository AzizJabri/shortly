import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { API, button, element, makeUser, provideTesting, routeSnapshot, text, type } from '../../testing';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let http: HttpTestingController;
  let navigate: jasmine.Spy;

  function create(queryParams: Record<string, string> = {}) {
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [...provideTesting(), { provide: ActivatedRoute, useValue: routeSnapshot({}, queryParams) }]
    });
    http = TestBed.inject(HttpTestingController);
    navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
  }

  function submit() {
    type(fixture, '#email', 'jane@example.com');
    type(fixture, '#password', 'old');
    button(fixture, 'Log in').click();
    return http.expectOne(`${API}/auth/login`);
  }

  const success = { type: 'success', user: makeUser(), access_token: 'a', refresh_token: 'r' };

  afterEach(() => localStorage.clear());

  it('requires both fields', async () => {
    create();
    button(fixture, 'Log in').click();
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve));
    expect(document.activeElement).toBe(element(fixture, '#email'));
    http.expectNone(`${API}/auth/login`);
    expect(text(fixture)).toContain('Email is required');
    expect(text(fixture)).toContain('Password is required');
    expect(element(fixture, '#email').getAttribute('aria-invalid')).toBe('true');
  });

  it('goes to the page the user wanted, with its query string', () => {
    create({ next: '/links?page=2' });
    submit().flush(success);
    expect(navigate).toHaveBeenCalledOnceWith('/links?page=2');
  });

  it('ignores a next that leaves the app', () => {
    create({ next: '//evil.com' });
    submit().flush(success);
    expect(navigate).toHaveBeenCalledOnceWith('/dashboard');
  });

  it('says why the login page opened instead of the one that was asked for', () => {
    create({ next: '/settings' });
    expect(text(fixture)).toContain('Log in to open the page you asked for');
  });

  it('tells a rate limit and a lost connection from wrong credentials', () => {
    create();
    submit().flush(
      { type: 'error', message: 'Too many requests', code: 'RATE_LIMITED' },
      { status: 429, statusText: 'Too Many Requests' }
    );
    fixture.detectChanges();
    expect(element(fixture, '[role=alert]').innerText).toContain('Too many failed attempts');
    submit().error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(element(fixture, '[role=alert]').innerText).toContain('Could not reach the server');
  });

  it('offers a new verification email to unverified users', () => {
    create();
    submit().flush(
      { type: 'error', message: 'Email not verified', code: 'EMAIL_NOT_VERIFIED' },
      { status: 403, statusText: 'Forbidden' }
    );
    fixture.detectChanges();
    expect(element(fixture, 'h1').innerText).toBe('Verify your email first');
    expect(element(fixture, '.address').innerText).toBe('jane@example.com');
    button(fixture, 'Send the email again').click();
    const resend = http.expectOne(`${API}/auth/resend-verification`);
    expect(resend.request.body).toEqual({ email: 'jane@example.com' });
    resend.flush({ type: 'success', message: 'Check your inbox' });
    fixture.detectChanges();
    expect(text(fixture)).toContain('Another email is on its way');

    button(fixture, 'Log in').click();
    fixture.detectChanges();
    expect(element<HTMLInputElement>(fixture, '#email').value).toBe('jane@example.com');
  });

  it('explains wrong credentials next to the button, without offering that email', () => {
    create();
    submit().flush({ type: 'error', message: 'Invalid email or password' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-resend-verification')).toBeNull();
    expect(element(fixture, '[role=alert]').innerText).toContain("That email and password don't match");

    // Ready for another try, which clears the message
    button(fixture, 'Log in').click();
    fixture.detectChanges();
    http.expectOne(`${API}/auth/login`);
    expect(fixture.nativeElement.querySelector('[role=alert]')).toBeNull();
  });
});
