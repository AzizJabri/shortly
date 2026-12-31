import { TestBed } from '@angular/core/testing';
import { Change } from '../../models/change';
import { StatComponent } from './stat.component';

describe('StatComponent', () => {
  function render(change?: Change): HTMLElement {
    const fixture = TestBed.createComponent(StatComponent);
    fixture.componentRef.setInput('title', 'Clicks');
    fixture.componentRef.setInput('value', 12);
    fixture.componentRef.setInput('change', change);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('shows an increase', () => {
    expect(render({ type: 'increase', percentage: 20 }).querySelector('.text-success')?.textContent).toBe('Up ↗\uFE0E20%');
  });

  it('shows a decrease', () => {
    expect(render({ type: 'decrease', percentage: 20 }).querySelector('.text-error')?.textContent).toBe('Down ↘\uFE0E20%');
  });

  it('shows no direction without a change', () => {
    const stat = render({ type: 'no change', percentage: 0 });
    expect(stat.textContent).toContain('No change');
    expect(stat.querySelector('.text-success, .text-error')).toBeNull();
  });

  it('shows only the value to free users', () => {
    const stat = render();
    expect(stat.querySelector('.stat-value')?.textContent).toBe('12');
    expect(stat.querySelector('.stat-desc')).toBeNull();
  });
});
