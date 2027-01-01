import { formatDate } from '@angular/common';
import { AfterViewInit, Component, computed, ElementRef, inject, input, OnDestroy, signal, ChangeDetectionStrategy } from '@angular/core';
import { niceStep } from '../../helpers/nice-step';
import { ClicksPoint } from '../../models/responses/stats-response';

const HEIGHT = 264;
/** Without clicks only the ruler is left. */
const EMPTY_HEIGHT = 96;
/** The value that is read stands in the top margin, where it covers no column. */
const MARGIN = { top: 48, right: 0, bottom: 34 };
/** Narrowest shape in which the yellow of the selected day still shows. */
const ACTIVE_WIDTH = 9;

/** Clicks per day as columns on a ruler, readable with the pointer, the arrow keys or as a table. */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-clicks-chart',
  templateUrl: './clicks-chart.component.html',
  styleUrl: './clicks-chart.component.scss'
})
export class ClicksChartComponent implements AfterViewInit, OnDestroy {
  readonly series = input.required<ClicksPoint[]>();

  readonly top = MARGIN.top;
  readonly empty = computed(() => this.series().every(point => !point.clicks));
  readonly height = computed(() => (this.empty() ? EMPTY_HEIGHT : HEIGHT));
  readonly baseline = computed(() => this.height() - MARGIN.bottom);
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
      return { value, label, y: this.baseline() - (value / (count * step)) * (this.baseline() - MARGIN.top) };
    });
  });

  /** The axis takes only the room that its longest number needs. */
  readonly left = computed(() => this.empty() ? 0 : 12 + 8 * Math.max(...this.yTicks().map(tick => tick.label.length)));

  /** Width of one day. */
  readonly band = computed(() => (this.right() - this.left()) / Math.max(1, this.series().length));
  /** Whole pixels, so that many narrow columns stay sharp and equally wide. */
  readonly column = computed(() => Math.min(40, Math.max(1, Math.floor(this.band() * 0.7))));
  readonly activeWidth = computed(() => Math.max(ACTIVE_WIDTH, this.column()));

  readonly points = computed(() => {
    const top = this.yTicks()[this.yTicks().length - 1].value;
    return this.series().map((point, i) => ({
      ...point,
      label: formatDate(point.date, 'MMM d', 'en-US'),
      x: Math.round(this.left() + (i + 0.5) * this.band()),
      y: this.baseline() - (point.clicks / top) * (this.baseline() - MARGIN.top)
    }));
  });

  /** As many dates as fit, counted from the end so that today is always there. */
  readonly xTicks = computed(() => {
    const points = this.points();
    const every = Math.max(1, Math.ceil(72 / this.band()));
    return points.filter((_, i) => (points.length - 1 - i) % every === 0);
  });

  readonly peak = computed(() => {
    const points = this.points();
    const best = points.reduce((max, point) => (point.clicks > max.clicks ? point : max), points[0]);
    return best?.clicks ? best : undefined;
  });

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
    const peak = this.peak();
    const range = `Clicks per day from ${points[0].label} to ${points[points.length - 1].label}: ${total} in total`;
    return peak ? `${range}, with a peak of ${peak.clicks} on ${peak.label}` : range;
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
    this.activate(Math.min(count - 1, Math.floor((x - this.left()) / this.band())));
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

  /** A finger that is lifted also "leaves": keep the value, it was covered until now. */
  onLeave(event: PointerEvent): void {
    if (event.pointerType !== 'touch') {
      this.clear();
    }
  }

  clear(): void {
    this.activeIndex.set(null);
  }

  private activate(index: number): void {
    const last = this.points().length - 1;
    this.activeIndex.set(last < 0 ? null : Math.min(last, Math.max(0, index)));
  }
}
