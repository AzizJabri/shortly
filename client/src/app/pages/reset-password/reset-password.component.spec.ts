import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { API, button, logIn, provideTesting, routeSnapshot, text, type } from '../../testing';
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

  it('sets the password, ends the open session and goes to the login page', () => {
    create({ token: 't' });
    logIn();
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl');
    const request = submit();
    expect(request.request.body).toEqual({ token: 't', password: 'Abcdefg1' });
    request.flush({ type: 'success', message: 'ok' });
    expect(TestBed.inject(AuthService).user).toBeNull();
    expect(navigate).toHaveBeenCalledOnceWith('/auth/login');
  });

  it('shows why the token was refused', () => {
    create({ token: 't' });
    submit().flush({ type: 'error', message: 'Link expired' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(text(fixture)).toContain('Link expired');
    expect(text(fixture)).toContain('Ask for a new link');
  });
});
