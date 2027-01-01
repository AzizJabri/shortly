import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { API, logIn, provideTesting } from '../../testing';
import { PlansComponent } from './plans.component';

describe('PlansComponent', () => {
  function render(plan: 'free' | 'premium') {
    TestBed.configureTestingModule({ imports: [PlansComponent], providers: provideTesting() });
    logIn({ plan });
    const fixture = TestBed.createComponent(PlansComponent);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const current = Array.from(page.querySelectorAll('section')).filter(s => s.textContent?.includes('Current plan'));
    return { fixture, page, current: current.map(section => section.querySelector('h2')?.textContent) };
  }

  afterEach(() => localStorage.clear());

  it('marks the free plan and says that premium is not on sale', () => {
    const { page, current } = render('free');
    expect(current).toEqual(['Free']);
    expect(page.textContent).toContain('Not on sale yet');
  });

  it('offers nothing to buy', () => {
    expect(render('free').page.querySelector('a, button')).toBeNull();
  });

  it('shows how much of the free plan is used', () => {
    const { fixture, page } = render('free');
    TestBed.inject(HttpTestingController).expectOne(`${API}/stats/today`).flush({ type: 'success', links: 2, limit: 5 });
    fixture.detectChanges();
    expect(page.textContent).toContain('2 of 5 used in the last 24 hours');
  });

  it('marks the premium plan, and puts it first', () => {
    const { page, current } = render('premium');
    expect(current).toEqual(['Premium']);
    expect(page.querySelector('h2')?.textContent).toBe('Premium');
    expect(page.textContent).toContain('Free has no clicks per day');
  });
});
