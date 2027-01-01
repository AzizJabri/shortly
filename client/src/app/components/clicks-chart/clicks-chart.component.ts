import { formatDate } from '@angular/common';
import { AfterViewInit, Component, computed, ElementRef, inject, input, OnDestroy, signal, ChangeDetectionStrategy } from '@angular/core';
import { ClicksPoint } from '../../models/responses/stats-response';

const HEIGHT = 260;
const MARGIN = { top: 16, right: 24, bottom: 28, left: 44 };

/** Clicks per day as a line, readable with the pointer, the arrow keys or as a table. */
@Component({
  selector: 'app-clicks-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './clicks-chart.component.html'
})
export class ClicksChartComponent implements AfterViewInit, OnDestroy {
  readonly series = input.required<ClicksPoint[]>();

  readonly height = HEIGHT;
  readonly left = MARGIN.left;
  readonly baseline = HEIGHT - MARGIN.bottom;
  readonly width = signal(600);
  readonly right = computed(() => this.width() - MARGIN.right);

  private readonly activeIndex = signal<number | null>(null);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly resizeObserver = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width > 0) {
      this.width.set(entry.contentRect.width);
    }
  });

  readonly yTicks = computed(() => {
    const max = Math.max(1, ...this.series().map(point => point.clicks));
    const step = niceStep(max / 4);
    const count = Math.ceil(max / step);
    const notation = count * step < 10000 ? 'standard' : 'compact';
    return Array.from({ length: count + 1 }, (_, i) => {
      const value = i * step;
      const label = value.toLocaleString('en-US', { notation });
      return { value, label, y: this.baseline - (value / (count * step)) * (this.baseline - MARGIN.top) };
    });
  });

  readonly points = computed(() => {
    const series = this.series();
    const top = this.yTicks()[this.yTicks().length - 1].value;
    const plotWidth = this.right() - MARGIN.left;
    return series.map((point, i) => ({
      ...point,
      label: formatDate(point.date, 'MMM d', 'en-US'),
      x: MARGIN.left + (series.length > 1 ? (i / (series.length - 1)) * plotWidth : plotWidth / 2),
      y: this.baseline - (point.clicks / top) * (this.baseline - MARGIN.top)
    }));
  });

  /** As many dates as fit, counted from the end so that today is always there. */
  readonly xTicks = computed(() => {
    const points = this.points();
    const every = Math.max(1, Math.ceil((points.length * 64) / (this.right() - MARGIN.left)));
    return points.filter((_, i) => (points.length - 1 - i) % every === 0);
  });

  readonly line = computed(() => this.points().map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(''));

  readonly area = computed(() => {
    const points = this.points();
    return points.length
      ? `${this.line()}L${points[points.length - 1].x},${this.baseline}L${points[0].x},${this.baseline}Z`
      : '';
  });

  readonly last = computed(() => this.points()[this.points().length - 1]);

  readonly active = computed(() => {
    const index = this.activeIndex();
    return index === null ? undefined : this.points()[index];
  });

  readonly summary = computed(() => {
    const points = this.points();
    if (!points.length) {
      return 'No data';
    }
    const total = points.reduce((sum, point) => sum + point.clicks, 0);
    const peak = points.reduce((best, point) => (point.clicks > best.clicks ? point : best));
    const range = `Clicks per day from ${points[0].label} to ${points[points.length - 1].label}: ${total} in total`;
    return total ? `${range}, with a peak of ${peak.clicks} on ${peak.label}` : range;
  });

  ngAfterViewInit(): void {
    this.resizeObserver.observe(this.host.nativeElement.querySelector('[data-plot]')!);
  }

  ngOnDestroy(): void {
    this.resizeObserver.disconnect();
  }

  onPointer(event: PointerEvent): void {
    const count = this.points().length;
    const x = event.clientX - (event.currentTarget as Element).getBoundingClientRect().left;
    const ratio = (x - MARGIN.left) / (this.right() - MARGIN.left);
    this.activate(Math.round(ratio * (count - 1)));
  }

  onKey(event: KeyboardEvent): void {
    const last = this.points().length - 1;
    const current = this.activeIndex() ?? last;
    const targets: Record<string, number> = {
      ArrowLeft: current - 1,
      ArrowRight: current + 1,
      Home: 0,
      End: last
    };
    if (event.key in targets) {
      event.preventDefault();
      this.activate(targets[event.key]);
    }
  }

  activateLast(): void {
    this.activate(this.activeIndex() ?? this.points().length - 1);
  }

  clear(): void {
    this.activeIndex.set(null);
  }

  private activate(index: number): void {
    const last = this.points().length - 1;
    this.activeIndex.set(last < 0 ? null : Math.min(last, Math.max(0, index)));
  }
}

/** Smallest whole step of the form 1, 2 or 5 times a power of ten that is at least `raw`. */
function niceStep(raw: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(1, raw)));
  return [1, 2, 5, 10].map(factor => factor * power).find(step => step >= raw)!;
}
