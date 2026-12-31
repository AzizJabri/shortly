import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { filter, map, take } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { safeNextUrl } from './safe-next-url';

/** Keeps logged in users out of the login and register pages. */
export const noAuthGuard: CanActivateFn = route => {
  const router = inject(Router);
  return inject(AuthService).user$.pipe(
    filter(user => user !== undefined),
    take(1),
    map(user => !user || router.parseUrl(safeNextUrl(route.queryParams['next'])))
  );
};
