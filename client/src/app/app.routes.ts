import { Routes } from '@angular/router';
import { authGuard } from './helpers/auth.guard';
import { noAuthGuard } from './helpers/no-auth.guard';
import { AuthComponent } from './layouts/auth/auth.component';
import { MainComponent } from './layouts/main/main.component';
import { AboutComponent } from './pages/about/about.component';
import { HomeComponent } from './pages/home/home.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { PricingComponent } from './pages/pricing/pricing.component';

export const routes: Routes = [
  {
    path: '',
    component: MainComponent,
    children: [
      { path: '', title: 'Shortly', component: HomeComponent },
      { path: 'about', title: 'About | Shortly', component: AboutComponent },
      { path: 'pricing', title: 'Pricing | Shortly', component: PricingComponent }
    ]
  },
  {
    path: 'auth',
    component: AuthComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'login' },
      {
        path: 'login',
        title: 'Log in | Shortly',
        canActivate: [noAuthGuard],
        loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'register',
        title: 'Create account | Shortly',
        canActivate: [noAuthGuard],
        loadComponent: () => import('./pages/register/register.component').then(m => m.RegisterComponent)
      },
      // The pages opened from emails work whether or not the visitor is logged in.
      {
        path: 'verify',
        title: 'Verify your email | Shortly',
        loadComponent: () => import('./pages/verify/verify.component').then(m => m.VerifyComponent)
      },
      {
        path: 'forgot-password',
        title: 'Forgot password | Shortly',
        loadComponent: () =>
          import('./pages/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent)
      },
      {
        path: 'reset-password',
        title: 'Reset password | Shortly',
        loadComponent: () =>
          import('./pages/reset-password/reset-password.component').then(m => m.ResetPasswordComponent)
      }
    ]
  },
  // The backend redirects unknown short links here. Listed first so that it doesn't load the lazy routes below.
  { path: 'not-found', title: 'Page not found | Shortly', component: NotFoundComponent },
  {
    path: '',
    canActivate: [authGuard],
    loadChildren: () => import('./authenticated.routes').then(m => m.routes)
  },
  { path: '**', title: 'Page not found | Shortly', component: NotFoundComponent }
];
