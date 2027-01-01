import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { Change } from '../../models/change';

/**
 * One figure on one line. Use it on a `div` inside a `dl` that is a grid with three columns (label, value, change):
 * `<div app-stat label="All time" [value]="12"></div>`
 */
@Component({
  selector: 'div[app-stat]',
  templateUrl: './stat.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './stat.component.scss'
})
export class StatComponent {
  @Input({ required: true }) label = '';
  @Input({ required: true }) value = 0;
  /** Comparison with the previous period, premium only. */
  @Input() change?: Change;
  @Input() caption = '';

  get figure(): string {
    return this.value < 1_000_000
      ? this.value.toLocaleString('en-US')
      : this.value.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 });
  }

  /** Whole numbers are precise enough, except next to zero. */
  get percentage(): string {
    const value = this.change?.percentage ?? 0;
    return value < 1 ? 'under 1' : Math.round(value).toLocaleString('en-US');
  }
}
