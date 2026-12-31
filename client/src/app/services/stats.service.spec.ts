import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TodayResponse } from '../models/responses/stats-response';
import { API, logIn, provideTesting } from '../testing';
import { AuthService } from './auth.service';
import { StatsService } from './stats.service';

describe('StatsService', () => {
  let service: StatsService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: provideTesting() });
    service = TestBed.inject(StatsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('makes no request until somebody is logged in and looking', () => {
    http.expectNone(`${API}/stats/today`);
    service.today$.subscribe();
    http.expectNone(`${API}/stats/today`);
  });

  it('follows the logged in user', () => {
    const seen: (TodayResponse | null)[] = [];
    const flush = (links: number) =>
      http.expectOne(`${API}/stats/today`).flush({ type: 'success', links, limit: 5 });
    const last = () => seen[seen.length - 1];
    logIn({ _id: 'u1' });
    service.today$.subscribe(today => seen.push(today));
    flush(3);
    expect(last()?.links).toBe(3);

    service.refreshToday();
    expect(last()?.links).withContext('no flicker while reloading').toBe(3);
    flush(4);
    expect(last()?.links).toBe(4);

    TestBed.inject(AuthService).logout();
    expect(last()).toBeNull();
    logIn({ _id: 'u2' });
    expect(last()).toBeNull();
    flush(0);
    expect(last()?.links).toBe(0);
  });

  it('survives a failed request', () => {
    let today: TodayResponse | null | undefined;
    logIn();
    service.today$.subscribe(value => (today = value));
    http.expectOne(`${API}/stats/today`).flush({}, { status: 500, statusText: 'Error' });
    expect(today).toBeNull();
    service.refreshToday();
    http.expectOne(`${API}/stats/today`).flush({ type: 'success', links: 1, limit: null });
    expect(today).toEqual({ type: 'success', links: 1, limit: null });
  });

  it('asks for the selected period', () => {
    service.getClicks(7).subscribe();
    http.expectOne(`${API}/stats/clicks?days=7`);
    service.getLinkStats('abc', 90).subscribe();
    http.expectOne(`${API}/stats/links/abc?days=90`);
  });
});
