import { Component, computed, input } from '@angular/core';
import { tapeScale } from '../../helpers/tape-scale';

/**
 * The measuring tape: as long as the text it measures. With `from`, it is pulled in from that length
 * to `length`, but only when there is a real saving.
 */
@Component({
  selector: 'app-tape',
  template: `
    <div class="ruler" aria-hidden="true" [class.saves]="saves()"
      [style.--len]="length()" [style.--from]="from()" [style.--max]="scale().max"
      [style.--major]="scale().major" [style.--minor]="scale().minor">
      <div class="ticks track"></div>
      <div class="ticks strip">
        @for (mark of marks(); track mark) {
          <span [style.--at]="mark">{{ mark }}</span>
        }
      </div>
      <div class="hook"></div>
    </div>
    <p class="readout" aria-live="off">
      <b>{{ length() }}</b> {{ length() === 1 ? 'character' : 'characters' }}@if (saves()) {<span>, down from {{ from() }}</span>}
    </p>
  `,
  styleUrl: './tape.component.scss'
})
export class TapeComponent {
  readonly length = input.required<number>();
  readonly from = input<number>();

  readonly saves = computed(() => (this.from() ?? 0) > this.length());
  readonly scale = computed(() => tapeScale(this.saves() ? this.from()! : this.length()));
  readonly marks = computed(() => {
    const { max, major } = this.scale();
    return Array.from({ length: max / major - 1 }, (_, i) => (i + 1) * major);
  });
}
