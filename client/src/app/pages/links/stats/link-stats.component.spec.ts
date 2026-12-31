import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { API, button, logIn, makeLink, provideTesting, routeSnapshot, text } from '../../../testing';
import { LinkStatsComponent } from './link-stats.component';

describe('LinkStatsComponent', () => {
  let fixture: ComponentFixture<LinkStatsComponent>;
  let http: HttpTestingController;

  function create(plan: 'free' | 'premium') {
    TestBed.configureTestingModule({
      imports: [LinkStatsComponent],
      providers: [...provideTesting(), { provide: ActivatedRoute, useValue: routeSnapshot({ id: 'abc' }) }]
    });
    logIn({ plan });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LinkStatsComponent);
    fixture.detectChanges();
  }

  afterEach(() => localStorage.clear());

  it('shows the graph and the breakdowns', () => {
    create('premium');
    http.expectOne(`${API}/stats/links/abc?days=30`).flush({
      type: 'success',
      link: makeLink('abc', { title: 'My link' }),
      totalClicks: 50,
      days: 30,
      series: [{ date: '2024-06-01', clicks: 2 }, { date: '2024-06-02', clicks: 3 }],
      referers: [{ name: '<i>x</i>', clicks: 4 }, { name: 'news.example', clicks: 1 }],
      platforms: [{ name: 'Android', clicks: 5 }],
      browsers: []
    });
    fixture.detectChanges();
    expect(text(fixture)).toContain('My link');
    expect(text(fixture)).toContain('5 clicks in the last 30 days (50 since it was created)');
    expect(text(fixture)).toContain('<i>x</i>');
    expect(text(fixture)).toContain('No clicks in this period');
    const bars: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('app-breakdown .bg-info');
    expect(Array.from(bars, bar => bar.style.width)).toEqual(['100%', '25%', '100%']);
  });

  it('shows errors and can try again with another period', () => {
    create('premium');
    http.expectOne(`${API}/stats/links/abc?days=30`)
      .flush({ type: 'error', message: 'Link not found' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect(text(fixture)).toContain('Link not found');
    button(fixture, '7 days').click();
    http.expectOne(`${API}/stats/links/abc?days=7`);
  });

  it('shows free users the upgrade prompt without a request', () => {
    create('free');
    http.expectNone(() => true);
    expect(text(fixture)).toContain('Upgrade to premium');
  });
});
