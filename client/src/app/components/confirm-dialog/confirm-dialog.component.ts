import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { ModalComponent } from '../modal/modal.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-confirm-dialog',
  imports: [ModalComponent],
  templateUrl: './confirm-dialog.component.html',
  styles: `
    .message { overflow-wrap: anywhere; }
    .actions { display: flex; flex-wrap: wrap; gap: var(--s3); margin-top: var(--s2); }
    .btn { flex: 1 0 auto; }
  `
})
export class ConfirmDialogComponent {
  @Input({ required: true }) heading = '';
  @Input({ required: true }) message = '';
  @Input() confirmLabel = 'Delete';
  @Input() busy = false;
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
}
