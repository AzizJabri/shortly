import { Component, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, Subject, switchMap } from 'rxjs';
import { ClicksChartComponent } from '../../components/clicks-chart/clicks-chart.component';
import { LinksListComponent } from '../../components/links-list/links-list.component';
import { RangeSelectComponent } from '../../components/range-select/range-select.component';
import { StatComponent } from '../../components/stat/stat.component';
import { UpgradePromptComponent } from '../../components/upgrade-prompt/upgrade-prompt.component';
import { errorMessage } from '../../helpers/error-message';
import { ClicksPoint, StatsRange, StatsResponse } from '../../models/responses/stats-response';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';
import { StatsService } from '../../services/stats.service';

@Component({
  selector: 'app-dashboard',
  imports: [ClicksChartComponent, LinksListComponent, RangeSelectComponent, StatComponent, UpgradePromptComponent],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
  /** authGuard has loaded the user before this page is created. */
  readonly isPremium = this.authService.user?.plan === 'premium';

  stats?: StatsResponse;

  days: StatsRange = 30;
  series?: ClicksPoint[];
  loadingClicks = false;
  clicksError = '';

  private readonly clicksRequests = new Subject<StatsRange>();

  constructor(
    private statsService: StatsService,
    private authService: AuthService,
    alertService: AlertService
  ) {
    const stats$ = this.isPremium ? this.statsService.getPremiumStats() : this.statsService.getStats();
    stats$.pipe(takeUntilDestroyed()).subscribe({
      next: stats => (this.stats = stats),
      error: (error: unknown) => alertService.error(errorMessage(error))
    });

    this.clicksRequests
      .pipe(
        switchMap(days =>
          this.statsService.getClicks(days).pipe(
            catchError((error: unknown) => {
              this.clicksError = errorMessage(error);
              this.loadingClicks = false;
              return EMPTY;
            })
          )
        ),
        takeUntilDestroyed()
      )
      .subscribe(response => {
        this.series = response.series;
        this.loadingClicks = false;
      });

    if (this.isPremium) {
      this.loadClicks(this.days);
    }
  }

  loadClicks(days: StatsRange): void {
    this.days = days;
    this.loadingClicks = true;
    this.clicksError = '';
    this.clicksRequests.next(days);
  }
}
