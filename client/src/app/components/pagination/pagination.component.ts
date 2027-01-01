import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <nav class="join" aria-label="Pages">
      <button type="button" class="join-item btn {{ buttonClass }}" (click)="pageChange.emit(page - 1)" [disabled]="page <= 1">Previous</button>
      <span class="join-item btn no-animation pointer-events-none {{ buttonClass }}" aria-current="page">Page {{ page }} / {{ totalPages }}</span>
      <button type="button" class="join-item btn {{ buttonClass }}" (click)="pageChange.emit(page + 1)" [disabled]="page >= totalPages">Next</button>
    </nav>
  `
})
export class PaginationComponent {
  @Input({ required: true }) page = 1;
  @Input({ required: true }) totalPages = 1;
  @Input() buttonClass = 'bg-base-300';
  @Output() pageChange = new EventEmitter<number>();
}
