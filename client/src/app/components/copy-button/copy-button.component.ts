import { Component, Input, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { AlertService } from '../../services/alert.service';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-copy-button',
  template: `
    <button type="button" class="btn {{ copied ? 'btn--tape' : look }}"
      [attr.aria-label]="(copied ? 'Copied ' : 'Copy ') + text" (click)="copy()">
      <!-- Both words take up space, so that the button doesn't change size -->
      <span [class.off]="copied">Copy</span><span [class.off]="!copied">Copied</span>
    </button>
  `,
  styles: `
    :host { display: inline-flex; flex: none; }
    button { display: inline-grid; flex: 1; }
    span { grid-area: 1 / 1; }
    .off { visibility: hidden; }
  `
})
export class CopyButtonComponent implements OnDestroy {
  @Input({ required: true }) text = '';
  /** Button classes used until the text is copied. */
  @Input() look = 'btn--line btn--sm';

  copied = false;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(private alertService: AlertService) {}

  async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.text);
    } catch {
      // The clipboard is unavailable over plain http or when the permission is denied.
      this.alertService.error('Could not copy the link. Select it and copy it by hand.');
      return;
    }
    this.copied = true;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => (this.copied = false), 3000);
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }
}
