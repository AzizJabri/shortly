import { Component, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, EMPTY, Subject, switchMap } from 'rxjs';
import { BreakdownComponent } from '../../../components/breakdown/breakdown.component';
import { ClicksChartComponent } from '../../../components/clicks-chart/clicks-chart.component';
import { CopyButtonComponent } from '../../../components/copy-button/copy-button.component';
import { RangeSelectComponent } from '../../../components/range-select/range-select.component';
import { UpgradePromptComponent } from '../../../components/upgrade-prompt/upgrade-prompt.component';
import { errorMessage } from '../../../helpers/error-message';
import { shortLink } from '../../../helpers/short-link';
import { LinkStatsResponse, StatsRange } from '../../../models/responses/stats-response';
import { AuthService } from '../../../services/auth.service';
import { StatsService } from '../../../services/stats.service';

@Component({
  selector: 'app-link-stats',
  imports: [
    RouterLink, BreakdownComponent, ClicksChartComponent, CopyButtonComponent, RangeSelectComponent, UpgradePromptComponent
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './link-stats.component.html'
})
export class LinkStatsComponent {
  readonly shortLink = shortLink;
  readonly isPremium = this.authService.user?.plan === 'premium';
  readonly id = this.route.snapshot.paramMap.get('id') ?? '';

  days: StatsRange = 30;
  stats?: LinkStatsResponse;
  loading = false;
  error = '';

  private readonly requests = new Subject<StatsRange>();

  constructor(
    private route: ActivatedRoute,
    private authService: AuthService,
    private statsService: StatsService
  ) {
    this.requests
      .pipe(
        switchMap(days =>
          this.statsService.getLinkStats(this.id, days).pipe(
            catchError((error: unknown) => {
              this.error = errorMessage(error);
              this.loading = false;
              return EMPTY;
            })
          )
        ),
        takeUntilDestroyed()
      )
      .subscribe(stats => {
        this.stats = stats;
        this.loading = false;
      });

    if (this.isPremium) {
      this.load(this.days);
    }
  }

  load(days: StatsRange): void {
    this.days = days;
    this.loading = true;
    this.error = '';
    this.requests.next(days);
  }

  /** Clicks in the selected period. */
  get periodClicks(): number {
    return this.stats?.series.reduce((sum, point) => sum + point.clicks, 0) ?? 0;
  }
}
