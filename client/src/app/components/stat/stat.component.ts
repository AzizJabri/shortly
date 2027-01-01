import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { Change } from '../../models/change';

@Component({
  selector: 'app-stat',
  standalone: true,
  templateUrl: './stat.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './stat.component.scss'
})
export class StatComponent {
  @Input({ required: true }) title = '';
  @Input({ required: true }) value = 0;
  /** Comparison with the previous period, premium only. */
  @Input() change?: Change;
  @Input() caption = '';
}
