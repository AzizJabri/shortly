import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';

let nextId = 0;

/**
 * A daisyUI modal that is open for as long as it is rendered:
 * `@if (item) { <app-modal heading="..." (closed)="item = undefined">...</app-modal> }`
 * The native dialog traps the focus and closes on Escape.
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './modal.component.html'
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

  ngOnDestroy(): void {
    if (this.opener instanceof HTMLElement && this.opener.isConnected) {
      this.opener.focus();
    }
  }
}
