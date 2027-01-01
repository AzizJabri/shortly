import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { StatsRange } from '../../models/responses/stats-response';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-range-select',
  template: `
    <div role="group" aria-label="Period">
      @for (range of ranges; track range) {
        <button type="button" [attr.aria-pressed]="range === days" (click)="daysChange.emit(range)">{{ range }} days</button>
      }
    </div>
  `,
  styles: `
    div { border: 1.5px solid var(--ink); display: inline-flex; }
    button { background: var(--paper); border: 0; font-size: 0.9375rem; font-weight: 600; min-height: 44px; padding: 0 14px; }
    button + button { border-left: 1.5px solid var(--ink); }
    button:hover { background: var(--ground); }
    button[aria-pressed='true'] { background: var(--tape); }
  `
})
export class RangeSelectComponent {
  @Input({ required: true }) days: StatsRange = 30;
  @Output() daysChange = new EventEmitter<StatsRange>();

  readonly ranges: StatsRange[] = [7, 30, 90];
}
