import { Component, computed, input } from '@angular/core';
import { niceStep } from '../../helpers/nice-step';
import { Change } from '../../models/change';
import { StatsResponse } from '../../models/responses/stats-response';
import { StatComponent } from '../stat/stat.component';

/**
 * The four click figures. The periods are nested (the last 24 hours are part of the last 7 days, and so on),
 * so they are measured from the same zero mark on one tape that is as long as all clicks together.
 */
@Component({
  selector: 'app-clicks-ruler',
  imports: [StatComponent],
  templateUrl: './clicks-ruler.component.html',
  styleUrl: './clicks-ruler.component.scss'
})
export class ClicksRulerComponent {
  readonly stats = input.required<StatsResponse>();

  readonly periods = computed(() => {
    const { totalClicks, clicksLast30Days, clicksLast7Days, clicksLast24Hours, changes } = this.stats();
    return [
      this.period('All time', totalClicks, totalClicks),
      this.period('Last 30 days', clicksLast30Days, totalClicks, changes?.last30Days),
      this.period('Last 7 days', clicksLast7Days, clicksLast30Days, changes?.last7Days),
      this.period('Last 24 hours', clicksLast24Hours, clicksLast7Days, changes?.last24Hours)
    ];
  });

  readonly scale = computed(() => {
    const total = this.stats().totalClicks;
    const major = niceStep(total / 6);
    // A tenth or a fifth of the long ticks, but never parts of a click.
    const minor = [major / 10, major / 5, major].find(Number.isInteger)!;
    const notation = total < 10000 ? 'standard' : 'compact';
    const marks = Array.from({ length: Math.ceil(total / major) }, (_, i) => i * major)
      // Without room before the end of the tape, the number would be cut.
      .filter(value => value > 0 && value < total * 0.93)
      .map(value => ({ at: (value / total) * 100, label: value.toLocaleString('en-US', { notation }) }));
    return { major: (major / total) * 100, minor: (minor / total) * 100, marks };
  });

  /** `outer` is the count of the next longer period: when it holds nothing more, there is nothing to compare with. */
  private period(label: string, clicks: number, outer: number, change?: Change) {
    const comparable = clicks < outer;
    return {
      label,
      clicks,
      length: (clicks / Math.max(1, this.stats().totalClicks)) * 100,
      change: comparable ? change : undefined,
      caption: change && !comparable && clicks ? 'None before' : ''
    };
  }
}
