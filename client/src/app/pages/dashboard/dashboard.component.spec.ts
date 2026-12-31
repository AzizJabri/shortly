import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { API, button, element, logIn, makeStats, provideTesting, text } from '../../testing';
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

  const stats = () =>
    Array.from(fixture.nativeElement.querySelectorAll('app-stat') as NodeListOf<HTMLElement>, stat => [
      stat.querySelector('.stat-title')?.textContent,
      stat.querySelector('.stat-value')?.textContent,
      stat.querySelector('.text-success, .text-error')?.textContent
    ]);

  afterEach(() => localStorage.clear());

  it('shows each stat with its own number and change', () => {
    create('premium');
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
      ['Total Links Clicks', '400', undefined],
      ['Clicks in the last 30 days', '30', 'Up ↗\uFE0E30%'],
      ['Clicks in the last 7 days', '7', 'Down ↘\uFE0E7%'],
      ['Clicks in the last 24 hours', '1', 'Up ↗\uFE0E24%']
    ]);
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
