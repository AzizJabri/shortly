import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { API, provideTesting, routeSnapshot, text } from '../../testing';
import { VerifyComponent } from './verify.component';

describe('VerifyComponent', () => {
  function create(queryParams: Record<string, string>) {
    TestBed.configureTestingModule({
      imports: [VerifyComponent],
      providers: [...provideTesting(), { provide: ActivatedRoute, useValue: routeSnapshot({}, queryParams) }]
    });
    const fixture = TestBed.createComponent(VerifyComponent);
    fixture.detectChanges();
    return { fixture, http: TestBed.inject(HttpTestingController) };
  }

  it('makes no request without a token', () => {
    const { fixture, http } = create({});
    http.expectNone(`${API}/auth/verify`);
    expect(text(fixture)).toContain('This verification link is incomplete');
  });

  it('verifies the email', () => {
    const { fixture, http } = create({ token: 't' });
    const request = http.expectOne(`${API}/auth/verify`);
    expect(request.request.body).toEqual({ verification_token: 't' });
    request.flush({ type: 'success', message: 'ok' });
    fixture.detectChanges();
    expect(text(fixture)).toContain('Email Verified');
  });

  it('stays on the page and offers a new email when the token is refused', () => {
    const { fixture, http } = create({ token: 't' });
    http.expectOne(`${API}/auth/verify`)
      .flush({ type: 'error', message: 'Link expired' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(text(fixture)).toContain('Link expired');
    expect(fixture.nativeElement.querySelector('app-resend-verification')).toBeTruthy();
  });
});
