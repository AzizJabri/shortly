import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';

let nextId = 0;

/**
 * A modal dialog that is open for as long as it is rendered:
 * `@if (item) { <app-modal heading="..." (closed)="item = undefined">...</app-modal> }`
 * The native dialog traps the focus and closes on Escape.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-modal',
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss'
})
export class ModalComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) heading = '';
  @Output() closed = new EventEmitter<void>();

  @ViewChild('dialog') private dialog!: ElementRef<HTMLDialogElement>;

  readonly headingId = `modal-heading-${nextId++}`;
  private readonly opener = document.activeElement;

  ngAfterViewInit(): void {
    this.dialog.nativeElement.showModal();
  }

  /** Everything inside the dialog is in .body, so the dialog itself is only hit on its backdrop. */
  onBackdrop(event: Event): void {
    if (event.target === this.dialog.nativeElement) {
      this.dialog.nativeElement.close();
    }
  }

  ngOnDestroy(): void {
    if (this.opener instanceof HTMLElement && this.opener.isConnected) {
      this.opener.focus();
    }
  }
}
