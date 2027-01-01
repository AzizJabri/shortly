import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { BreakdownItem } from '../../models/responses/stats-response';

/** Clicks per name as a table with one bar per row. */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-breakdown',
  templateUrl: './breakdown.component.html',
  styleUrl: './breakdown.component.scss'
})
export class BreakdownComponent {
  @Input({ required: true }) heading = '';
  @Input({ required: true }) items: BreakdownItem[] = [];
  /** Explains a name of the list. */
  @Input() hint = '';

  /** Bar length relative to the first item: the API sorts them in descending order. */
  width(item: BreakdownItem): number {
    return (item.clicks / this.items[0].clicks) * 100;
  }
}
