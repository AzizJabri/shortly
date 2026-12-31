import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API, button, provideTesting, text, type } from '../../testing';
import { ForgotPasswordComponent } from './forgot-password.component';

describe('ForgotPasswordComponent', () => {
  it('asks for the email and shows the answer of the server', () => {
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
    expect(text(fixture)).toContain('If the account exists, we sent a link');
  });
});
