import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, catchError, finalize, map, Observable, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../environment/environment';
import { errorMessage } from '../helpers/error-message';
import { LoginRequest } from '../models/requests/login-request';
import { RegisterRequest } from '../models/requests/register-request';
import { ChangePasswordResponse, LoginResponse, RefreshResponse, Tokens } from '../models/responses/login-response';
import { MeResponse } from '../models/responses/me-response';
import { MessageResponse } from '../models/responses/message-response';
import { User } from '../models/user';
import { AlertService } from './alert.service';

const ACCESS_TOKEN = 'access_token';
const REFRESH_TOKEN = 'refresh_token';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly url = `${environment.BASE_URL}/auth`;

  /** undefined until loadUser() has finished, null when logged out. */
  private readonly userSubject = new BehaviorSubject<User | undefined | null>(undefined);
  readonly user$ = this.userSubject.asObservable();

  private pendingUser?: Observable<User | null>;
  private pendingRefresh?: Observable<string>;

  constructor(private client: HttpClient, private alertService: AlertService) {}

  get user(): User | null | undefined {
    return this.userSubject.value;
  }

  get accessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN);
  }

  get refreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN);
  }

  /** Emits the logged in user or null, asking the API only when it isn't known yet. */
  loadUser(): Observable<User | null> {
    if (this.user) {
      return of(this.user);
    }
    if (!this.accessToken) {
      this.userSubject.next(null);
      return of(null);
    }
    this.pendingUser ??= this.client.get<MeResponse>(`${this.url}/me`).pipe(
      map(response => response.user),
      catchError((error: unknown) => {
        if (!(error instanceof HttpErrorResponse && error.status === 401)) {
          this.alertService.error(errorMessage(error), { keepAfterRouteChange: true });
        }
        return of(null);
      }),
      tap(user => this.userSubject.next(user)),
      finalize(() => (this.pendingUser = undefined)),
      shareReplay(1)
    );
    return this.pendingUser;
  }

  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.client.post<LoginResponse>(`${this.url}/login`, payload).pipe(
      tap(response => {
        this.setTokens(response);
        this.userSubject.next(response.user);
      })
    );
  }

  register(payload: RegisterRequest): Observable<MessageResponse> {
    return this.client.post<MessageResponse>(`${this.url}/register`, payload);
  }

  verify(token: string): Observable<MessageResponse> {
    return this.client.post<MessageResponse>(`${this.url}/verify`, { verification_token: token });
  }

  resendVerification(email: string): Observable<MessageResponse> {
    return this.client.post<MessageResponse>(`${this.url}/resend-verification`, { email });
  }

  forgotPassword(email: string): Observable<MessageResponse> {
    return this.client.post<MessageResponse>(`${this.url}/forgot-password`, { email });
  }

  resetPassword(token: string, password: string): Observable<MessageResponse> {
    return this.client.post<MessageResponse>(`${this.url}/reset-password`, { token, password });
  }

  /** The server revokes every token issued before the change, so the new pair replaces the stored one. */
  changePassword(currentPassword: string, newPassword: string): Observable<ChangePasswordResponse> {
    return this.client
      .patch<ChangePasswordResponse>(`${this.url}/password`, {
        current_password: currentPassword,
        new_password: newPassword
      })
      .pipe(tap(response => this.setTokens(response)));
  }

  deleteAccount(password: string): Observable<MessageResponse> {
    return this.client
      .delete<MessageResponse>(`${this.url}/me`, { body: { password } })
      .pipe(tap(() => this.logout()));
  }

  /** Gets a new access token. Concurrent callers share a single request. */
  refreshAccessToken(): Observable<string> {
    const refreshToken = this.refreshToken;
    this.pendingRefresh ??= this.client
      .post<RefreshResponse>(`${this.url}/refresh`, { refresh_token: refreshToken })
      .pipe(
        map(response => response.access_token),
        tap(token => {
          // The user may have logged out in the meantime.
          if (this.refreshToken === refreshToken) {
            localStorage.setItem(ACCESS_TOKEN, token);
          }
        }),
        finalize(() => (this.pendingRefresh = undefined)),
        shareReplay(1)
      );
    return this.pendingRefresh;
  }

  logout(): void {
    localStorage.removeItem(ACCESS_TOKEN);
    localStorage.removeItem(REFRESH_TOKEN);
    this.userSubject.next(null);
  }

  private setTokens(tokens: Tokens): void {
    localStorage.setItem(ACCESS_TOKEN, tokens.access_token);
    localStorage.setItem(REFRESH_TOKEN, tokens.refresh_token);
  }
}
