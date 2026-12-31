import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Waits for the session to be loaded, then sends visitors to the login page. */
export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  return inject(AuthService).loadUser().pipe(
    map(user => !!user || router.createUrlTree(['/auth/login'], { queryParams: { next: state.url } }))
  );
};
