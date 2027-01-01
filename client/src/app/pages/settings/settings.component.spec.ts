import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { API, button, element, logIn, provideTesting, text, type } from '../../testing';
import { SettingsComponent } from './settings.component';

describe('SettingsComponent', () => {
  let fixture: ComponentFixture<SettingsComponent>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SettingsComponent], providers: provideTesting() });
    logIn();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
  });

  afterEach(() => localStorage.clear());

  it('shows the account', () => {
    expect(text(fixture)).toContain('jane@example.com');
    expect(text(fixture)).toContain('Free');
  });

  it('changes the password and keeps the session', () => {
    type(fixture, '#current-password', 'old');
    type(fixture, '#new-password', 'Abcdefg1');
    type(fixture, '#confirm-password', 'Abcdefg1');
    button(fixture, 'Change password').click();
    http.expectOne({ method: 'PATCH', url: `${API}/auth/password` })
      .flush({ type: 'success', message: 'ok', access_token: 'a2', refresh_token: 'r2' });
    fixture.detectChanges();
    expect(localStorage.getItem('access_token')).toBe('a2');
    expect(element<HTMLInputElement>(fixture, '#current-password').value).toBe('');
    expect(TestBed.inject(AuthService).user).toBeTruthy();
    expect(text(fixture)).toContain('Password changed');
  });

  it('says next to the form why the password was not changed', () => {
    type(fixture, '#current-password', 'wrong');
    type(fixture, '#new-password', 'Abcdefg1');
    type(fixture, '#confirm-password', 'Abcdefg1');
    button(fixture, 'Change password').click();
    http.expectOne(`${API}/auth/password`)
      .flush({ type: 'error', message: 'Current password is incorrect' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(element(fixture, 'form [role=alert]').innerText).toContain('Current password is incorrect');
    expect(element<HTMLInputElement>(fixture, '#new-password').value).toBe('Abcdefg1');
  });

  it('deletes the account only with the password', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl');
    const url = `${API}/auth/me`;
    const confirm = () => element<HTMLButtonElement>(fixture, 'dialog button[type=submit]').click();
    button(fixture, 'Delete my account').click();
    fixture.detectChanges();
    confirm();
    http.expectNone(url);

    type(fixture, '#delete-password', 'wrong');
    confirm();
    http.expectOne(url).flush({ type: 'error', message: 'Wrong password' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(element(fixture, 'dialog').innerText).toContain('Wrong password');
    expect(navigate).not.toHaveBeenCalled();

    type(fixture, '#delete-password', 'right');
    confirm();
    const request = http.expectOne({ method: 'DELETE', url });
    expect(request.request.body).toEqual({ password: 'right' });
    request.flush({ type: 'success', message: 'ok' });
    expect(TestBed.inject(AuthService).user).toBeNull();
    expect(navigate).toHaveBeenCalledOnceWith('/');
  });
});
