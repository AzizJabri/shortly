import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { AlertService } from '../../../services/alert.service';
import { API, button, element, logIn, makeLink, provideTesting, text, type } from '../../../testing';
import { ListComponent } from './list.component';

describe('ListComponent', () => {
  let fixture: ComponentFixture<ListComponent>;
  let http: HttpTestingController;
  let alerts: jasmine.SpyObj<AlertService>;

  function create(plan: 'free' | 'premium' = 'free') {
    alerts = jasmine.createSpyObj<AlertService>('AlertService', ['success', 'error']);
    TestBed.configureTestingModule({
      imports: [ListComponent],
      providers: [...provideTesting(), { provide: AlertService, useValue: alerts }]
    });
    logIn({ plan });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ListComponent);
    fixture.detectChanges();
  }

  const expectList = () => http.expectOne(r => r.method === 'GET' && r.url === `${API}/links`);
  const flushList = (ids: string[], currentPage = 1, totalPages = 1) => {
    expectList().flush({ type: 'success', links: ids.map(id => makeLink(id)), currentPage, totalPages, totalLinks: 20 });
    fixture.detectChanges();
  };
  const click = (label: string) => {
    element(fixture, `[aria-label="${label}"]`).click();
    fixture.detectChanges();
  };
  const confirm = () => element(fixture, 'dialog .btn--danger').click();
  const selected = () => fixture.componentInstance.selectedLinks.map(link => link.short_url);

  afterEach(() => localStorage.clear());

  it('selects all links without touching the list', () => {
    create();
    flushList(['a', 'b']);
    click('Select all links on this page');
    expect(selected()).toEqual(['a', 'b']);
    click('Select Link a');
    expect(selected()).toEqual(['b']);
    expect(fixture.componentInstance.store.links.length).toBe(2);
    click('Select all links on this page');
    click('Select all links on this page');
    expect(selected()).toEqual([]);
  });

  it('forgets the selection when the page changes', () => {
    create();
    flushList(['a', 'b'], 1, 2);
    click('Select Link a');
    button(fixture, 'Next').click();
    expect(selected()).toEqual([]);
    flushList(['c'], 2, 2);
    expect(selected()).toEqual([]);
    expect(text(fixture)).not.toContain('selected');
    expect(() => button(fixture, 'Delete link')).toThrowError();
  });

  it('deletes the selection with one request, then reloads', () => {
    create();
    flushList(['a', 'b', 'c'], 2, 2);
    click('Select Link a');
    click('Select Link b');
    expect(text(fixture)).toContain('2 selected');
    button(fixture, 'Delete 2 links').click();
    fixture.detectChanges();
    expect(element(fixture, 'dialog').innerText).toContain('2 links');
    http.expectNone({ method: 'POST', url: `${API}/links/bulk-delete` });
    confirm();

    const request = http.expectOne({ method: 'POST', url: `${API}/links/bulk-delete` });
    expect(request.request.body).toEqual({ ids: ['a', 'b'] });
    http.expectNone(r => r.method === 'GET' && r.url === `${API}/links`);
    expect(alerts.success).not.toHaveBeenCalled();
    request.flush({ type: 'success', message: 'ok', deleted: 2 });
    flushList(['c'], 1, 1);
    expect(alerts.success).toHaveBeenCalledOnceWith('2 links deleted');
    expect(fixture.nativeElement.querySelector('dialog')).toBeNull();
    expect(text(fixture)).not.toContain('selected');
    expect(fixture.componentInstance.store.currentPage).toBe(1);
    expect(fixture.nativeElement.querySelector('app-pagination nav')).toBeNull();
  });

  it('deletes one link only after a confirmation', () => {
    create();
    flushList(['a', 'b'], 2, 2);
    expect(text(fixture)).toContain('Page 2 of 2');
    click('Delete Link a');
    http.expectNone(r => r.method === 'DELETE');
    button(fixture, 'Cancel').click();
    fixture.detectChanges();
    http.expectNone(r => r.method === 'DELETE');

    click('Delete Link a');
    confirm();
    http.expectOne({ method: 'DELETE', url: `${API}/links/a` }).flush({ type: 'success', message: 'ok' });
    const reload = expectList();
    expect(reload.request.params.get('page')).toBe('2');
    reload.flush({ type: 'success', links: [makeLink('b')], currentPage: 1, totalPages: 1, totalLinks: 1 });
    fixture.detectChanges();
    expect(alerts.success).toHaveBeenCalledOnceWith('Link deleted');
    expect(text(fixture)).not.toContain('Link a');
  });

  it('offers to try again after an error, and to create the first link', () => {
    create();
    expectList().error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(text(fixture)).toContain('Could not reach the server');
    button(fixture, 'Try again').click();
    flushList([]);
    expect(text(fixture)).toContain('No links yet');
    expect(element(fixture, '.state a').getAttribute('href')).toBe('/links/new');
  });

  it('ignores the answer to an outdated search, and can clear the search', fakeAsync(() => {
    create();
    flushList(['a']);
    type(fixture, 'input[type=search]', 'x');
    tick(300);
    const outdated = expectList();
    type(fixture, 'input[type=search]', 'xy');
    tick(300);
    expect(outdated.cancelled).toBeTrue();
    const request = expectList();
    expect(request.request.params.get('search')).toBe('xy');
    request.flush({ type: 'success', links: [], currentPage: 1, totalPages: 1, totalLinks: 0 });
    fixture.detectChanges();
    expect(text(fixture)).toContain('No links match “xy”');

    button(fixture, 'Clear the search').click();
    tick(300);
    flushList(['a']);
    expect(text(fixture)).toContain('Link a');
  }));

  it('reports a failed deletion', () => {
    create();
    flushList(['a']);
    click('Delete Link a');
    confirm();
    http.expectOne({ method: 'DELETE', url: `${API}/links/a` })
      .flush({ type: 'error', message: 'Link not found' }, { status: 404, statusText: 'Not Found' });
    expect(alerts.error).toHaveBeenCalledOnceWith('Link not found');
    expect(alerts.success).not.toHaveBeenCalled();
  });

  it('shows the QR code of the clicked link only', () => {
    create('premium');
    flushList(['a', 'b']);
    click('QR code of Link a');
    const first = http.expectOne(`${API}/links/a/qr`);
    expect(fixture.nativeElement.querySelector('dialog img')).toBeNull();
    button(fixture, 'Close').click();
    fixture.detectChanges();
    expect(first.cancelled).toBeTrue();

    click('QR code of Link b');
    http.expectOne(`${API}/links/b/qr`).flush({ type: 'success', qrCode: 'data:image/png;base64,AAAA' });
    fixture.detectChanges();
    expect(element<HTMLImageElement>(fixture, 'dialog img').src).toBe('data:image/png;base64,AAAA');
  });

  it('has no QR codes and statistics for free users, and says where they would be', () => {
    create();
    flushList(['a']);
    expect(fixture.nativeElement.querySelector('[aria-label="QR code of Link a"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label="Statistics of Link a"]')).toBeNull();
    expect(element(fixture, 'app-upgrade-prompt').innerText).toContain('Premium adds statistics and a QR code');
  });
});
