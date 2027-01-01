import { TestBed } from '@angular/core/testing';
import { Change } from '../../models/change';
import { StatComponent } from './stat.component';

describe('StatComponent', () => {
  function render(change?: Change): HTMLElement {
    const fixture = TestBed.createComponent(StatComponent);
    fixture.componentRef.setInput('label', 'Clicks');
    fixture.componentRef.setInput('value', 12);
    fixture.componentRef.setInput('change', change);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('shows an increase', () => {
    expect(render({ type: 'increase', percentage: 20 }).querySelector('.up')?.textContent?.trim()).toBe('Up 20%');
  });

  it('shows a decrease', () => {
    expect(render({ type: 'decrease', percentage: 20 }).querySelector('.down')?.textContent?.trim()).toBe('Down 20%');
  });

  it('shows no direction without a change', () => {
    const stat = render({ type: 'no change', percentage: 0 });
    expect(stat.textContent).toContain('No change');
    expect(stat.querySelector('.up, .down')).toBeNull();
  });

  it('rounds to whole percentages, but never to nothing', () => {
    expect(render({ type: 'increase', percentage: 1566.67 }).querySelector('.up')?.textContent?.trim()).toBe('Up 1,567%');
    expect(render({ type: 'decrease', percentage: 0.4 }).querySelector('.down')?.textContent?.trim()).toBe('Down under 1%');
  });

  it('shows only the value to free users', () => {
    const stat = render();
    expect(stat.querySelector('.value')?.textContent).toBe('12');
    expect(stat.querySelector('.change')).toBeNull();
  });
});
