import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';

/** Nothing when everything fits on one page. */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-pagination',
  template: `
    @if (totalPages > 1) {
      <nav aria-label="Pages">
        <button type="button" class="btn btn--line btn--sm" (click)="pageChange.emit(page - 1)" [disabled]="page <= 1">Previous</button>
        <span aria-current="page">Page {{ page }} of {{ totalPages }}</span>
        <button type="button" class="btn btn--line btn--sm" (click)="pageChange.emit(page + 1)" [disabled]="page >= totalPages">Next</button>
      </nav>
    }
  `,
  styles: `
    nav { align-items: center; display: flex; gap: var(--s3); margin-top: var(--s5); }
    span { font-size: var(--t-small); font-weight: 600; white-space: nowrap; }
    .btn { min-width: 6rem; }
  `
})
export class PaginationComponent {
  @Input({ required: true }) page = 1;
  @Input({ required: true }) totalPages = 1;
  @Output() pageChange = new EventEmitter<number>();
}
