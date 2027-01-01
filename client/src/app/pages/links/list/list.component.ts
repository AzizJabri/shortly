import { DatePipe, SlicePipe } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../../components/confirm-dialog/confirm-dialog.component';
import { CopyButtonComponent } from '../../../components/copy-button/copy-button.component';
import { PaginationComponent } from '../../../components/pagination/pagination.component';
import { QrDialogComponent } from '../../../components/qr-dialog/qr-dialog.component';
import { SearchBoxComponent } from '../../../components/search-box/search-box.component';
import { errorMessage } from '../../../helpers/error-message';
import { shortLink } from '../../../helpers/short-link';
import { Link } from '../../../models/link';
import { AlertService } from '../../../services/alert.service';
import { AuthService } from '../../../services/auth.service';
import { LinksStore } from '../../../services/links-store';

@Component({
  selector: 'app-list',
  imports: [
    DatePipe, SlicePipe, RouterLink, ConfirmDialogComponent, CopyButtonComponent,
    PaginationComponent, QrDialogComponent, SearchBoxComponent
  ],
  providers: [LinksStore],
  templateUrl: './list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './list.component.scss'
})
export class ListComponent {
  readonly shortLink = shortLink;
  private readonly selectedIds = new Set<string>();

  linksToDelete: Link[] = [];
  qrLink?: Link;

  constructor(
    public store: LinksStore,
    public authService: AuthService,
    private alertService: AlertService
  ) {
    this.store.load();
  }

  /** Only links of the current page can be selected. */
  get selectedLinks(): Link[] {
    return this.store.links.filter(link => this.isSelected(link));
  }

  get allSelected(): boolean {
    return this.store.links.length > 0 && this.selectedLinks.length === this.store.links.length;
  }

  isSelected(link: Link): boolean {
    return this.selectedIds.has(link._id);
  }

  toggle(link: Link): void {
    if (!this.selectedIds.delete(link._id)) {
      this.selectedIds.add(link._id);
    }
  }

  toggleAll(): void {
    const select = !this.allSelected;
    this.selectedIds.clear();
    if (select) {
      this.store.links.forEach(link => this.selectedIds.add(link._id));
    }
  }

  search(text: string): void {
    this.selectedIds.clear();
    this.store.searchFor(text);
  }

  goTo(page: number): void {
    this.selectedIds.clear();
    this.store.load(page);
  }

  get deleteMessage(): string {
    const [first, ...others] = this.linksToDelete;
    return others.length
      ? `${this.linksToDelete.length} links will stop working and their statistics will be lost.`
      : `“${first.title}” will stop working and its statistics will be lost.`;
  }

  delete(): void {
    const count = this.linksToDelete.length;
    this.store.delete(this.linksToDelete).subscribe({
      next: () => {
        this.linksToDelete = [];
        this.selectedIds.clear();
        this.alertService.success(count === 1 ? 'Link deleted successfully' : `${count} links deleted successfully`);
      },
      error: (error: unknown) => {
        this.linksToDelete = [];
        this.alertService.error(errorMessage(error));
      }
    });
  }
}
