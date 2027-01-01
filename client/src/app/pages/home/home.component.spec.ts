import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { AnonymousLink } from '../../models/anonymous-link';
import { AlertService } from '../../services/alert.service';
import { API, button, element, logIn, makeLink, provideTesting, text, type } from '../../testing';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  let fixture: ComponentFixture<HomeComponent>;
  let http: HttpTestingController;
  const url = `${API}/anonymous`;
  const LONG = `https://example.com/new?${'a'.repeat(176)}`;
  const limit = { status: 429, statusText: 'Too Many Requests' };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: provideTesting() });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => localStorage.clear());

  function open(links: AnonymousLink[] = []): void {
    fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    answer(links);
  }

  function answer(links: AnonymousLink[]): void {
    http.expectOne({ method: 'GET', url }).flush({ type: 'success', links });
    fixture.detectChanges();
  }

  function submit(long_url: string): void {
    type(fixture, 'input', long_url);
    button(fixture, 'Shorten').click();
    fixture.detectChanges();
  }

  function recent(id: string, hoursAgo = 0): AnonymousLink {
    return makeLink(id, { createdAt: new Date(Date.now() - hoursAgo * 3_600_000).toISOString() });
  }

  function create(long_url: string): void {
    submit(long_url);
    http.expectOne({ method: 'POST', url }).flush({ type: 'success', message: 'ok', link: recent('new') });
    fixture.detectChanges();
  }

  it('says what the limits are before anything is sent', () => {
    open();
    expect(text(fixture)).toContain('One link every 24 hours, and it stops working after 24 hours.');
    expect(element<HTMLAnchorElement>(fixture, '.rule a').getAttribute('href')).toBe('/auth/register');
  });

  it('measures the link while it is typed', () => {
    open();
    type(fixture, 'input', ' https://example.com ');
    fixture.detectChanges();
    expect(element(fixture, 'app-tape').innerText).toContain('19 characters');
  });

  it('rejects invalid urls without a request', () => {
    open();
    submit('example.com');
    http.expectNone({ method: 'POST', url });
    expect(text(fixture)).toContain('Enter a full address');
    expect(element(fixture, 'input').getAttribute('aria-invalid')).toBe('true');
    expect(element(fixture, 'input').getAttribute('aria-describedby')).toContain('long_url-error');
    expect(element(fixture, '#long_url-error').innerText).toContain('Enter a full address');
  });

  it('turns the box into the new link', () => {
    open();
    submit(` ${LONG} `);
    const request = http.expectOne({ method: 'POST', url });
    expect(request.request.body).toEqual({ long_url: LONG });
    request.flush({ type: 'success', message: 'ok', link: recent('new') });
    fixture.detectChanges();

    expect(element<HTMLAnchorElement>(fixture, '.line a').href).toBe('http://localhost:3000/new');
    expect(element(fixture, '.line a').innerText).toBe('localhost:3000/new');
    expect(element(fixture, 'app-tape').innerText).toContain(`18 characters, down from ${LONG.length}`);
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(element(fixture, '[role=status]').innerText).toContain('Link created');
    expect(text(fixture)).not.toContain('is required');
  });

  it('moves the focus to the copy button', () => {
    open();
    document.body.appendChild(fixture.nativeElement);
    create(LONG);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Copy http://localhost:3000/new');
  });

  it('keeps the focus in the box when the limit is reached', () => {
    open();
    document.body.appendChild(fixture.nativeElement);
    submit(LONG);
    http.expectOne({ method: 'POST', url }).flush({ type: 'error', message: 'Limit' }, limit);
    answer([]);
    expect(document.activeElement).toBe(element(fixture, '.limit'));
  });

  it('claims no saving when the link was short already', () => {
    open();
    create('https://a.co/b');
    expect(text(fixture)).not.toContain('down from');
    expect(text(fixture)).toContain('What you pasted had 14, so there was nothing to save this time.');
  });

  it('shows a returning visitor the link and when the next one is possible', () => {
    open([recent('old', 17)]);
    expect(element(fixture, '.line a').innerText).toBe('localhost:3000/old');
    expect(text(fixture)).toContain('7 hours left of 24');
    expect(text(fixture)).toContain('Stops working on');
    expect(text(fixture)).toContain('You can make the next one then.');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('does not replace the form of somebody who is already using it', () => {
    fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    type(fixture, 'input', LONG);
    answer([recent('old')]);
    expect(element<HTMLInputElement>(fixture, 'input').value).toBe(LONG);
  });

  it('offers the form again when the link has expired', fakeAsync(() => {
    open([recent('old', 23.999)]);
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    tick(15_000);
    fixture.detectChanges();
    expect(element(fixture, 'form')).toBeTruthy();
    fixture.destroy();
  }));

  it('shows the link that used up the limit instead of an error', () => {
    const error = spyOn(TestBed.inject(AlertService), 'error');
    open();
    submit(LONG);
    http.expectOne({ method: 'POST', url }).flush({ type: 'error', message: 'One link per day' }, limit);
    answer([recent('old', 2)]);
    expect(text(fixture)).toContain('No new link was made. This is your link for these 24 hours.');
    expect(element(fixture, '.line a').innerText).toBe('localhost:3000/old');
    expect(error).not.toHaveBeenCalled();
    expect(fixture.componentInstance.loading()).toBeFalse();
  });

  it('explains the limit of a network and keeps what was pasted', () => {
    open();
    submit(LONG);
    http.expectOne({ method: 'POST', url }).flush({ type: 'error', message: 'Limit', code: 'RATE_LIMITED' }, limit);
    answer([]);
    expect(text(fixture)).toContain('No more links from your network today');
    button(fixture, 'Try again').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.limit')).toBeNull();
    expect(element<HTMLInputElement>(fixture, 'input').value).toBe(LONG);
  });

  it('shows why the link was refused', () => {
    open();
    submit('https://example.com');
    http.expectOne({ method: 'POST', url })
      .flush({ type: 'error', message: 'This address is not allowed' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(element(fixture, '#long_url-error').innerText).toContain('This address is not allowed');
    expect(element(fixture, 'input').getAttribute('aria-invalid')).toBe('true');
    expect(fixture.componentInstance.loading()).toBeFalse();
  });

  it('says so when the server takes long', fakeAsync(() => {
    open();
    submit(LONG);
    expect(element(fixture, 'form .btn').getAttribute('aria-busy')).toBe('true');
    tick(3000);
    fixture.detectChanges();
    expect(text(fixture)).toContain('Waking the server up');
    http.expectOne({ method: 'POST', url }).flush({ type: 'error', message: 'No' }, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(text(fixture)).not.toContain('Waking the server up');
  }));

  it('tells users with an account where links are kept', () => {
    logIn();
    open();
    expect(element<HTMLAnchorElement>(fixture, '.rule a').getAttribute('href')).toBe('/links/new');
    expect(text(fixture)).not.toContain('Create account');
  });
});
