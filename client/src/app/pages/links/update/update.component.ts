import { Component, ChangeDetectionStrategy, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CopyButtonComponent } from '../../../components/copy-button/copy-button.component';
import { LinkFormComponent, LinkFormValue } from '../../../components/link-form/link-form.component';
import { errorMessage } from '../../../helpers/error-message';
import { shortLink, shortLinkText } from '../../../helpers/short-link';
import { Link } from '../../../models/link';
import { AlertService } from '../../../services/alert.service';
import { LinkService } from '../../../services/link.service';

@Component({
  selector: 'app-update',
  imports: [RouterLink, CopyButtonComponent, LinkFormComponent],
  templateUrl: './update.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './update.component.scss'
})
export class UpdateComponent {
  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly shortLink = shortLink(this.id);
  readonly shortLinkText = shortLinkText(this.id);

  link?: Link;
  loading = false;
  notFound = false;
  error = '';

  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private linkService: LinkService,
    private alertService: AlertService
  ) {
    this.load();
  }

  load(): void {
    this.error = '';
    this.linkService
      .getLink(this.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => (this.link = response.link),
        error: (error: unknown) => {
          this.notFound = error instanceof HttpErrorResponse && error.status === 404;
          this.error = errorMessage(error);
        }
      });
  }

  save({ long_url, title }: LinkFormValue): void {
    this.loading = true;
    this.linkService.updateLink(this.id, long_url, title).subscribe({
      next: () => {
        this.alertService.success('Changes saved', { keepAfterRouteChange: true });
        this.router.navigate(['/links']);
      },
      error: (error: unknown) => {
        this.loading = false;
        this.alertService.error(errorMessage(error));
      }
    });
  }
}
