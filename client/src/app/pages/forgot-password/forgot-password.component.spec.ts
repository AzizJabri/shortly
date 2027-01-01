import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API, button, element, provideTesting, text, type } from '../../testing';
import { ForgotPasswordComponent } from './forgot-password.component';

describe('ForgotPasswordComponent', () => {
  it('asks for the email, and then does not say whether the account exists', () => {
    TestBed.configureTestingModule({ imports: [ForgotPasswordComponent], providers: provideTesting() });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    fixture.detectChanges();

    button(fixture, 'Send the link').click();
    http.expectNone(`${API}/auth/forgot-password`);

    type(fixture, '#email', 'jane@example.com');
    button(fixture, 'Send the link').click();
    http.expectOne(`${API}/auth/forgot-password`).flush({ type: 'success', message: 'If the account exists, we sent a link' });
    fixture.detectChanges();
    expect(text(fixture)).toContain('If this address has an account');
    expect(element(fixture, '.address').innerText).toBe('jane@example.com');

    button(fixture, 'Send the email again').click();
    const again = http.expectOne(`${API}/auth/forgot-password`);
    expect(again.request.body).toEqual({ email: 'jane@example.com' });
    again.flush({ type: 'error', message: 'Too many requests' }, { status: 429, statusText: 'Too Many Requests' });
    fixture.detectChanges();
    expect(element(fixture, '[role=alert]').innerText).toContain('Too many requests');
  });
});
