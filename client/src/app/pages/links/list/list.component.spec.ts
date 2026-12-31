import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertService } from '../../../services/alert.service';
import { API, button, element, logIn, makeLink, provideTesting, text } from '../../../testing';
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
    expect(button(fixture, 'Delete Selected').disabled).toBeTrue();
  });

  it('deletes the selection with one request, then reloads', () => {
    create();
    flushList(['a', 'b', 'c'], 2, 2);
    click('Select Link a');
    click('Select Link b');
    button(fixture, 'Delete Selected').click();
    fixture.detectChanges();
    expect(element(fixture, 'dialog').innerText).toContain('2 links');
    button(fixture, 'Delete').click();

    const request = http.expectOne({ method: 'POST', url: `${API}/links/bulk-delete` });
    expect(request.request.body).toEqual({ ids: ['a', 'b'] });
    http.expectNone(r => r.method === 'GET' && r.url === `${API}/links`);
    expect(alerts.success).not.toHaveBeenCalled();
    request.flush({ type: 'success', message: 'ok', deleted: 2 });
    flushList(['c'], 1, 1);
    expect(alerts.success).toHaveBeenCalledOnceWith('2 links deleted successfully');
    expect(fixture.nativeElement.querySelector('dialog')).toBeNull();
    expect(text(fixture)).toContain('Page 1 / 1');
  });

  it('reports a failed deletion', () => {
    create();
    flushList(['a']);
    click('Delete Link a');
    button(fixture, 'Delete').click();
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

  it('has no QR codes for free users', () => {
    create();
    flushList(['a']);
    expect(fixture.nativeElement.querySelector('[aria-label="QR code of Link a"]')).toBeNull();
  });
});
