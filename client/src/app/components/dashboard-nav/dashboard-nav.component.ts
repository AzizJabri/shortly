import { AsyncPipe } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';
import { StatsService } from '../../services/stats.service';

@Component({
  selector: 'app-dashboard-nav',
  imports: [AsyncPipe, RouterLink],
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

  /** daisyUI dropdowns stay open for as long as something inside them has the focus. */
  closeMenu(): void {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  logout(): void {
    this.authService.logout();
    this.alertService.success('Logged out successfully', { keepAfterRouteChange: true });
    this.router.navigate(['/auth/login']);
  }
}
