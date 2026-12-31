import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API, provideTesting } from '../testing';
import { AnonymousLinkService } from './anonymous-link.service';

describe('AnonymousLinkService', () => {
  it('sends credentials and never writes the session cookie', () => {
    TestBed.configureTestingModule({ providers: provideTesting() });
    const service = TestBed.inject(AnonymousLinkService);
    const http = TestBed.inject(HttpTestingController);
    const cookie = document.cookie;

    service.createAnonymousLink('https://example.com').subscribe();
    const create = http.expectOne({ method: 'POST', url: `${API}/anonymous` });
    expect(create.request.withCredentials).toBeTrue();
    expect(create.request.body).toEqual({ long_url: 'https://example.com' });
    create.flush({ type: 'success', message: 'ok', link: {} });

    service.getAnonymousLinks().subscribe();
    expect(http.expectOne({ method: 'GET', url: `${API}/anonymous` }).request.withCredentials).toBeTrue();
    expect(document.cookie).toBe(cookie);
  });
});
