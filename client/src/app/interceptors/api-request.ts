import { HttpRequest } from '@angular/common/http';
import { environment } from '../../environment/environment';

const REFRESH_URL = `${environment.BASE_URL}/auth/refresh`;

/** True for requests to our own API that carry the access token. */
export function usesAccessToken(req: HttpRequest<unknown>): boolean {
  return req.url.startsWith(`${environment.BASE_URL}/`) && req.url !== REFRESH_URL;
}

export function withAccessToken<T>(req: HttpRequest<T>, token: string): HttpRequest<T> {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}
