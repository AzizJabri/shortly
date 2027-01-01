import { Component, Input, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { AlertService } from '../../services/alert.service';

@Component({
  selector: 'app-copy-button',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <button type="button" class="btn {{ copied ? 'btn-success' : 'btn-primary' }} {{ buttonClass }}"
      [attr.aria-label]="(copied ? 'Copied ' : 'Copy ') + text" (click)="copy()">
      {{ copied ? 'Copied!' : 'Copy' }}
    </button>
  `
})
export class CopyButtonComponent implements OnDestroy {
  @Input({ required: true }) text = '';
  @Input() buttonClass = 'btn-sm';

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
