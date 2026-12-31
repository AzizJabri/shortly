import { TestBed } from '@angular/core/testing';
import { logIn, provideTesting } from '../../testing';
import { PlansComponent } from './plans.component';

describe('PlansComponent', () => {
  function render(plan: 'free' | 'premium') {
    TestBed.configureTestingModule({ imports: [PlansComponent], providers: provideTesting() });
    logIn({ plan });
    const fixture = TestBed.createComponent(PlansComponent);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const current = Array.from(page.querySelectorAll('section')).filter(s => s.textContent?.includes('Current plan'));
    return { page, current: current.map(section => section.querySelector('h2')?.textContent) };
  }

  afterEach(() => localStorage.clear());

  it('marks the free plan and says that premium is not on sale', () => {
    const { page, current } = render('free');
    expect(current).toEqual(['Free']);
    expect(page.textContent).toContain("Premium can't be purchased online yet");
  });

  it('marks the premium plan', () => {
    expect(render('premium').current).toEqual(['Premium']);
  });
});
