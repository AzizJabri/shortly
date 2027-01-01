import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DashboardNavComponent } from '../../components/dashboard-nav/dashboard-nav.component';

/** Layout of the pages behind authGuard. */
@Component({
  selector: 'app-dashboard-layout',
  imports: [RouterOutlet, DashboardNavComponent, RouterLink, RouterLinkActive],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {}
