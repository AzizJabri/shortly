import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API, provideTesting } from '../testing';
import { LinkService } from './link.service';

describe('LinkService', () => {
  let service: LinkService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideTesting() });
    service = TestBed.inject(LinkService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('searches and paginates', () => {
    service.getLinks('a&b', 2, 5).subscribe();
    const request = http.expectOne(r => r.url === `${API}/links`);
    expect(request.request.params.get('search')).toBe('a&b');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('limit')).toBe('5');
  });

  it('deletes several links with one request', () => {
    service.deleteLinks(['a', 'b']).subscribe();
    const request = http.expectOne({ method: 'POST', url: `${API}/links/bulk-delete` });
    expect(request.request.body).toEqual({ ids: ['a', 'b'] });
  });

  it('uses the short url as the id', () => {
    service.updateLink('abc', 'https://example.com', 'Title').subscribe();
    const update = http.expectOne({ method: 'PATCH', url: `${API}/links/abc` });
    expect(update.request.body).toEqual({ long_url: 'https://example.com', title: 'Title' });
    service.generateQrCode('abc').subscribe();
    http.expectOne({ method: 'GET', url: `${API}/links/abc/qr` });
  });
});
