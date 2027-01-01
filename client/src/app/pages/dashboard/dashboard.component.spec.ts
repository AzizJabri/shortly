import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { API, button, element, logIn, makeLink, makeStats, provideTesting, text, type } from '../../testing';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let http: HttpTestingController;

  function create(plan: 'free' | 'premium') {
    TestBed.configureTestingModule({ imports: [DashboardComponent], providers: provideTesting() });
    logIn({ plan });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
  }

  const flushLinks = (ids: string[], totalLinks = ids.length) => {
    const request = http.expectOne(r => r.method === 'GET' && r.url === `${API}/links`);
    expect(request.request.params.get('limit')).toBe('5');
    request.flush({ type: 'success', links: ids.map(id => makeLink(id)), currentPage: 1, totalPages: 1, totalLinks });
    fixture.detectChanges();
  };

  const stats = () =>
    Array.from(fixture.nativeElement.querySelectorAll('[app-stat]') as NodeListOf<HTMLElement>, stat => [
      stat.querySelector('dt')?.textContent,
      stat.querySelector('.value')?.textContent,
      stat.querySelector('.up, .down')?.textContent?.trim()
    ]);

  afterEach(() => localStorage.clear());

  it('shows each stat with its own number and change', () => {
    create('premium');
    flushLinks(['a']);
    http.expectOne(`${API}/stats/premium`).flush(
      makeStats({
        changes: {
          last30Days: { type: 'increase', percentage: 30 },
          last7Days: { type: 'decrease', percentage: 7 },
          last24Hours: { type: 'increase', percentage: 24 }
        }
      })
    );
    fixture.detectChanges();
    expect(stats()).toEqual([
      ['All time', '400', undefined],
      ['Last 30 days', '30', 'Up 30%'],
      ['Last 7 days', '7', 'Down 7%'],
      ['Last 24 hours', '1', 'Up 24%']
    ]);
  });

  it('offers to load the stats again after an error', () => {
    create('free');
    flushLinks(['a']);
    http.expectOne(`${API}/stats`).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(text(fixture)).toContain('Could not reach the server');
    button(fixture, 'Try again').click();
    http.expectOne(`${API}/stats`).flush(makeStats());
    fixture.detectChanges();
    expect(stats()[0][1]).toBe('400');
  });

  it('says so when no link was clicked yet', () => {
    create('premium');
    flushLinks(['a']);
    http.expectOne(`${API}/stats/premium`)
      .flush(makeStats({ totalClicks: 0, clicksLast30Days: 0, clicksLast7Days: 0, clicksLast24Hours: 0 }));
    fixture.detectChanges();
    expect(text(fixture)).toContain('No clicks yet');
    expect(stats()).toEqual([]);
    expect(text(fixture)).not.toContain('Clicks per day');
  });

  it('lists the latest links and leads to all of them', () => {
    create('free');
    flushLinks(['a', 'b'], 12);
    expect(fixture.nativeElement.querySelectorAll('li').length).toBe(2);
    expect(text(fixture)).toContain('localhost:3000/a');
    const all = element(fixture, 'app-links-list .head a');
    expect(all.textContent).toContain('all 12 links');
    expect(all.getAttribute('href')).toBe('/links');
  });

  it('starts a new account with the form, and keeps its result', () => {
    create('free');
    flushLinks([]);
    http.expectOne(`${API}/stats`).flush(makeStats({ totalClicks: 0 }));
    fixture.detectChanges();
    expect(text(fixture)).toContain('You have no links yet');
    expect(text(fixture)).not.toContain('No clicks yet');

    type(fixture, '#long_url', 'https://example.com/first');
    button(fixture, 'Create link').click();
    http.expectOne({ method: 'POST', url: `${API}/links` }).flush({ type: 'success', message: 'ok', link: makeLink('first') });
    fixture.detectChanges();
    flushLinks(['first']);
    expect(text(fixture)).toContain('Link created');
    expect(fixture.nativeElement.querySelectorAll('li').length).toBe(1);
  });

  it('never asks for premium data for free users', () => {
    create('free');
    http.expectOne(`${API}/stats`).flush(makeStats());
    http.expectNone(r => r.url.startsWith(`${API}/stats/`));
    expect(element(fixture, 'app-upgrade-prompt a').getAttribute('href')).toBe('/plans');
  });

  it('keeps the graph while another period is loading', () => {
    create('premium');
    http.expectOne(`${API}/stats/clicks?days=30`)
      .flush({ type: 'success', days: 30, series: [{ date: '2024-06-01', clicks: 2 }] });
    fixture.detectChanges();
    expect(element(fixture, 'app-clicks-chart').innerHTML).toContain('2 in total');

    button(fixture, '90 days').click();
    fixture.detectChanges();
    expect(element(fixture, 'app-clicks-chart').getAttribute('aria-busy')).toBe('true');
    http.expectOne(`${API}/stats/clicks?days=90`).flush({}, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(text(fixture)).toContain('Something went wrong');
  });
});
