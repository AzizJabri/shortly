import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { API, button, element, makeLink, provideTesting, routeSnapshot, type } from '../../../testing';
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
    button(fixture, 'Update link').click();
    const request = http.expectOne({ method: 'PATCH', url });
    expect(request.request.body).toEqual({ title: 'New', long_url: 'https://example.com/abc' });
    request.flush({ type: 'success', link: makeLink('abc') });
    expect(navigate).toHaveBeenCalledOnceWith(['/links']);
  });

  it('goes back to the list when the link does not exist', () => {
    http.expectOne({ method: 'GET', url })
      .flush({ type: 'error', message: 'Link not found' }, { status: 404, statusText: 'Not Found' });
    expect(navigate).toHaveBeenCalledOnceWith(['/links']);
  });
});
