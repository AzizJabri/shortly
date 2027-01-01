import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { StatsRange } from '../../models/responses/stats-response';

@Component({
  selector: 'app-range-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="join" role="group" aria-label="Period">
      @for (range of ranges; track range) {
        <button type="button" class="join-item btn btn-sm" [class.btn-primary]="range === days"
          [attr.aria-pressed]="range === days" (click)="daysChange.emit(range)">
          {{ range }} days
        </button>
      }
    </div>
  `
})
export class RangeSelectComponent {
  @Input({ required: true }) days: StatsRange = 30;
  @Output() daysChange = new EventEmitter<StatsRange>();

  readonly ranges: StatsRange[] = [7, 30, 90];
}
