import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { API, button, element, provideTesting, text, type } from '../../testing';
import { RegisterComponent } from './register.component';

describe('RegisterComponent', () => {
  let fixture: ComponentFixture<RegisterComponent>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [RegisterComponent], providers: provideTesting() });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(RegisterComponent);
    fixture.detectChanges();
  });

  function submit(password: string, confirm: string) {
    type(fixture, '#email', 'jane@example.com');
    type(fixture, '#new-password', password);
    type(fixture, '#confirm-password', confirm);
    button(fixture, 'Create account').click();
    fixture.detectChanges();
  }

  it('refuses passwords that differ', () => {
    submit('Abcdefg1', 'Abcdefg2');
    http.expectNone(`${API}/auth/register`);
    expect(text(fixture)).toContain('Passwords must match');
  });

  it('refuses passwords that the server would refuse', () => {
    submit('abcdef', 'abcdef');
    http.expectNone(`${API}/auth/register`);
    expect(text(fixture)).toContain('Password must have at least 8 characters');
  });

  it('registers, then names the inbox to check and sends the email again', () => {
    submit('Abcdefg1', 'Abcdefg1');
    const request = http.expectOne(`${API}/auth/register`);
    expect(request.request.body).toEqual({ email: 'jane@example.com', password: 'Abcdefg1' });
    request.flush({ type: 'success', message: 'ok' }, { status: 201, statusText: 'Created' });
    fixture.detectChanges();
    expect(element(fixture, 'h1').innerText).toBe('Check your inbox');
    expect(document.activeElement).toBe(element(fixture, 'h1'));
    expect(element(fixture, '.address').innerText).toBe('jane@example.com');
    expect(text(fixture)).toContain('spam folder');
    expect(element<HTMLAnchorElement>(fixture, '.next a').getAttribute('href')).toBe('/auth/login');

    button(fixture, 'Send the email again').click();
    const resend = http.expectOne(`${API}/auth/resend-verification`);
    expect(resend.request.body).toEqual({ email: 'jane@example.com' });
  });

  it('shows the password rules before any error, and which ones are met', () => {
    const met = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.met'), li => li.textContent?.trim());
    expect(element(fixture, '#new-password-hint').innerText).toContain('8 characters or more');
    expect(element(fixture, '#new-password').getAttribute('aria-describedby')).toContain('new-password-hint');
    expect(met()).toEqual([]);
    type(fixture, '#new-password', 'abc1');
    fixture.detectChanges();
    expect(met()).toEqual(['A lowercase letter, done', 'A digit, done']);
  });

  it('sends people who already have an account to the login page', () => {
    submit('Abcdefg1', 'Abcdefg1');
    http.expectOne(`${API}/auth/register`)
      .flush({ type: 'error', message: 'User already exists' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    const alert = element(fixture, '[role=alert]');
    expect(alert.innerText).toContain('This email already has an account');
    expect(alert.querySelector('a')?.getAttribute('href')).toBe('/auth/login');
  });
});
