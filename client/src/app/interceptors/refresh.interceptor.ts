import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { errorMessage } from '../helpers/error-message';
import { AlertService } from '../services/alert.service';
import { AuthService } from '../services/auth.service';
import { usesAccessToken, withAccessToken } from './api-request';

/**
 * On a 401, gets a new access token and retries the request once. When the refresh token
 * is rejected too, the session is over: it is cleared and the user goes to the login page.
 */
export const refreshInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const alertService = inject(AlertService);
  const router = inject(Router);

  const endSession = (error: HttpErrorResponse) => {
    // Without a loaded user (first page load) the guards decide where to go.
    const wasLoggedIn = !!authService.user;
    authService.logout();
    if (wasLoggedIn) {
      alertService.error(errorMessage(error), { keepAfterRouteChange: true });
      router.navigate(['/auth/login'], { queryParams: { next: router.url } });
    }
    return throwError(() => error);
  };

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !usesAccessToken(req)) {
        return throwError(() => error);
      }

      // Another request may have refreshed the token while this one was in flight.
      const current = authService.accessToken;
      if (current && req.headers.get('Authorization') !== `Bearer ${current}`) {
        return next(withAccessToken(req, current));
      }

      if (!authService.refreshToken) {
        return endSession(error);
      }

      return authService.refreshAccessToken().pipe(
        catchError((refreshError: HttpErrorResponse) => {
          // Being offline or rate limited doesn't mean that the session is invalid.
          const rejected = refreshError.status >= 400 && refreshError.status < 500 && refreshError.status !== 429;
          return rejected ? endSession(error) : throwError(() => refreshError);
        }),
        switchMap(token => next(withAccessToken(req, token)))
      );
    })
  );
};
