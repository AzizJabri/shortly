import { Component, DestroyRef, EventEmitter, inject, Input, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { errorMessage } from '../../helpers/error-message';
import { shortLink, shortLinkText } from '../../helpers/short-link';
import { Link } from '../../models/link';
import { LinkService } from '../../services/link.service';
import { CopyButtonComponent } from '../copy-button/copy-button.component';
import { ModalComponent } from '../modal/modal.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-qr-dialog',
  imports: [CopyButtonComponent, ModalComponent],
  templateUrl: './qr-dialog.component.html',
  styleUrl: './qr-dialog.component.scss'
})
export class QrDialogComponent implements OnInit {
  @Input({ required: true }) link!: Link;
  @Output() closed = new EventEmitter<void>();

  readonly shortLink = shortLink;
  readonly shortLinkText = shortLinkText;
  qrCode = '';
  error = '';

  private readonly destroyRef = inject(DestroyRef);

  constructor(private linkService: LinkService) {}

  ngOnInit(): void {
    this.linkService
      .generateQrCode(this.link.short_url)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => (this.qrCode = response.qrCode),
        error: (error: unknown) => (this.error = errorMessage(error))
      });
  }
}
