import { Component, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LinkFormComponent, LinkFormValue } from '../../../components/link-form/link-form.component';
import { errorMessage } from '../../../helpers/error-message';
import { Link } from '../../../models/link';
import { AlertService } from '../../../services/alert.service';
import { LinkService } from '../../../services/link.service';

@Component({
  selector: 'app-update',
  imports: [LinkFormComponent],
  templateUrl: './update.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './update.component.scss'
})
export class UpdateComponent {
  private readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  link?: Link;
  loading = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private linkService: LinkService,
    private alertService: AlertService
  ) {
    this.linkService
      .getLink(this.id)
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: response => (this.link = response.link),
        error: (error: unknown) => {
          this.alertService.error(errorMessage(error), { keepAfterRouteChange: true });
          this.router.navigate(['/links']);
        }
      });
  }

  save({ long_url, title }: LinkFormValue): void {
    this.loading = true;
    this.linkService.updateLink(this.id, long_url, title).subscribe({
      next: () => {
        this.alertService.success('Link updated successfully', { keepAfterRouteChange: true });
        this.router.navigate(['/links']);
      },
      error: (error: unknown) => {
        this.loading = false;
        this.alertService.error(errorMessage(error));
      }
    });
  }
}
