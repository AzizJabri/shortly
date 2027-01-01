import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { API, button, makeLink, provideTesting, text, type } from '../../../testing';
import { CreateComponent } from './create.component';

describe('CreateComponent', () => {
  let fixture: ComponentFixture<CreateComponent>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CreateComponent], providers: provideTesting() });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CreateComponent);
    fixture.detectChanges();
  });

  it('validates the form', () => {
    type(fixture, '#title', '  ');
    type(fixture, '#long_url', 'ftp://example.com');
    button(fixture, 'Create link').click();
    fixture.detectChanges();
    http.expectNone(`${API}/links`);
    expect(text(fixture)).toContain('Title is required');
    expect(text(fixture)).toContain('Enter a full address');

    type(fixture, '#title', 'x'.repeat(101));
    fixture.detectChanges();
    expect(text(fixture)).toContain("Title can't be longer than 100 characters");
  });

  it('creates the link', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    type(fixture, '#title', ' Docs ');
    type(fixture, '#long_url', 'https://example.com');
    button(fixture, 'Create link').click();
    fixture.detectChanges();
    expect(button(fixture, 'Create link').disabled).toBeTrue();
    const request = http.expectOne({ method: 'POST', url: `${API}/links` });
    expect(request.request.body).toEqual({ title: 'Docs', long_url: 'https://example.com' });
    request.flush({ type: 'success', message: 'ok', link: makeLink('a') });
    expect(navigate).toHaveBeenCalledOnceWith(['/dashboard']);
  });
});
