import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DashboardNavComponent } from '../../components/dashboard-nav/dashboard-nav.component';

/** Layout of the pages behind authGuard. */
@Component({
  selector: 'app-dashboard-layout',
  imports: [RouterOutlet, DashboardNavComponent],
  template: `
    <app-dashboard-nav />
    <main>
      <router-outlet />
    </main>
  `,
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {}
