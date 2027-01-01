import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertService } from '../../../services/alert.service';
import { API, button, element, logIn, makeLink, provideTesting, text, type } from '../../../testing';
import { CreateComponent } from './create.component';

describe('CreateComponent', () => {
  let fixture: ComponentFixture<CreateComponent>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CreateComponent], providers: provideTesting() });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => localStorage.clear());

  /** `today` is the number of links that a free user has created, without it nobody is logged in. */
  function create(today?: number) {
    if (today !== undefined) {
      logIn();
    }
    fixture = TestBed.createComponent(CreateComponent);
    fixture.detectChanges();
    if (today !== undefined) {
      flushToday(today);
    }
  }
  const flushToday = (links: number) => {
    http.expectOne(`${API}/stats/today`).flush({ type: 'success', links, limit: 5 });
    fixture.detectChanges();
  };
  const flushRecent = (hoursAgo: number[]) => {
    http.expectOne(r => r.method === 'GET' && r.url === `${API}/links`).flush({
      type: 'success', currentPage: 1, totalPages: 1, totalLinks: hoursAgo.length,
      links: hoursAgo.map(hours => makeLink(`l${hours}`, { createdAt: new Date(Date.now() - hours * 3600_000).toISOString() }))
    });
    fixture.detectChanges();
  };
  const submit = (long_url = 'https://example.com') => {
    type(fixture, '#title', ' Docs ');
    type(fixture, '#long_url', long_url);
    button(fixture, 'Create link').click();
    fixture.detectChanges();
    return http.expectOne({ method: 'POST', url: `${API}/links` });
  };

  it('validates the form', () => {
    create();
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

  it('creates the link and shows it in place', () => {
    create();
    const long_url = `https://example.com/${'x'.repeat(100)}`;
    const request = submit(long_url);
    expect(button(fixture, 'Create link').disabled).toBeTrue();
    expect(request.request.body).toEqual({ title: 'Docs', long_url });
    request.flush({ type: 'success', message: 'ok', link: makeLink('abc', { long_url }) });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(element<HTMLAnchorElement>(fixture, '.short a').href).toBe('http://localhost:3000/abc');
    expect(button(fixture, 'Copy http://localhost:3000/abc')).toBeTruthy();
    expect(text(fixture)).toContain('18 characters, down from 120');
    expect(text(fixture)).not.toContain('saves nothing');
    expect(document.activeElement).toBe(element(fixture, 'h2'));

    button(fixture, 'Create another').click();
    fixture.detectChanges();
    expect(element<HTMLInputElement>(fixture, '#long_url').value).toBe('');
    expect(document.activeElement).toBe(element(fixture, '#long_url'));
  });

  it('claims no saving when the long link was shorter', () => {
    create();
    submit('https://a.io').flush({ type: 'success', message: 'ok', link: makeLink('abc', { long_url: 'https://a.io' }) });
    fixture.detectChanges();
    expect(text(fixture)).not.toContain('down from');
    expect(text(fixture)).toContain('saves nothing');
  });

  it('suggests the site as the title, also when the form is sent with Enter', () => {
    create();
    type(fixture, '#long_url', 'https://www.example.com/a');
    element(fixture, 'form').dispatchEvent(new Event('submit'));
    expect(http.expectOne(`${API}/links`).request.body).toEqual({ title: 'example.com', long_url: 'https://www.example.com/a' });
  });

  it('keeps the form after an error', () => {
    create();
    const error = spyOn(TestBed.inject(AlertService), 'error');
    submit().flush({ type: 'error', message: 'Invalid url' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(error).toHaveBeenCalledOnceWith('Invalid url');
    expect(element<HTMLInputElement>(fixture, '#long_url').value).toBe('https://example.com');
    expect(button(fixture, 'Create link').disabled).toBeFalse();
  });

  it('shows the limit instead of the form, and when the next link is possible', () => {
    create(5);
    flushRecent([1, 2, 3, 4, 5]);
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(text(fixture)).toContain('You have created 5 links in the last 24 hours');
    expect(text(fixture)).toMatch(/next one (today|tomorrow) at \d+:\d\d [AP]M/);
  });

  it('does not guess when the next link is possible after one was deleted', () => {
    create(5);
    flushRecent([1, 2, 3, 4, 30]);
    expect(text(fixture)).not.toContain('next one');
    expect(text(fixture)).toContain('Each link counts for 24 hours');
  });

  it('shows the limit, and the long link, when the server refuses it', () => {
    create(4);
    submit('https://example.com/kept').flush(
      { type: 'error', message: 'limit', code: 'DAILY_LIMIT_REACHED' }, { status: 429, statusText: 'Too Many Requests' }
    );
    fixture.detectChanges();
    flushToday(5);
    expect(text(fixture)).toContain('You have created 5 links');
    expect(element<HTMLAnchorElement>(fixture, '.to a').href).toBe('https://example.com/kept');
  });

  it('says that the last link of the day was the last one', () => {
    create(4);
    submit().flush({ type: 'success', message: 'ok', link: makeLink('abc') });
    fixture.detectChanges();
    flushToday(5);
    flushRecent([0, 1, 2, 3, 4]);
    expect(text(fixture)).toContain('That was the last of your 5 links');
    expect(() => button(fixture, 'Create another')).toThrowError();
  });
});
