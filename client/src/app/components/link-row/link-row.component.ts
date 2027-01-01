import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { shortLink, shortLinkText } from '../../helpers/short-link';
import { Link } from '../../models/link';
import { CopyButtonComponent } from '../copy-button/copy-button.component';
import { DestinationComponent } from '../destination/destination.component';

/** One link of a list. Use it on an `li`: `<li app-link-row [link]="link" ...></li>` */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'li[app-link-row]',
  imports: [DatePipe, DecimalPipe, RouterLink, CopyButtonComponent, DestinationComponent],
  templateUrl: './link-row.component.html',
  styleUrl: './link-row.component.scss',
  host: { '[class.selectable]': 'selectable', '[class.selected]': 'selected' }
})
export class LinkRowComponent {
  @Input({ required: true }) link!: Link;
  /** Premium users also get the statistics and the QR code. */
  @Input() premium = false;
  /** QR code, edit and delete. Off where the list is only a look at the latest links. */
  @Input() manage = true;
  @Input() selectable = false;
  @Input() selected = false;
  @Output() toggled = new EventEmitter<void>();
  @Output() qr = new EventEmitter<void>();
  @Output() deleted = new EventEmitter<void>();

  readonly shortLink = shortLink;
  readonly shortLinkText = shortLinkText;
}
