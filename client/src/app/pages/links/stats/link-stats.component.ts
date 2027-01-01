import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, EMPTY, Subject, switchMap } from 'rxjs';
import { BreakdownComponent } from '../../../components/breakdown/breakdown.component';
import { ClicksChartComponent } from '../../../components/clicks-chart/clicks-chart.component';
import { CopyButtonComponent } from '../../../components/copy-button/copy-button.component';
import { DestinationComponent } from '../../../components/destination/destination.component';
import { RangeSelectComponent } from '../../../components/range-select/range-select.component';
import { UpgradePromptComponent } from '../../../components/upgrade-prompt/upgrade-prompt.component';
import { errorMessage } from '../../../helpers/error-message';
import { shortLink, shortLinkText } from '../../../helpers/short-link';
import { LinkStatsResponse, StatsRange } from '../../../models/responses/stats-response';
import { AuthService } from '../../../services/auth.service';
import { StatsService } from '../../../services/stats.service';

@Component({
  selector: 'app-link-stats',
  imports: [
    DatePipe, RouterLink, BreakdownComponent, ClicksChartComponent, CopyButtonComponent, DestinationComponent,
    RangeSelectComponent, UpgradePromptComponent
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './link-stats.component.html',
  styleUrl: './link-stats.component.scss'
})
export class LinkStatsComponent {
  readonly isPremium = this.authService.user?.plan === 'premium';
  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly shortLink = shortLink(this.id);
  readonly shortLinkText = shortLinkText(this.id);

  days: StatsRange = 30;
  stats?: LinkStatsResponse;
  loading = false;
  error = '';
  notFound = false;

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
              this.notFound = error instanceof HttpErrorResponse && error.status === 404;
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

  get directHint(): string {
    return this.stats?.referers.some(item => item.name === 'Direct')
      ? 'Direct: the browser did not say where the visitor came from.'
      : '';
  }

  /** Clicks in the selected period. */
  get periodClicks(): number {
    return this.stats?.series.reduce((sum, point) => sum + point.clicks, 0) ?? 0;
  }
}
