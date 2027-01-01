import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertService } from '../../services/alert.service';
import { API, button, makeLink, provideTesting, text, type } from '../../testing';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  let fixture: ComponentFixture<HomeComponent>;
  let http: HttpTestingController;
  const url = `${API}/anonymous`;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: provideTesting() });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    http.expectOne({ method: 'GET', url }).flush({ type: 'success', links: [makeLink('old')] });
    fixture.detectChanges();
  });

  it('rejects invalid urls without a request', () => {
    type(fixture, 'input', 'example.com');
    button(fixture, 'Shorten it!').click();
    fixture.detectChanges();
    http.expectNone({ method: 'POST', url });
    expect(text(fixture)).toContain('Enter a full address');
  });

  it('adds the new link to the list', () => {
    type(fixture, 'input', ' https://example.com/new ');
    button(fixture, 'Shorten it!').click();
    const request = http.expectOne({ method: 'POST', url });
    expect(request.request.body).toEqual({ long_url: 'https://example.com/new' });
    request.flush({ type: 'success', message: 'ok', link: makeLink('new') });
    fixture.detectChanges();
    expect(text(fixture)).toContain('http://localhost:3000/old');
    expect(text(fixture)).toContain('http://localhost:3000/new');
    expect(text(fixture)).not.toContain('is required');
  });

  it('shows why the link was refused', () => {
    const error = spyOn(TestBed.inject(AlertService), 'error');
    type(fixture, 'input', 'https://example.com');
    button(fixture, 'Shorten it!').click();
    http.expectOne({ method: 'POST', url })
      .flush({ type: 'error', message: 'One link per day' }, { status: 429, statusText: 'Too Many Requests' });
    expect(error).toHaveBeenCalledOnceWith('One link per day');
    expect(fixture.componentInstance.loading).toBeFalse();
  });
});
