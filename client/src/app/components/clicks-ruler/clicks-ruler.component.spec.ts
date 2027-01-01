import { TestBed } from '@angular/core/testing';
import { Change } from '../../models/change';
import { StatsResponse } from '../../models/responses/stats-response';
import { makeStats } from '../../testing';
import { ClicksRulerComponent } from './clicks-ruler.component';

describe('ClicksRulerComponent', () => {
  function render(stats: Partial<StatsResponse>) {
    const fixture = TestBed.createComponent(ClicksRulerComponent);
    fixture.componentRef.setInput('stats', makeStats(stats));
    fixture.detectChanges();
    return { page: fixture.nativeElement as HTMLElement, ruler: fixture.componentInstance };
  }

  it('measures every period on the same tape', () => {
    const { page, ruler } = render({ totalClicks: 200, clicksLast30Days: 100, clicksLast7Days: 50, clicksLast24Hours: 0 });
    const lengths = Array.from(page.querySelectorAll<HTMLElement>('.marks i'), mark => mark.style.width);
    expect(lengths).toEqual(['100%', '50%', '25%', '0%']);
    expect(ruler.scale().marks.map(mark => mark.label)).toEqual(['50', '100', '150']);
  });

  it('never divides the tape into parts of a click', () => {
    const { ruler } = render({ totalClicks: 3, clicksLast30Days: 3, clicksLast7Days: 1, clicksLast24Hours: 0 });
    expect(ruler.scale().major).toBeCloseTo(100 / 3);
    expect(ruler.scale().minor).toBeCloseTo(100 / 3);
  });

  it('compares a period only when something came before it', () => {
    const up: Change = { type: 'increase', percentage: 100 };
    const { page } = render({
      totalClicks: 20, clicksLast30Days: 20, clicksLast7Days: 10, clicksLast24Hours: 0,
      changes: { last30Days: up, last7Days: up, last24Hours: { type: 'no change', percentage: 0 } }
    });
    const changes = Array.from(page.querySelectorAll('[app-stat]'), stat => stat.querySelector('.change')?.textContent?.trim());
    expect(changes).toEqual([undefined, 'None before', 'Up 100%', 'No change']);
  });
});
