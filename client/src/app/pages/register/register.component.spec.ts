import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { API, button, provideTesting, text, type } from '../../testing';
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
    button(fixture, 'Register').click();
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

  it('registers and goes to the login page', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl');
    submit('Abcdefg1', 'Abcdefg1');
    const request = http.expectOne(`${API}/auth/register`);
    expect(request.request.body).toEqual({ email: 'jane@example.com', password: 'Abcdefg1' });
    request.flush({ type: 'success', message: 'ok' }, { status: 201, statusText: 'Created' });
    expect(navigate).toHaveBeenCalledOnceWith('/auth/login');
  });
});
