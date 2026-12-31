import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { LinkFormComponent, LinkFormValue } from '../../../components/link-form/link-form.component';
import { errorMessage } from '../../../helpers/error-message';
import { AlertService } from '../../../services/alert.service';
import { LinkService } from '../../../services/link.service';
import { StatsService } from '../../../services/stats.service';

@Component({
  selector: 'app-create',
  standalone: true,
  imports: [LinkFormComponent],
  templateUrl: './create.component.html',
  styleUrl: './create.component.scss'
})
export class CreateComponent {
  loading = false;

  constructor(
    private router: Router,
    private alertService: AlertService,
    private linkService: LinkService,
    private statsService: StatsService
  ) {}

  save({ long_url, title }: LinkFormValue): void {
    this.loading = true;
    this.linkService.createLink(long_url, title).subscribe({
      next: () => {
        this.statsService.refreshToday();
        this.alertService.success('Link created successfully', { keepAfterRouteChange: true });
        this.router.navigate(['/dashboard']);
      },
      error: (error: unknown) => {
        this.loading = false;
        this.alertService.error(errorMessage(error));
      }
    });
  }
}
