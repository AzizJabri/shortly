import { DatePipe } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { errorMessage } from '../../helpers/error-message';
import { shortLink } from '../../helpers/short-link';
import { Link } from '../../models/link';
import { AlertService } from '../../services/alert.service';
import { LinksStore } from '../../services/links-store';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { CopyButtonComponent } from '../copy-button/copy-button.component';
import { PaginationComponent } from '../pagination/pagination.component';
import { SearchBoxComponent } from '../search-box/search-box.component';

/** Compact list of links shown on the dashboard. */
@Component({
  selector: 'app-links-list',
  imports: [DatePipe, ConfirmDialogComponent, CopyButtonComponent, PaginationComponent, SearchBoxComponent],
  providers: [LinksStore],
  templateUrl: './links-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './links-list.component.scss'
})
export class LinksListComponent {
  readonly shortLink = shortLink;
  linkToDelete?: Link;

  constructor(public store: LinksStore, private alertService: AlertService) {
    this.store.limit = 5;
    this.store.load();
  }

  delete(link: Link): void {
    this.store.delete([link]).subscribe({
      next: () => {
        this.linkToDelete = undefined;
        this.alertService.success('Link deleted successfully');
      },
      error: (error: unknown) => {
        this.linkToDelete = undefined;
        this.alertService.error(errorMessage(error));
      }
    });
  }
}
