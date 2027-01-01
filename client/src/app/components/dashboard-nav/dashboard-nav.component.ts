import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';
import { StatsService } from '../../services/stats.service';
import { WordmarkComponent } from '../wordmark/wordmark.component';

@Component({
  selector: 'app-dashboard-nav',
  imports: [AsyncPipe, RouterLink, RouterLinkActive, WordmarkComponent],
  templateUrl: './dashboard-nav.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dashboard-nav.component.scss'
})
export class DashboardNavComponent {
  constructor(
    public authService: AuthService,
    public statsService: StatsService,
    private router: Router,
    private alertService: AlertService
  ) {}

  /** One entry per link of the day, true when it is used. */
  slots(used: number, limit: number): boolean[] {
    return Array.from({ length: limit }, (_, i) => i < used);
  }

  logout(): void {
    this.authService.logout();
    this.alertService.success('You are logged out', { keepAfterRouteChange: true });
    this.router.navigate(['/auth/login']);
  }
}
