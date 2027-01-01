import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { API, button, element, makeLink, provideTesting, routeSnapshot, text, type } from '../../../testing';
import { UpdateComponent } from './update.component';

describe('UpdateComponent', () => {
  let fixture: ComponentFixture<UpdateComponent>;
  let http: HttpTestingController;
  let navigate: jasmine.Spy;
  const url = `${API}/links/abc`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UpdateComponent],
      providers: [...provideTesting(), { provide: ActivatedRoute, useValue: routeSnapshot({ id: 'abc' }) }]
    });
    http = TestBed.inject(HttpTestingController);
    navigate = spyOn(TestBed.inject(Router), 'navigate');
    fixture = TestBed.createComponent(UpdateComponent);
    fixture.detectChanges();
  });

  it('starts from the current values and saves the new ones', () => {
    http.expectOne({ method: 'GET', url }).flush({ type: 'success', link: makeLink('abc') });
    fixture.detectChanges();
    expect(element<HTMLInputElement>(fixture, '#title').value).toBe('Link abc');
    type(fixture, '#title', 'New');
    button(fixture, 'Save changes').click();
    const request = http.expectOne({ method: 'PATCH', url });
    expect(request.request.body).toEqual({ title: 'New', long_url: 'https://example.com/abc' });
    request.flush({ type: 'success', link: makeLink('abc') });
    expect(navigate).toHaveBeenCalledOnceWith(['/links']);
  });

  it('shows the short link that stays, and where it leads until the change is saved', () => {
    http.expectOne({ method: 'GET', url }).flush({ type: 'success', link: makeLink('abc') });
    fixture.detectChanges();
    expect(element(fixture, '.fixed').innerText).toContain('localhost:3000/abc');
    expect(fixture.nativeElement.querySelector('.before')).toBeNull();
    type(fixture, '#long_url', 'https://example.com/new');
    fixture.detectChanges();
    expect(element<HTMLAnchorElement>(fixture, '.before a').href).toBe('https://example.com/abc');
  });

  it('says when the link does not exist', () => {
    http.expectOne({ method: 'GET', url })
      .flush({ type: 'error', message: 'Link not found' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect(element(fixture, 'h1').innerText).toBe('Link not found');
    expect(element(fixture, 'a').getAttribute('href')).toBe('/links');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('can load the link again after an error', () => {
    http.expectOne({ method: 'GET', url }).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(text(fixture)).toContain('Could not reach the server');
    button(fixture, 'Try again').click();
    http.expectOne({ method: 'GET', url }).flush({ type: 'success', link: makeLink('abc') });
    fixture.detectChanges();
    expect(element<HTMLInputElement>(fixture, '#long_url').value).toBe('https://example.com/abc');
  });
});
