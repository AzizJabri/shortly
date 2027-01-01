import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, Subject, switchMap } from 'rxjs';
import { ClicksChartComponent } from '../../components/clicks-chart/clicks-chart.component';
import { ClicksRulerComponent } from '../../components/clicks-ruler/clicks-ruler.component';
import { LinkCreatorComponent } from '../../components/link-creator/link-creator.component';
import { LinksListComponent } from '../../components/links-list/links-list.component';
import { RangeSelectComponent } from '../../components/range-select/range-select.component';
import { UpgradePromptComponent } from '../../components/upgrade-prompt/upgrade-prompt.component';
import { errorMessage } from '../../helpers/error-message';
import { ClicksPoint, StatsRange, StatsResponse } from '../../models/responses/stats-response';
import { AuthService } from '../../services/auth.service';
import { LinksStore } from '../../services/links-store';
import { StatsService } from '../../services/stats.service';

const LATEST_LINKS = 5;

@Component({
  selector: 'app-dashboard',
  imports: [
    ClicksChartComponent, ClicksRulerComponent, LinkCreatorComponent, LinksListComponent, RangeSelectComponent,
    UpgradePromptComponent
  ],
  providers: [LinksStore],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
  /** authGuard has loaded the user before this page is created. */
  readonly isPremium = this.authService.user?.plan === 'premium';

  stats?: StatsResponse;
  statsError = '';
  /** The first link was created on this page: its result stays until the next visit. */
  created = false;

  days: StatsRange = 30;
  series?: ClicksPoint[];
  loadingClicks = false;
  clicksError = '';

  private readonly destroyRef = inject(DestroyRef);
  private readonly clicksRequests = new Subject<StatsRange>();

  constructor(
    public store: LinksStore,
    private statsService: StatsService,
    private authService: AuthService
  ) {
    this.store.limit = LATEST_LINKS;
    this.store.load();
    this.loadStats();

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

  /** An account without links has no clicks to show, so it gets the form to create one. */
  get isNew(): boolean {
    return this.created || (this.store.loaded && !this.store.links.length);
  }

  onCreated(): void {
    this.created = true;
    this.store.load();
  }

  loadStats(): void {
    this.statsError = '';
    const stats$ = this.isPremium ? this.statsService.getPremiumStats() : this.statsService.getStats();
    stats$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: stats => (this.stats = stats),
      error: (error: unknown) => (this.statsError = errorMessage(error))
    });
  }

  loadClicks(days: StatsRange): void {
    this.days = days;
    this.loadingClicks = true;
    this.clicksError = '';
    this.clicksRequests.next(days);
  }
}
