import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../../components/confirm-dialog/confirm-dialog.component';
import { LinkRowComponent } from '../../../components/link-row/link-row.component';
import { PaginationComponent } from '../../../components/pagination/pagination.component';
import { QrDialogComponent } from '../../../components/qr-dialog/qr-dialog.component';
import { SearchBoxComponent } from '../../../components/search-box/search-box.component';
import { UpgradePromptComponent } from '../../../components/upgrade-prompt/upgrade-prompt.component';
import { errorMessage } from '../../../helpers/error-message';
import { Link } from '../../../models/link';
import { AlertService } from '../../../services/alert.service';
import { AuthService } from '../../../services/auth.service';
import { LinksStore } from '../../../services/links-store';

@Component({
  selector: 'app-list',
  imports: [
    RouterLink, ConfirmDialogComponent, LinkRowComponent, PaginationComponent, QrDialogComponent, SearchBoxComponent,
    UpgradePromptComponent
  ],
  providers: [LinksStore],
  templateUrl: './list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './list.component.scss'
})
export class ListComponent {
  /** authGuard has loaded the user before this page is created. */
  readonly isPremium = this.authService.user?.plan === 'premium';
  /** Lines of the placeholder. */
  readonly placeholders = Array(6);
  readonly searchBox = viewChild(SearchBoxComponent);

  private readonly selectedIds = new Set<string>();

  linksToDelete: Link[] = [];
  qrLink?: Link;

  constructor(
    public store: LinksStore,
    private authService: AuthService,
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

  clearSelection(): void {
    this.selectedIds.clear();
  }

  /** What the list shows, in words. */
  get summary(): string {
    const { totalLinks, search } = this.store;
    const count = `${totalLinks.toLocaleString('en-US')} ${totalLinks === 1 ? 'link' : 'links'}`;
    return search ? `${count} with “${search}” in the title` : `${count}, newest first`;
  }

  deleteLabel(count: number): string {
    return count === 1 ? 'Delete link' : `Delete ${count} links`;
  }

  get deleteMessage(): string {
    const [first, ...others] = this.linksToDelete;
    return others.length
      ? `These ${this.linksToDelete.length} links will stop working, and their clicks will be lost.`
      : `“${first.title}” will stop working, and its clicks will be lost.`;
  }

  delete(): void {
    const count = this.linksToDelete.length;
    this.store.delete(this.linksToDelete).subscribe({
      next: () => {
        this.linksToDelete = [];
        this.selectedIds.clear();
        this.alertService.success(count === 1 ? 'Link deleted' : `${count} links deleted`);
      },
      error: (error: unknown) => {
        this.linksToDelete = [];
        this.alertService.error(errorMessage(error));
      }
    });
  }
}
