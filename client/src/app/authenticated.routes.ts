import { Routes } from '@angular/router';
import { DashboardComponent as DashboardLayout } from './layouts/dashboard/dashboard.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { CreateComponent } from './pages/links/create/create.component';
import { ListComponent } from './pages/links/list/list.component';
import { LinkStatsComponent } from './pages/links/stats/link-stats.component';
import { UpdateComponent } from './pages/links/update/update.component';
import { PlansComponent } from './pages/plans/plans.component';
import { SettingsComponent } from './pages/settings/settings.component';

export const routes: Routes = [
  {
    path: '',
    component: DashboardLayout,
    children: [
      { path: 'dashboard', title: 'Dashboard | Shortly', component: DashboardComponent },
      { path: 'links', title: 'Links | Shortly', component: ListComponent },
      { path: 'links/new', title: 'Create a link | Shortly', component: CreateComponent },
      { path: 'links/edit/:id', title: 'Edit link | Shortly', component: UpdateComponent },
      { path: 'links/:id/stats', title: 'Link statistics | Shortly', component: LinkStatsComponent },
      { path: 'plans', title: 'Plans | Shortly', component: PlansComponent },
      { path: 'settings', title: 'Settings | Shortly', component: SettingsComponent }
    ]
  }
];
