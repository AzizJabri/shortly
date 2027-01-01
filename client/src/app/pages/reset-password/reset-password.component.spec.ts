import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { API, button, element, logIn, provideTesting, routeSnapshot, text, type } from '../../testing';
import { ResetPasswordComponent } from './reset-password.component';

describe('ResetPasswordComponent', () => {
  let fixture: ComponentFixture<ResetPasswordComponent>;

  function create(queryParams: Record<string, string>) {
    TestBed.configureTestingModule({
      imports: [ResetPasswordComponent],
      providers: [...provideTesting(), { provide: ActivatedRoute, useValue: routeSnapshot({}, queryParams) }]
    });
    fixture = TestBed.createComponent(ResetPasswordComponent);
    fixture.detectChanges();
  }

  function submit() {
    type(fixture, '#new-password', 'Abcdefg1');
    type(fixture, '#confirm-password', 'Abcdefg1');
    button(fixture, 'Change password').click();
    return TestBed.inject(HttpTestingController).expectOne(`${API}/auth/reset-password`);
  }

  afterEach(() => localStorage.clear());

  it('explains that the token is missing', () => {
    create({});
    expect(text(fixture)).toContain('This link is incomplete');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('sets the password, ends the open session and leads to the login page', () => {
    create({ token: 't' });
    logIn();
    const request = submit();
    expect(request.request.body).toEqual({ token: 't', password: 'Abcdefg1' });
    request.flush({ type: 'success', message: 'ok' });
    expect(TestBed.inject(AuthService).user).toBeNull();
    fixture.detectChanges();
    expect(text(fixture)).toContain('Password changed');
    expect(element(fixture, 'a.btn').getAttribute('href')).toBe('/auth/login');
  });

  it('says that the link was refused and offers a new one', () => {
    create({ token: 't' });
    submit().flush({ type: 'error', message: 'Link expired' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(text(fixture)).toContain("This link doesn't work");
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(text(fixture)).toContain('Ask for a new link');
  });

  it('keeps the form when the problem is not the link', () => {
    create({ token: 't' });
    submit().error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(element(fixture, '[role=alert]').innerText).toContain('Could not reach the server');
    expect(element<HTMLInputElement>(fixture, '#new-password').value).toBe('Abcdefg1');
  });
});
