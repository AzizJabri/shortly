import { ComponentFixture, TestBed } from '@angular/core/testing';
import { element } from '../../testing';
import { ClicksChartComponent } from './clicks-chart.component';

describe('ClicksChartComponent', () => {
  let fixture: ComponentFixture<ClicksChartComponent>;

  function render(clicks: number[]) {
    fixture = TestBed.createComponent(ClicksChartComponent);
    fixture.componentRef.setInput(
      'series',
      clicks.map((value, i) => ({ date: `2024-06-${String(i + 1).padStart(2, '0')}`, clicks: value }))
    );
    fixture.detectChanges();
  }
  const tooltip = () => element(fixture, '[role=status]').textContent!.replace(/\s+/g, ' ').trim();
  const press = (key: string) => {
    element(fixture, '[data-plot]').dispatchEvent(new KeyboardEvent('keydown', { key }));
    fixture.detectChanges();
  };

  it('describes the data for screen readers and as a table', () => {
    render([0, 4, 1]);
    expect(element(fixture, 'svg').getAttribute('aria-label'))
      .toBe('Clicks per day from Jun 1 to Jun 3: 5 in total, with a peak of 4 on Jun 2');
    const rows = Array.from(fixture.nativeElement.querySelectorAll('tbody tr') as NodeListOf<HTMLElement>);
    expect(rows.map(row => Array.from(row.children, cell => cell.textContent))).toEqual([['Jun 1', '0'], ['Jun 2', '4'], ['Jun 3', '1']]);
  });

  it('uses whole numbers from zero on the axis', () => {
    const ticks = (clicks: number[]) => {
      render(clicks);
      return fixture.componentInstance.yTicks().map(tick => tick.value);
    };
    expect(ticks([0, 0])).toEqual([0, 1]);
    expect(ticks([3, 1])).toEqual([0, 1, 2, 3]);
    expect(ticks([97])).toEqual([0, 50, 100]);
    expect(ticks([1234])).toEqual([0, 500, 1000, 1500]);
  });

  it('is read day by day with the arrow keys', () => {
    render([5, 1, 7]);
    element(fixture, '[data-plot]').dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    expect(tooltip()).toBe('7 clicks Jun 3');
    press('ArrowLeft');
    expect(tooltip()).toBe('1 click Jun 2');
    press('Home');
    press('ArrowLeft');
    expect(tooltip()).toBe('5 clicks Jun 1');
    element(fixture, '[data-plot]').dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(tooltip()).toBe('');
  });

  it('snaps to the day under the pointer', () => {
    render([5, 1, 7]);
    const svg = element(fixture, 'svg');
    const point = fixture.componentInstance.points()[1];
    svg.dispatchEvent(new PointerEvent('pointermove', { clientX: svg.getBoundingClientRect().left + point.x + 5 }));
    fixture.detectChanges();
    expect(tooltip()).toBe('1 click Jun 2');
  });

  it('copes with an empty series', () => {
    render([]);
    press('ArrowLeft');
    expect(tooltip()).toBe('');
  });
});
